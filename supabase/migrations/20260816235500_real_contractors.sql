create table if not exists public.contractors (
  id text primary key,
  company text not null,
  contact_name text,
  phone text,
  email text,
  address text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Canonical internal IDs; these are not external contractor identifiers.
insert into public.contractors (id, company, status)
values
  ('contractor-rxo-amazon', 'RXO LOGISTICS — AMAZON', 'active'),
  ('contractor-pulsen-best-buy', 'PULSEN LOGISTICS — BEST BUY', 'active'),
  ('contractor-maersk-lowes', 'MAERSK LOGISTICS — LOWES', 'active')
on conflict (id) do update
set company = excluded.company,
    status = 'active',
    updated_at = now();

-- Preserve route links when a canonical company already existed under another ID.
update public.routes as route
set contractor_id = case lower(trim(contractor.company))
  when lower('RXO LOGISTICS — AMAZON') then 'contractor-rxo-amazon'
  when lower('PULSEN LOGISTICS — BEST BUY') then 'contractor-pulsen-best-buy'
  when lower('MAERSK LOGISTICS — LOWES') then 'contractor-maersk-lowes'
end
from public.contractors as contractor
where route.contractor_id = contractor.id
  and lower(trim(contractor.company)) in (
    lower('RXO LOGISTICS — AMAZON'),
    lower('PULSEN LOGISTICS — BEST BUY'),
    lower('MAERSK LOGISTICS — LOWES')
  )
  and route.contractor_id not in (
    'contractor-rxo-amazon',
    'contractor-pulsen-best-buy',
    'contractor-maersk-lowes'
  );

-- Remove references to demo contractors before deleting those records.
update public.routes
set contractor_id = null
where contractor_id is not null
  and contractor_id not in (
    'contractor-rxo-amazon',
    'contractor-pulsen-best-buy',
    'contractor-maersk-lowes'
  );

delete from public.contractors
where id not in (
  'contractor-rxo-amazon',
  'contractor-pulsen-best-buy',
  'contractor-maersk-lowes'
);

create unique index if not exists contractors_company_unique
on public.contractors (lower(company));

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'routes_contractor_id_fkey'
      and conrelid = 'public.routes'::regclass
  ) then
    alter table public.routes
      add constraint routes_contractor_id_fkey
      foreign key (contractor_id)
      references public.contractors(id)
      on delete set null
      not valid;
  end if;
end
$$;

alter table public.routes validate constraint routes_contractor_id_fkey;
alter table public.contractors enable row level security;

drop policy if exists "admins manage contractors" on public.contractors;
create policy "admins manage contractors"
on public.contractors for all
to authenticated
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

drop policy if exists "workers read contractors for assigned routes" on public.contractors;
create policy "workers read contractors for assigned routes"
on public.contractors for select
to authenticated
using (
  public.current_app_role() = 'worker'
  and exists (
    select 1
    from public.routes route
    where route.contractor_id = contractors.id
      and public.current_worker_has_route(route.id)
  )
);

grant select, insert, update, delete on public.contractors to authenticated;
