# Activación remota del CMS de fauna

Fecha: 27 de octubre de 2026. Proyecto: `tmghqycqicfzsxlercae`. Autorización del usuario: «Habilitar el guardado real, usar el MCP de supabase».

## Aplicación por MCP

Se inspeccionaron primero las tablas existentes, historial de migraciones, permisos del esquema privado, buckets y avisos de seguridad/rendimiento. Las tablas nuevas no existían y las dos migraciones de fauna estaban pendientes. Se aplicaron con `apply_migration`, una vez cada una, y se verificó después el historial:

| Versión remota y archivo local alineado | Nombre | SHA-256 del SQL aplicado |
| --- | --- | --- |
| `20261027200802_fauna_cms.sql` | `fauna_cms` | `de4e4405c4a166cfb670982c567a7796db083fff7bd2d5235723b60964dd8b3c` |
| `20261027200815_fauna_initial_catalog.sql` | `fauna_initial_catalog` | `b3827ba82a4955424d03f54b997810fb273195cc38dd0627103c766d9ec15d8d` |

No se cambiaron el contenido SQL de las migraciones ni el historial de las migraciones previas. Los archivos preparados anteriormente se renombraron para coincidir con las versiones asignadas por el MCP. No se hizo un respaldo completo; fue una activación aditiva sobre tablas de fauna inexistentes, sin sobrescribir datos anteriores.

## Resultados comprobados

- 57 fichas, todas publicadas y disponibles; 57 recintos; 71 asociaciones.
- Comparación del catálogo local con el remoto: todas las URLs, asignaciones y cantidades de preguntas coinciden; todos los nombres, números y coordenadas de recintos coinciden. Hay 56 puntos; el recinto 60 no tiene coordenadas.
- `zoo_catalog_read(false)` devuelve las 57 fichas públicas.
- Data API remoto verificado por HTTP con clave pública activa, sin imprimirla: lectura de las tres tablas con conteos 57/57/71 (HTTP 206 por paginación) y rechazo de la llamada pública al RPC privilegiado (`42501`, HTTP 401). No se necesitó modificar la exposición de otros objetos.
- RLS habilitado en `zoo_species`, `zoo_enclosures`, `zoo_species_enclosures` y `private.zoo_catalog_audit`.
- `zoo_catalog_read` y `zoo_catalog_change`: `SECURITY INVOKER`; ejecutables por `service_role`, no por `anon` ni `authenticated`.
- `supabase/tests/fauna_security.sql` pasó en el proyecto real y revirtió sus datos temporales.
- Prueba persistente mediante RPC/MCP como servidor: se creó un borrador técnico, se confirmó en una llamada posterior, se actualizó a versión 2 y se eliminó. Se verificó que un visitante no podía leerlo. Al terminar quedan las 57 fichas originales y cero fichas de prueba; se conservan las tres operaciones técnicas en la auditoría privada bajo la membresía administradora existente. No se creó ni modificó ninguna cuenta de Auth.
- Buckets originales `visitor-photos` y `request-documents` siguen privados. El nuevo `species-media` es público exclusivamente para recursos educativos y limita archivos a 3 MiB y formatos WebP/MP3/OGG/WAV.
- Los conteos anteriores y posteriores coinciden: 1 administrador, 6 tarifas, 0 fotos, 0 solicitudes y 0 reclamaciones. No se modificaron sus permisos.

## Avisos de Supabase

Los avisos de seguridad previos siguen iguales: políticas relacionadas con sesiones anónimas en tablas anteriores y protección de contraseñas filtradas deshabilitada. No se modificaron funciones ajenas al CMS para silenciarlos. No aparecieron avisos nuevos de seguridad para las tablas de fauna. Los avisos de rendimiento incluyen dos índices nuevos todavía sin uso; se conservaron porque respaldan claves foráneas y consultas futuras, no se eliminan por falta de tráfico tras la creación.

- [Aviso de políticas y sesiones anónimas](https://supabase.com/docs/guides/database/database-advisors?queryGroups=lint&lint=0012_auth_allow_anonymous_sign_ins)
- [Protección de contraseñas filtradas](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
- [Aviso de índices sin uso](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index)

## Límite de esta activación

La base remota ya admite persistencia real. La comprobación local encontró que `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` no están configuradas para las API Node locales; no se extrajeron ni imprimieron claves. **El usuario confirmó que ambas ya están configuradas en Vercel.** La ausencia local no implica ausencia en Vercel: no se requiere duplicarlas allí. Solo son necesarias localmente si se quiere probar con `npm run dev` contra la base remota.

Comprobación HTTP posterior sobre `https://zoologico-totorilla.vercel.app`: la raíz responde 200, mientras `/api/fauna` y `/api/fauna-media` devuelven 404. Las nuevas API no están disponibles en el dominio público comprobado. El siguiente paso es desplegar esta versión de la aplicación y sus API, no volver a configurar las variables que el usuario ya tiene en Vercel.

No se desplegó la aplicación ni se modificó Vercel. La prueba remota verifica RPC, persistencia y permisos de SQL, no un inicio OAuth ni una subida real de archivos desde la web. Para habilitar la versión publicada es necesario desplegar la aplicación y las nuevas API Node con las variables privadas del servidor.
