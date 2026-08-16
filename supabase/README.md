# Configuración de Supabase para RutaFlota

1. Crea un proyecto de Supabase.
2. Ejecuta `supabase/migrations/20260816223000_worker_auth_and_assignments.sql` en el SQL Editor.
3. Copia `.env.example` a `.env.local` y completa las tres variables.
4. Crea el primer usuario administrador en Authentication > Users.
5. Promueve ese usuario una sola vez desde el SQL Editor:

```sql
update public.profiles
set role = 'admin', display_name = 'Administrador RutaFlota'
where id = 'UUID_DEL_USUARIO';
```

`SUPABASE_SERVICE_ROLE_KEY` es exclusivamente de servidor. Nunca debe tener el prefijo `NEXT_PUBLIC_`.

Los trabajadores deben crearse desde `/workers`. Esa operación crea de forma coordinada:

- el usuario de Supabase Auth;
- su perfil con rol `worker`;
- el registro de trabajador vinculado.

Las políticas RLS limitan a cada trabajador a su propio registro, asignaciones y rutas. Los cambios de estado se realizan mediante funciones SQL que vuelven a validar la asignación en el servidor.
