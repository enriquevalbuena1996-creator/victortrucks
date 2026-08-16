# Configuración de Supabase para RutaFlota

1. Crea un proyecto de Supabase.
2. Ejecuta `supabase/migrations/20260816223000_worker_auth_and_assignments.sql` en el SQL Editor.
3. Copia `.env.example` a `.env.local` y completa las tres variables.
4. Crea el usuario de Víctor Galvis en Authentication > Users.
5. Vincula ese usuario con el trabajador existente y promuévelo a administrador:

```sql
update public.profiles
set role = 'admin', display_name = 'Víctor Galvis'
where id = 'UUID_DEL_USUARIO';

update public.workers
set user_id = 'UUID_DEL_USUARIO', email = 'EMAIL_CONFIGURADO', account_role = 'admin'
where first_name = 'Víctor' and last_name = 'Galvis';
```

`SUPABASE_SECRET_KEY` es exclusivamente de servidor y se usa solo para operaciones administrativas que requieren omitir RLS. Nunca debe tener el prefijo `NEXT_PUBLIC_` ni importarse desde componentes cliente.

Los trabajadores deben crearse desde `/workers`. Esa operación crea de forma coordinada:

- el usuario de Supabase Auth;
- su perfil con rol `worker`;
- el registro de trabajador vinculado.

Las políticas RLS limitan a cada trabajador a su propio registro, asignaciones y rutas. Los cambios de estado se realizan mediante funciones SQL que vuelven a validar la asignación en el servidor.
