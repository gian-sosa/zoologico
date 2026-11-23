# 05 · Restricciones y límites actuales

[Índice](../README.md) · [Drivers](06-driver-arquitectonicos.md) · [Operación de datos](../../BD.md)

| ID | Restricción | Evidencia / efecto |
|---|---|---|
| RC01 | SPA React/TypeScript con Vite, no Next.js. | `src/app/router.tsx`, `vite.config.ts`. |
| RC02 | Una entrada de backend Node ESM. | `api/index.mjs`, bootstrap y router. |
| RC03 | Cinco módulos backend: catálogo, documentos, reclamaciones, tarifas y personal. | `server/modules/`; equipo/Nosotros no añade un módulo Node. |
| RC04 | Un PostgreSQL Supabase compartido. | Fauna, perfiles, documentos, reclamos, tarifas, membresías e invitaciones. |
| RC05 | La UI no concede autorización. | Identidad verificada, membresía, jerarquía, RLS y RPC. |
| RC06 | Secretos solo en servidor. | `SUPABASE_SERVICE_ROLE_KEY` y `RESEND_API_KEY` nunca son `VITE_*`. |
| RC07 | Contratos públicos estables; API retirada responde 404. | `vercel.json`, `tests/api-contract.test.mjs`. |
| RC08 | Fotos de Nosotros optimizadas en cliente. | Original JPG/PNG/WebP hasta 10 MiB, WebP procesado hasta 300 KiB; SDK y RLS. |
| RC09 | PDF opcional hasta 3 MiB. | Validación de formato y recepción; no antivirus. |
| RC10 | Libro condicionado a datos legales, servidor y correo configurados. | `server/modules/claims/infrastructure/settings.mjs`; `ready` debe comprobarse en cada entorno. |
| RC11 | Catálogo con publicación y versión optimista. | RPC `zoo_catalog_change` y migraciones. |
| RC12 | Hay acceso directo de la SPA a Supabase. | Nosotros, lecturas de tarifas y bandejas; sujeto a RLS. |
| RC13 | Se conservan nombres históricos de datos. | `photo_admins`, `discount_requests`, `createdAt`; su nombre no implica funciones eliminadas. |
| RC14 | Responsive y rutas por especie. | No acredita carteles QR físicos ni usabilidad validada con usuarios. |
| RC15 | Tres capas lógicas, no tres procesos obligatorios. | Presentación, negocio y datos; React y Node tienen runtimes distintos. |
| RC16 | Clean Architecture más estricta en backend. | Aplicación + dominio; puertos funcionales e infraestructura inyectada. |
| RC17 | No crear abstracciones sin responsabilidad. | No hay repositorio genérico, DI container ni fachada raíz por módulo frontend. |
| RC18 | Invitaciones jerárquicas institucionales. | Vigencia de 14 días, identidad Google confirmada, roles inmutables y general protegido en SQL. |

## Archivos y fallos parciales

| Flujo | Control | Límite |
|---|---|---|
| Nosotros | Validación/optimización cliente, bucket público `nosotros`, escritura solo administrativa. | Foto y perfil no comparten transacción distribuida. |
| Medios fauna | WebP hasta 300 KiB; audio MP3/OGG/WAV hasta 3 MiB; servidor valida y recodifica imagen con Sharp. | Una subida previa no forma parte de la transacción de edición de ficha. |
| Mesa de Partes | PDF privado hasta 3 MiB; estados `uploading` y `received`; cuota por identidad/día. | Requiere conciliación operativa de cargas incompletas; no protección integral ante muchas identidades. |
| Reclamaciones | Cuerpo HTTP hasta 64 KiB, clave UUID y hash. | Correo pendiente no significa entregado; no existe gestión completa de respuestas desde la bandeja. |
| Tarifas | API/UI aceptan precios de 0 a 999 con dos decimales. | La restricción SQL histórica admite hasta 100000; no confundir límite de persistencia con aceptación de API. |

## Entorno y costes

El sitio de referencia es `https://www.zoototorilla.lat`. DNS está gestionado
en Cloudflare y la aplicación comprobada se entrega por Vercel. Una integración
Workers Builds aprobada no demuestra paridad funcional de backend en Cloudflare.

El plan Supabase Free no requiere activar Automatic branching para estas pruebas.
Los previews de Vercel, el check Supabase y CI son mecanismos independientes.
No se activan servicios pagos ni se modifican proveedores por documentar SDD.

No hay pagos, reservas ni Redis. Las cuotas y límites del hosting no equivalen
a resultados de carga medidos.
