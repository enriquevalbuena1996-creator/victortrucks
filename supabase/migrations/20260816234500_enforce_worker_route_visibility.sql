-- Reassert route visibility through one server-side assignment check.
-- Admin policies remain unchanged and continue to allow full access.

create or replace function public.current_worker_has_route(target_route_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.route_assignments assignment
    join public.workers worker on worker.id = assignment.worker_id
    where assignment.route_id = target_route_id
      and worker.user_id = auth.uid()
      and worker.active
  )
$$;

revoke all on function public.current_worker_has_route(uuid) from public;
grant execute on function public.current_worker_has_route(uuid) to authenticated;

drop policy if exists "workers read assigned routes" on public.routes;
create policy "workers read assigned routes"
on public.routes for select
to authenticated
using (
  public.current_app_role() = 'worker'
  and public.current_worker_has_route(id)
);

drop policy if exists "workers read own assignments" on public.route_assignments;
create policy "workers read own assignments"
on public.route_assignments for select
to authenticated
using (
  public.current_app_role() = 'worker'
  and worker_id = public.current_worker_id()
);
