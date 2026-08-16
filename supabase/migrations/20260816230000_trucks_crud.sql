create type public.truck_status as enum (
  'available',
  'assigned',
  'in_use',
  'maintenance',
  'out_of_service',
  'inactive'
);

create table public.trucks (
  id text primary key default gen_random_uuid()::text,
  number text not null,
  make text not null,
  model text not null,
  year integer not null,
  plate text not null,
  vin text,
  mileage bigint not null default 0,
  status public.truck_status not null default 'available',
  assigned_worker_id uuid references public.workers(id) on delete set null,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trucks_year_valid check (year between 1900 and extract(year from now())::integer + 1),
  constraint trucks_mileage_nonnegative check (mileage >= 0)
);

create unique index trucks_number_unique_active
  on public.trucks (lower(number))
  where active;

create unique index trucks_plate_unique_active
  on public.trucks (lower(plate))
  where active;

create unique index trucks_vin_unique
  on public.trucks (lower(vin))
  where vin is not null and trim(vin) <> '';

alter table public.routes
  add constraint routes_truck_id_fkey
  foreign key (truck_id) references public.trucks(id) on delete set null
  not valid;

alter table public.trucks enable row level security;

create policy "admins manage trucks"
on public.trucks for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

create policy "workers read trucks assigned to their routes"
on public.trucks for select
using (
  exists (
    select 1
    from public.routes r
    join public.route_assignments ra on ra.route_id = r.id
    where r.truck_id = trucks.id
      and ra.worker_id = public.current_worker_id()
  )
);

create or replace function public.validate_route_truck_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.truck_id is null then
    return new;
  end if;

  if not exists (
    select 1 from public.trucks t
    where t.id = new.truck_id
      and t.active
      and t.status not in ('maintenance', 'out_of_service', 'inactive')
  ) then
    raise exception 'El camión no está disponible para asignación';
  end if;

  if exists (
    select 1
    from public.routes other
    where other.truck_id = new.truck_id
      and other.id <> new.id
      and other.route_date = new.route_date
      and other.status not in ('cancelled', 'completed')
      and new.scheduled_time < other.estimated_end_time
      and new.estimated_end_time > other.scheduled_time
  ) then
    raise exception 'El camión ya está asignado a otra ruta en ese horario';
  end if;

  return new;
end;
$$;

create trigger validate_truck_before_route_write
before insert or update of truck_id, route_date, scheduled_time, estimated_end_time
on public.routes
for each row execute procedure public.validate_route_truck_assignment();

create or replace function public.refresh_truck_operational_status(target_truck_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.trucks t
  set status = case
        when exists (
          select 1 from public.routes r
          where r.truck_id = target_truck_id and r.status = 'in_progress'
        ) then 'in_use'::public.truck_status
        when exists (
          select 1 from public.routes r
          where r.truck_id = target_truck_id and r.status = 'scheduled'
        ) then 'assigned'::public.truck_status
        else 'available'::public.truck_status
      end,
      updated_at = now()
  where t.id = target_truck_id
    and t.active
    and t.status not in ('maintenance', 'out_of_service', 'inactive');
end;
$$;

create or replace function public.sync_truck_status_from_route()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.truck_id is not null then
      perform public.refresh_truck_operational_status(old.truck_id);
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.truck_id is not null and old.truck_id is distinct from new.truck_id then
    perform public.refresh_truck_operational_status(old.truck_id);
  end if;
  if new.truck_id is not null then
    perform public.refresh_truck_operational_status(new.truck_id);
  end if;
  return new;
end;
$$;

create trigger sync_truck_after_route_write
after insert or update of truck_id, status or delete
on public.routes
for each row execute procedure public.sync_truck_status_from_route();
