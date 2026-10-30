# Componentes arquitectónicos · backend y frontend

[Índice](../README.md) · [Vista global](arquitectura-inicial.md) · [C4 · Componentes](../04-modelo-c4/Nivel3-Diagrama-de-Componentes.md)

## 1. Descomposición del backend unificado

| ID | Componente | Archivo / contrato principal | Función |
|---|---|---|---|
| CS01 | Entrada Node | `api/index.mjs` | Una función exportada, delega en el bootstrap. |
| CS02 | Composición | `server/app/bootstrap.mjs` | Construye módulos con dependencias compartidas. |
| CS03 | Router interno | `server/app/router.mjs` | Despacha rutas `/api/*` a controladores. |
| CS04 | Identidad común | `server/core/auth/identity.mjs` | Verifica usuario, membresía y autorización de catálogo. |
| CS05 | Cliente de persistencia | `server/core/database/client.mjs` | Crea cliente servidor y contexto de JWT cuando corresponde. |
| CS06 | Catálogo | `server/modules/catalog/` | Consultar/cambiar fauna, recintos y medios. |
| CS07 | Fotografías | `server/modules/photos/` | Subida WebP, moderación, retirada y limpieza. |
| CS08 | Documentos | `server/modules/documents/` | PDF y solicitudes, lectura/borrado autorizado. |
| CS09 | Reclamaciones | `server/modules/claims/` | Validación, idempotencia, registro y correo. |
| CS10 | Tarifas | `server/modules/tariffs/` | Cambio/restablecimiento mediante JWT + RLS. |

Todos los módulos de negocio contienen carpetas `domain`, `application`, `infrastructure` y `presentation`. El archivo `index.mjs` de cada módulo compone sus adaptadores y casos de uso. **Los módulos no son procesos independientes.**

## 2. Relaciones entre componentes

```mermaid
flowchart LR
    UI["SPA React"] --> API["api/index.mjs"]
    API --> ROUTE["router"]
    ROUTE --> C["Módulo catálogo"]
    ROUTE --> F["Módulo fotos"]
    ROUTE --> D["Módulo documentos"]
    ROUTE --> R["Módulo reclamaciones"]
    ROUTE --> T["Módulo tarifas"]
    C & F & D & R & T --> CORE["core: Auth, DB, HTTP, errores"]
    C & F & D & R & T --> PG[("Supabase PostgreSQL")]
    C & F & D --> ST["Supabase Storage"]
    R -. "Si habilitado" .-> MAIL["Resend"]
```

La conexión a `core` indica utilización de utilidades/servicios compartidos (no que cada caso de uso importe todas las capas). Los módulos resuelven sus servicios desde `bootstrap.mjs`.

## 3. Componentes del navegador

| Componente | Ubicación / papel |
|---|---|
| Rutas y layout | `src/app/router.tsx`, `RootLayout`, `RequireAdmin`. |
| Fauna y actividades | `src/features/animals/`, fichas y componentes educativos. |
| Mapa y directorio | `src/features/zoo/`, `MapaPage.tsx`. |
| Gestión de catálogo | `src/features/catalog/`, `FaunaManager`, `catalog.store.ts`. |
| Comunidad | `src/features/community/`, `PhotoWall`. |
| Tarifas | `src/features/tickets/`, lectura de overrides; escritura por `/api/tariffs`. |
| Mesa de Partes | `src/features/requests/`, formulario y bandeja privada. |
| Reclamaciones | `src/features/claims/`, hoja y bandeja privada. |
| Sesiones | `src/features/auth/`, Supabase Auth y estados de UI. |

## 4. API y operaciones

| Ruta | Métodos | Control principal |
|---|---|---|
| `/api/fauna` | GET/POST | Admin para borradores/cambios, validador de dominio, RPC. |
| `/api/fauna-media` | POST | Admin, formato y tamaño, almacenamiento de fauna. |
| `/api/photos` | POST/PATCH | Sesión, propiedad/membresía, estados y Sharp. |
| `/api/documents` | POST/DELETE | Sesión, PDF, cuota, permisos de borrado. |
| `/api/claims` | GET/POST | Configuración, validación, clave idempotente y copia condicionada. |
| `/api/tariffs` | POST | Usuario y membresía; persistencia con JWT/RLS. |

## 5. Repositorios y datos

| Repositorio/adaptador | Tablas/buckets |
|---|---|
| Catálogo | RPC `zoo_catalog_read`, `zoo_catalog_change`; `species-media`. |
| Fotos | `visitor_photos`, `visitor-photos`; membresía `photo_admins`. |
| Documentos | `discount_requests`, `request-documents`. |
| Reclamaciones | `consumer_claims` y adaptador opcional a Resend. |
| Tarifas | `tariff_overrides`; JWT del actor y RLS. |

Un repositorio aquí es una **fábrica de funciones de persistencia**; no se necesita una clase `Repository` orientada a objetos para aplicar el patrón.
