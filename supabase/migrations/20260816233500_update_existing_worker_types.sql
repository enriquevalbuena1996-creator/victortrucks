-- Idempotent data-only migration. It updates existing workers by their exact
-- names and never inserts, deletes, or modifies account/access information.
update public.workers as worker
set worker_type = expected.worker_type::public.worker_type
from (
  values
    ('Yordanis', 'Figueroa', 'driver'),
    ('Luis', 'Roa', 'driver'),
    ('Jean', 'Mendez', 'helper'),
    ('José', 'Mendez', 'driver'),
    ('Víctor', 'Galvis', 'driver'),
    ('Alexis', 'Romero', 'helper'),
    ('Jhon', 'Kelvis', 'helper')
) as expected(first_name, last_name, worker_type)
where worker.first_name = expected.first_name
  and worker.last_name = expected.last_name
  and worker.worker_type is distinct from expected.worker_type::public.worker_type;
