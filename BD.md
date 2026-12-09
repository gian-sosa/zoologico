# Persistencia y seguridad — Supabase

Proyecto conectado: `tmghqycqicfzsxlercae`.
El esquema se aplicó mediante el MCP de Supabase. Las migraciones versionadas
en `supabase/migrations/` reflejan los mismos identificadores del historial remoto.
No volver a ejecutar estos archivos manualmente sobre el proyecto ya migrado.

Las versiones canónicas de mantenimiento y personal son
`20261030064105_species_maintenance_status.sql` y
`20261122054054_staff_hierarchy_role_management.sql`.
Sus versiones locales anteriores (`20261030064038` y `20261122040000`) se
corrigieron comparando el SQL con `supabase_migrations.schema_migrations`:
el contenido coincidía, pero los identificadores no. Solo se renombraron
archivos; no se modificaron datos ni el historial de producción.
Al aplicar una migración por MCP, guardar el archivo con la versión que
devuelva el historial remoto, no con una fecha estimada.

## Datos y permisos

| Tabla | Lectura | Escritura |
|---|---|---|
| `tariff_overrides` | Pública | Administradores autorizados mediante RLS |
| `nosotros` | Pública | Solo administradores autorizados mediante RLS |
| `discount_requests` | Solo administradores | Solo API del servidor |
| `consumer_claims` | Solo administradores; no expone claves de idempotencia ni hashes | Alta solo desde API; actualización limitada a correo, acciones y respuesta |
| `photo_admins` | Cada usuario consulta únicamente su propia membresía | Solo gestión confiable desde SQL/servidor |
| `staff_invitations` | Solo servidor autorizado | Invitación de nivel inferior y activación controlada; no exponer al cliente |
| `staff_audit` | Solo servidor con permiso | Auditoría de invitación, activación, revocación y cancelación |
| `private.daily_submissions` | Sin acceso desde el navegador ni Data API | Contadores transaccionales del servidor |

Todas las tablas tienen RLS y permisos explícitos. No hay autoalta administrativa
por dominio, ni decisiones basadas en `user_metadata`. El frontend también exige
una fila en `photo_admins`; las políticas son la barrera real de autorización.
Se conserva el nombre histórico `discount_requests` para Mesa de Partes.
El catálogo, recintos, disponibilidad y cuestionarios se administran mediante
CMS y RPC. Los datos locales de fauna son semilla/fallback controlado, no la
única fuente del catálogo publicado.

`nosotros` almacena `id`, `nombre`, `biografia`, `ocupacion`, `foto_path`,
`created_at` y `updated_at`. El panel permite agregar, editar y eliminar perfiles.
Nombre y ocupación admiten hasta 150 caracteres; la biografía, hasta 2000.
Blog fue retirado: se eliminaron `visitor_photos`, su bucket vacío y `/api/photos`.
Se conserva `photo_admins`, que autoriza todas las secciones administrativas.

## Archivos

* `nosotros`: bucket público, solo WebP, máximo 300 KiB. El administrador
  selecciona JPG, PNG o WebP de hasta 10 MiB; el navegador valida y optimiza
  los píxeles antes de subir. RLS limita altas y bajas a administradores e
  impide eliminar fotos todavía referenciadas por un perfil.
* `request-documents`: solo PDF, máximo 3 MiB. Solo el personal autorizado puede
  generar una URL de descarga, y únicamente después de completar la recepción.
* Los documentos se suben y eliminan mediante la API del servidor. Las fotos
  del personal se gestionan con Supabase Storage y la sesión del administrador.
* Las URL firmadas son credenciales temporales: no registrarlas en logs ni
  compartirlas indebidamente. La revocación de un permiso no invalida una URL ya
  emitida antes de su vencimiento (documentos: un minuto).
* La validación PDF existente **no es antivirus**. Para operación institucional,
  incorporar análisis de archivos antes de habilitar su descarga si se requiere.

### Gestión del equipo

La página `/nosotros` muestra únicamente perfiles reales registrados por el
administrador; inicialmente presenta un estado vacío. El alta requiere nombre,
ocupación, biografía y fotografía. Cada alta usa un UUID estable para que un
reintento no duplique el perfil. Al reemplazar una foto se guarda primero el
perfil y después se retira el archivo anterior. Las fotos sin referencia tras
una interrupción pueden conciliarse mediante Storage API; no borrar objetos con SQL.

Pruebas: `npm run test:team`, `node scripts/verify-team-browser.mjs` y
`supabase/tests/security.sql` (transaccional, termina con `ROLLBACK`).

## Configuración pendiente de despliegue

1. Frontend: `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (acepta la clave
   **publishable**, recomendada). Revisar el entorno sin publicar sus valores.
2. Backend Node/Vercel: `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. Esta última
   es secreta: **nunca** colocarla en una variable `VITE_*`, repositorio o navegador.
   El MCP no proporciona esta clave; debe configurarla el responsable en el host.
3. En Supabase Auth, configurar Google, las URL de redirección exactas de producción
    y localhost, y las sesiones anónimas usadas para Mesa de Partes.
   Habilitar CAPTCHA y límites de Auth para evitar creación masiva de identidades.
   **Estado comprobado:** Google y `anonymous_users` están habilitados. La opción
   de sesiones anónimas fue activada por el responsable en el Dashboard.
4. El libro requiere `CLAIMS_PROVIDER_*`, `CLAIMS_PRIVACY_*`, `RESEND_API_KEY` y
   `CLAIMS_EMAIL_FROM`. Usar datos legales reales y un remitente
   verificado. **No se ha habilitado con datos ficticios.**
5. `npm run dev` ejecuta también las API Node de `api/*.mjs` mediante
   `server/vite-api.mjs`. Carga las variables privadas del `.env` solo en el proceso
   del servidor; no las expone al frontend. Configurar `SUPABASE_URL` y
   `SUPABASE_SERVICE_ROLE_KEY` en `.env` y reiniciar el comando después de cambiarlas.
   Si faltan, las API devuelven un error JSON de configuración (503), no código
   JavaScript ni HTML. No enviar la clave por chat ni añadirle el prefijo `VITE_`.
   `npm run preview` sigue sirviendo solo la compilación estática: no probar envíos
   con ese comando. En producción, Vercel ejecuta los handlers sin este adaptador.

### Gestión jerárquica vigente

`photo_admins` conserva su nombre histórico y contiene `role` y `email`.
La migración de jerarquía promovió una membresía existente a Administrador
General; no debe repetirse ni reutilizarse como un formulario de alta.

- General invita/revoca administradores del zoológico o colaboradores.
- Administrador del zoológico invita/revoca únicamente colaboradores.
- Invitaciones duran 14 días; la activación verifica cuenta Google institucional
  confirmada y consume la invitación en la transacción de alta.
- Roles/identidades son inmutables; cambiar un acceso inferior requiere
  retirarlo e invitarlo nuevamente. El general está protegido contra eliminación.
- `/api/staff` revalida actor y jerarquía; `manage_staff` revalida y audita
  transaccionalmente. `/api/staff-access` devuelve el rol o activa una invitación.
- Colaborador solo accede a bienvenida y cierre de sesión; no CRUD administrativo.

No insertar membresías solo con `user_id`: la regla actual exige identidad,
correo, rol e invitación. Para nuevas cuentas usar el panel/API autorizado.
Recuperar el general es una operación técnica excepcional, no autoservicio.
Una fila en `nosotros` no concede acceso a ninguna cuenta.

## Integridad y operación

* Tarifas: IDs restringidos; la API/UI valida precios de S/ 0 a S/ 999 con dos
  decimales. La restricción SQL histórica permite hasta S/ 100 000; no es el
  límite aceptado por la API.
  No se duplican las tarifas base: la ausencia de un override conserva los valores
  definidos en `tickets.config.ts` y permite restablecerlos.
* Cuotas: 10 documentos por identidad/día
  (`America/Lima`), incluidas subidas incompletas. Los contadores atómicos no se
  reinician al borrar una fila. No son protección suficiente ante muchas identidades:
  aplicar también CAPTCHA/rate limiting en el host de las API antes de producción.
* Reclamaciones: clave de envío única y hash comprobado por la API. Numeración
  generada por PostgreSQL; las secuencias pueden tener saltos tras conflictos o
  transacciones fallidas. No reiniciar la secuencia ni prometer numeración sin saltos.
* La `service_role` no tiene permiso de borrar reclamaciones ni de modificar su
  contenido original. La bandeja actual solo consulta: no implementa envío de
  respuestas ni una gestión completa del expediente.
* Establecer copias de seguridad y una política de conservación/recuperación con
  el responsable legal. No se programaron borrados automáticos de datos personales.
* Las reservas `uploading` y los archivos huérfanos tras fallos requieren una tarea
  de conciliación. No borrar objetos mediante SQL sobre `storage.objects`: usar la
  API de Storage tras verificar antigüedad y estado.
* Los contadores diarios históricos pueden purgarse mediante una tarea confiable
  después de su ventana de control; no exponen el contenido de los formularios.

## Verificación

`node --test tests/rf20-sql.test.mjs` ejecuta `supabase/tests/security.sql`
en PostgreSQL local (PGlite), con migraciones del repositorio y fixtures
de la jerarquía actual. La suite cambia a `anon`, `authenticated` y
`service_role`, termina con `ROLLBACK` y verifica que no conserva los
fixtures de la prueba. También se ejecuta vía `npm test`. El archivo SQL
depende de la preparación del arnés; no se debe ejecutar en producción.

Los escenarios contemplan RLS, lectura pública de Nosotros, escritura exclusiva de administradores,
denegación de autoalta, privacidad de documentos/reclamos, cuotas, upsert
administrativo, idempotencia, retención y configuración de almacenamiento.
No sustituye una prueba completa de Google OAuth, correo ni antivirus.

Los permisos de Nosotros se verificaron previamente con roles
reales dentro de transacciones revertidas, incluyendo visitantes anónimos;
esa evidencia anterior no reemplaza una regresión tras cambiar la jerarquía.
El advisor señala políticas dirigidas a `authenticated` porque ese rol incluye
sesiones anónimas; la autorización adicional `private.is_admin()` impide sus
escrituras, como comprueban las pruebas:
[detalle del aviso](https://supabase.com/docs/guides/database/database-advisors?queryGroups=lint&lint=0012_auth_allow_anonymous_sign_ins).
Continúa el aviso preexistente de **protección contra contraseñas filtradas deshabilitada**, configurable
en Auth según el plan: [guía oficial](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
Los índices recién creados pueden aparecer como «sin uso» hasta que haya tráfico;
no eliminarlos solo por ese aviso inicial: [explicación del advisor](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index).

## Escalabilidad y evidencia (criterio 9)

Las nueve versiones del historial seguían coincidiendo con `supabase/migrations/` en la revisión de solo lectura del 9 de diciembre de 2026. Se conserva `discount_requests_inbox_idx` y los índices de asociación; no se aplicó ninguna migración. El [diagnóstico y las comparativas](docs/validacion/ejecucion-rubrica.md#criterio-9-escalabilidad-de-base-de-datos) separan métricas agregadas de Supabase, volúmenes sintéticos hasta 100 000 filas en PGlite y cuatro invariantes de concurrencia en PostgreSQL nativo. Los presupuestos de SQL locales (100 ms para paginadas y 200 ms para críticas, p95) son referencias, no SLA de la aplicación ni promesa de usuarios concurrentes.

Reproducción: `npm run test:db-scale` para la línea base anterior y `npm run test:db-growth` para la matriz ampliada. El workflow `validate` publica JSON, CSV y planes de su ejecución corta. La prueba opcional de PostgreSQL nativo usa binarios locales, un clúster descartable y dos conexiones de trabajo observadas; nunca apunta al servidor alojado.
