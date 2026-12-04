-- Versión alineada con la migración aplicada mediante MCP.
-- SELECT ... FOR SHARE/UPDATE exige UPDATE sobre al menos una columna.
-- Solo el servidor puede ejecutar manage_staff; no se amplían permisos públicos.
grant update (role) on public.photo_admins to service_role;
grant update (role) on public.staff_invitations to service_role;
