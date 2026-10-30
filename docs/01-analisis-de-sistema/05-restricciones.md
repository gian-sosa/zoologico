# 05 · Restricciones del sistema

[Índice](../README.md) · [Drivers](06-driver-arquitectonicos.md)

## Restricciones observables

| ID | Restricción | Evidencia / efecto |
|---|---|---|
| RC01 | La interfaz es una SPA React + TypeScript construida con Vite. | `src/` y `vite.config.ts`; no hay renderizador Next.js. |
| RC02 | El backend está unificado en una entrada Node ESM. | `api/index.mjs`, `server/app/bootstrap.mjs`, `router.mjs`. |
| RC03 | Se implementan cinco módulos por capas. | `catalog`, `photos`, `documents`, `claims`, `tariffs` en `server/modules/`. |
| RC04 | Se conserva PostgreSQL compartido en Supabase. | Tablas de fauna, fotos, documentos, reclamos, tarifas y membresía. |
| RC05 | La autorización no depende de la UI. | Tokens, filtro institucional, membresía, RLS y comprobaciones en API. |
| RC06 | Ninguna clave `service_role` se entrega al navegador. | Variables privadas de Node; configuración pública `VITE_*`. |
| RC07 | Las rutas `/api/*` deben seguir funcionando tras el enrutamiento único. | Rewrites `vercel.json` y pruebas de contrato. |
| RC08 | Comunidad recodifica WebP antes de almacenarlo. | Sharp, tamaño final ≤ 300 KiB; cuotas SQL. |
| RC09 | Mesa de Partes admite PDF opcional de hasta 3 MiB. | `document.mjs` y controles HTTP. |
| RC10 | El libro requiere datos legales y configuración de Resend para habilitar el registro. | `claims/infrastructure/settings.mjs`. |
| RC11 | El catálogo SQL usa versionado optimista y estado de publicación. | `zoo_catalog_change` y migraciones. |
| RC12 | El frontend también lee algunos datos desde Supabase con RLS. | `prices.store.ts`, `photos.store.ts`, bandejas del personal. |
| RC13 | Los campos/tablas históricos conservan compatibilidad. | `discount_requests`, `createdAt` y rutas existentes. |
| RC14 | Operación web responsive y rutas públicas por especie. | `src/app/router.tsx` y estilos. |

## Límite de almacenamiento y datos

```mermaid
flowchart LR
    B["Navegador"] -->|"SDK público + JWT/RLS"| P[("PostgreSQL compartido")]
    B -->|"HTTPS"| API["Backend único"]
    API -->|"Acceso autorizado y RPC"| P
    API -->|"WebP, PDF, medios"| ST["Supabase Storage"]
    API -->|"Validación de token"| AUTH["Supabase Auth"]
```

**Una sola base relacional** no significa una sola tabla ni impide módulos independientes. Storage es un servicio de objetos, no una segunda base SQL.

## Límites relevantes

| Flujo | Control |
|---|---|
| Foto | 10 MiB original en cliente (según procesador), hasta 300 KiB procesada, sanitización Sharp; cuota SQL por identidad. |
| PDF | Hasta 3 MiB, reconocimiento básico de firma y fin de documento; **no equivale a antivirus**. |
| Reclamación | Cuerpo máximo 64 KiB; idempotencia por UUID + hash; servicio condicionado a configuración. |
| Fauna | Validación por dominio, permisos administrativos, control de versión y conflictos. |
| Tarifas | IDs y rangos permitidos; escritura por API con token y RLS. |

Las cuotas, límites del plan de Supabase, límites de funciones serverless y disponibilidad real deben comprobarse en el entorno. Los scripts `wrangler` de `package.json` **no prueban un despliegue Cloudflare activo**; Redis no aparece como dependencia implementada.
