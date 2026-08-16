create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'worker');
create type public.worker_type as enum ('driver', 'helper', 'driver_helper', 'unspecified');
create type public.worker_status as enum ('available', 'assigned', 'in_progress', 'off', 'inactive');
create type public.route_status as enum ('scheduled', 'in_progress', 'completed', 'cancelled', 'problem');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'worker',
  display_name text not null,
  created_at timestamptz not null default now()
);

create table public.workers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  first_name text not null,
  last_name text not null,
  email text unique,
  phone text,
  worker_type public.worker_type not null default 'unspecified',
  account_role public.app_role not null default 'worker',
  status public.worker_status not null default 'available',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  route_date date not null,
  scheduled_time time not null,
  estimated_end_time time not null,
  contractor_id text,
  route_type text not null default 'delivery',
  origin text not null,
  destination text not null,
  full_address text,
  additional_stops jsonb not null default '[]'::jsonb,
  notes text,
  status public.route_status not null default 'scheduled',
  truck_id text,
  route_pay numeric(12,2) not null default 0,
  worker_pay numeric(12,2) not null default 0,
  actual_started_at timestamptz,
  actual_completed_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id)
);

create table public.route_assignments (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete cascade,
  worker_id uuid not null references public.workers(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique (route_id, worker_id)
);

create index route_assignments_worker_id_idx on public.route_assignments(worker_id);
create index routes_route_date_idx on public.routes(route_date);

insert into public.workers (id, first_name, last_name, worker_type, account_role, status, active) values
  ('00000000-0000-4000-8000-000000000001', 'Yordanis', 'Figueroa', 'unspecified', 'worker', 'available', true),
  ('00000000-0000-4000-8000-000000000002', 'Luis', 'Roa', 'unspecified', 'worker', 'available', true),
  ('00000000-0000-4000-8000-000000000003', 'Jean', 'Mendez', 'unspecified', 'worker', 'available', true),
  ('00000000-0000-4000-8000-000000000004', 'José', 'Mendez', 'unspecified', 'worker', 'available', true),
  ('00000000-0000-4000-8000-000000000005', 'Víctor', 'Galvis', 'unspecified', 'admin', 'available', true),
  ('00000000-0000-4000-8000-000000000006', 'Alexis', 'Romero', 'unspecified', 'worker', 'available', true),
  ('00000000-0000-4000-8000-000000000007', 'Jhon', 'Kelvis', 'unspecified', 'worker', 'available', true);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    'worker',
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), new.email, 'Usuario')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

create or replace function public.mark_worker_assigned()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.workers
  set status = 'assigned'
  where id = new.worker_id and active and status = 'available';
  return new;
end;
$$;

create trigger on_route_assignment_created
after insert on public.route_assignments
for each row execute procedure public.mark_worker_assigned();

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.current_worker_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.workers where user_id = auth.uid() and active
$$;

alter table public.profiles enable row level security;
alter table public.workers enable row level security;
alter table public.routes enable row level security;
alter table public.route_assignments enable row level security;

create policy "admins manage profiles"
on public.profiles for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

create policy "users read own profile"
on public.profiles for select
using (id = auth.uid());

create policy "admins manage workers"
on public.workers for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

create policy "workers read own worker record"
on public.workers for select
using (user_id = auth.uid());

create policy "admins manage routes"
on public.routes for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

create policy "workers read assigned routes"
on public.routes for select
using (
  exists (
    select 1
    from public.route_assignments ra
    where ra.route_id = routes.id
      and ra.worker_id = public.current_worker_id()
  )
);

create policy "admins manage assignments"
on public.route_assignments for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

create policy "workers read own assignments"
on public.route_assignments for select
using (worker_id = public.current_worker_id());

create or replace function public.start_assigned_route(target_route_id uuid)
returns public.routes
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_route public.routes;
begin
  if not exists (
    select 1 from public.route_assignments
    where route_id = target_route_id and worker_id = public.current_worker_id()
  ) then
    raise exception 'No autorizado';
  end if;

  update public.routes
  set status = 'in_progress',
      actual_started_at = coalesce(actual_started_at, now())
  where id = target_route_id and status = 'scheduled'
  returning * into updated_route;

  if updated_route.id is null then
    raise exception 'La ruta no puede iniciarse en su estado actual';
  end if;
  update public.workers
  set status = 'in_progress'
  where id in (select worker_id from public.route_assignments where route_id = target_route_id);
  return updated_route;
end;
$$;

create or replace function public.complete_assigned_route(target_route_id uuid)
returns public.routes
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_route public.routes;
begin
  if not exists (
    select 1 from public.route_assignments
    where route_id = target_route_id and worker_id = public.current_worker_id()
  ) then
    raise exception 'No autorizado';
  end if;

  update public.routes
  set status = 'completed',
      actual_started_at = coalesce(actual_started_at, now()),
      actual_completed_at = now()
  where id = target_route_id and status = 'in_progress'
  returning * into updated_route;

  if updated_route.id is null then
    raise exception 'La ruta debe estar iniciada antes de completarla';
  end if;
  update public.workers w
  set status = 'available'
  where w.id in (select worker_id from public.route_assignments where route_id = target_route_id)
    and not exists (
      select 1
      from public.route_assignments other_assignment
      join public.routes other_route on other_route.id = other_assignment.route_id
      where other_assignment.worker_id = w.id and other_route.status = 'in_progress'
    );
  return updated_route;
end;
$$;

create or replace function public.report_assigned_route_problem(target_route_id uuid, problem_notes text)
returns public.routes
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_route public.routes;
begin
  if not exists (
    select 1 from public.route_assignments
    where route_id = target_route_id and worker_id = public.current_worker_id()
  ) then
    raise exception 'No autorizado';
  end if;

  update public.routes
  set status = 'problem',
      notes = concat_ws(E'\n', nullif(notes, ''), 'Problema: ' || nullif(trim(problem_notes), ''))
  where id = target_route_id and status in ('scheduled', 'in_progress')
  returning * into updated_route;

  if updated_route.id is null then
    raise exception 'La ruta no puede reportarse en su estado actual';
  end if;
  update public.workers w
  set status = 'available'
  where w.id in (select worker_id from public.route_assignments where route_id = target_route_id)
    and not exists (
      select 1
      from public.route_assignments other_assignment
      join public.routes other_route on other_route.id = other_assignment.route_id
      where other_assignment.worker_id = w.id and other_route.status = 'in_progress'
    );
  return updated_route;
end;
$$;

revoke all on function public.start_assigned_route(uuid) from public;
revoke all on function public.complete_assigned_route(uuid) from public;
revoke all on function public.report_assigned_route_problem(uuid, text) from public;
grant execute on function public.start_assigned_route(uuid) to authenticated;
grant execute on function public.complete_assigned_route(uuid) to authenticated;
grant execute on function public.report_assigned_route_problem(uuid, text) to authenticated;

create view public.worker_worked_days
with (security_invoker = true)
as
select
  ra.worker_id,
  r.route_date as worked_date,
  count(*)::integer as route_count,
  count(*) filter (where r.status = 'completed')::integer as completed_route_count
from public.route_assignments ra
join public.routes r on r.id = ra.route_id
where r.actual_started_at is not null or r.status = 'completed'
group by ra.worker_id, r.route_date;
