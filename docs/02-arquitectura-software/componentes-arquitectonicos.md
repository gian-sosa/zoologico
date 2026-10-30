# Componentes arquitectónicos de la plataforma

[Índice](../README.md) · [Vista de tres capas](estilo-arquitectonico.md) · [C3](../04-modelo-c4/Nivel3-Diagrama-de-Componentes.md)

## Componentes por runtime

El proyecto **no** tiene una única aplicación Node que renderice el frontend: la SPA corre en el navegador, mientras que el backend es un **monolito modular con una entrada desplegable**. Ambos comparten capacidades de negocio en sus respectivos módulos.

| Componente | Código principal | Función |
|---|---|---|
| Enrutador web / layout | `src/app/router.tsx`, `RootLayout` | Enrutamiento público y carga diferida. |
| Catálogo React | `src/modules/catalog/` | Fichas, mapa, recinto y edición de fauna. |
| Fotos React | `src/modules/photos/` | Galería, carga y acciones permitidas. |
| Documentos React | `src/modules/documents/` | Formularios de Mesa de Partes y consulta autorizada. |
| Reclamos React | `src/modules/claims/` | Hoja, comprobante y bandeja. |
| Tarifas React | `src/modules/tariffs/` | Consulta pública y actualización administrativa. |
| Auth React | `src/modules/auth/` y `src/features/auth/` | Inicio de sesión y contexto de UI. |
| Entrada HTTP backend | `api/index.mjs` | Exporta `backend.handle`. |
| Composición backend | `server/app/bootstrap.mjs` | Conecta cinco módulos y crea el router. |
| Router HTTP | `server/app/router.mjs` | Distribuye seis rutas públicas, incluidas fauna-media. |
| Seguridad compartida | `server/core/auth/identity.mjs` | Sesión, membresía y rol administrativo. |

## Capa de lógica de negocio · Cinco módulos backend

| Módulo | Presentación HTTP | Aplicación y dominio | Infraestructura |
|---|---|---|---|
| Catálogo y recintos | `catalog/presentation/catalog.mjs` y `media.mjs` | `catalogChange`, `createCatalog`, reglas `shared/fauna.mjs`. | RPC `zoo_catalog_read/change` y Storage `species-media`. |
| Fotografías | `photos/presentation/controller.mjs` | Alta, decisión de moderación, retirada. | Supabase, Sharp y Storage `visitor-photos`. |
| Documentos | `documents/presentation/controller.mjs` | Registro, validación básica de PDF, borrado. | `discount_requests`, Storage `request-documents`. |
| Reclamaciones | `claims/presentation/controller.mjs` | Normalización/idempotencia de hoja. | `consumer_claims`, Resend condicionado. |
| Tarifas | `tariffs/presentation/controller.mjs` | Validación de precios, permisos. | `tariff_overrides`, JWT del actor y RLS. |

## Vista de componentes (Mermaid)

```mermaid
flowchart LR
    WEB["Frontend React<br/>módulos de presentación"] -->|"HTTPS /api/*"| ENTRY["api/index.mjs"]
    ENTRY --> BOOT["Bootstrap y router"]
    subgraph MOD["Backend modular, una unidad de despliegue"]
      direction TB
      CAT["Catálogo"] 
      PH["Fotografías"]
      DOC["Documentos"]
      CL["Reclamaciones"]
      TAR["Tarifas"]
    end
    BOOT --> CAT & PH & DOC & CL & TAR
    CAT & PH & DOC & CL & TAR --> ADP["Repositorios/adaptadores<br/>por módulo"]
    ADP --> PG[("PostgreSQL<br/>Una base compartida")]
    ADP --> ST["Supabase Storage"]
    BOOT --> AUTH["Supabase Auth y membresía"]
    CL -. "Correo opcional" .-> MAIL["Resend"]
```

**Simplificación:** `BOOT` **compone** los módulos y el router despacha peticiones; no existe un único repositorio común de todas las operaciones. El nodo de adaptadores agrupa implementaciones distintas.

## API backend y contratos

| Ruta | Métodos | Responsabilidad |
|---|---|---|
| `/api/fauna` | GET/POST | Lectura y cambio protegido de catálogo/recintos. |
| `/api/fauna-media` | POST | Subida de medios autorizada. |
| `/api/photos` | POST/PATCH | Carga, moderación y solicitudes de retirada. |
| `/api/documents` | POST/DELETE | Recepción y eliminación autorizada. |
| `/api/claims` | GET/POST | Configuración y alta idempotente. |
| `/api/tariffs` | POST | Cambios de tarifas bajo autorización. |

La SPA consulta algunos datos mediante el **SDK público de Supabase y RLS**, sin pasar por `/api/index`. El frontend nunca recibe `SUPABASE_SERVICE_ROLE_KEY`. Ver [C2](../04-modelo-c4/Nivel2-DiagramadeContenedores.md) para la distinción correcta entre contenedores.
