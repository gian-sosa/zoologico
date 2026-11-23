# Componentes arquitectónicos actuales

[Índice](../README.md) · [Visión integral](arquitectura-inicial.md) · [C3](../04-modelo-c4/Nivel3-Diagrama-de-Componentes.md)

## Navegador

| Unidad | Código | Responsabilidad |
|---|---|---|
| Rutas y layout | `src/app/router.tsx`, `src/app/RootLayout.tsx` | Carga diferida, navegación y marco compartido. |
| Páginas generales | `src/pages/` | Portada, panel que integra módulos y 404; no duplica vistas modulares con reexportaciones. |
| Catálogo | `src/modules/catalog/` | Mapa, fichas, recintos, medios y CMS. |
| Documentos | `src/modules/documents/` | Formulario y acceso a bandeja/adjuntos. |
| Reclamaciones | `src/modules/claims/` | Hoja, impresión y consulta administrativa. |
| Tarifas | `src/modules/tariffs/` | Consulta y editor por lote. |
| Auth | `src/modules/auth/`, `src/features/auth/` | Login, rol actual, errores y cierre local de sesión. |
| Equipo / Nosotros | `src/modules/team/` | Perfiles públicos, guardado y limpieza de fotos, store Supabase. |
| Personal / permisos | `src/modules/staff/` | Vista, hook y cliente HTTP de invitaciones y revocación. |

**Equipo público y personal autorizado no son lo mismo:** un perfil en `nosotros`
no concede membresía en `photo_admins` y una membresía no publica una biografía.

## Backend: cinco módulos y una entrada

| Módulo | Presentación | Aplicación / dominio | Infraestructura |
|---|---|---|---|
| Catálogo | `catalog/presentation/catalog.mjs`, `media.mjs` | `createCatalog`, `catalogChange`, reglas de fauna/medios. | RPC `zoo_catalog_read/change`, `species-media`. |
| Documentos | `documents/presentation/controller.mjs` | `createDocuments`, validación PDF y recepción. | `discount_requests`, bucket privado `request-documents`. |
| Reclamaciones | `claims/presentation/controller.mjs` | `createClaims`, normalización e idempotencia. | `consumer_claims`, configuración y Resend condicionado. |
| Tarifas | `tariffs/presentation/controller.mjs` | `createTariffs`, reglas de precio/lote. | `tariff_overrides` con JWT del actor y RLS. |
| Personal | `staff/presentation/controller.mjs` | `createStaff`, jerarquía y vigencia de invitación. | `photo_admins`, `staff_invitations`, RPC `manage_staff` y auditoría SQL. |

`server/app/bootstrap.mjs` conecta módulos, identidad y procesamiento de medios.
`server/app/router.mjs` solo despacha handlers. `server/core/media/image.mjs`
comparte Sharp sin depender de un módulo de fotos eliminado.

## Contratos HTTP

| Ruta | Métodos | Resultado / responsabilidad |
|---|---|---|
| `/api/fauna` | GET, POST | Catálogo público o administrativo; cambios con versión esperada. |
| `/api/fauna-media` | POST | Subida autorizada; devuelve `src` del recurso. |
| `/api/documents` | POST, DELETE | Recepción con PDF opcional y borrado autorizado. |
| `/api/claims` | GET, POST | `ready`/datos públicos del proveedor o registro idempotente. |
| `/api/tariffs` | POST | Guardar/restablecer categorías permitidas; `{ ok: true }`. |
| `/api/staff` | GET, POST, DELETE | Listar inferiores, invitar y revocar. |
| `/api/staff-access` | POST | Verificar acceso o activar invitación; devuelve rol. |

Todas llegan a `api/index.mjs`; `vercel.json` mantiene rewrites y el fallback
de la SPA. Métodos no admitidos devuelven 405 con `Allow`; la API propia usa
`Cache-Control: no-store`, excepto el GET público exitoso de fauna sin
credenciales ni actualización forzada: permite 60 s de caché compartida.

No existen `/api/photos` ni `/api/team`. Nosotros usa el SDK público/RLS.
Varias bandejas y lecturas públicas también usan Data API directamente.

## Despacho y persistencia

```mermaid
flowchart LR
    SPA["SPA React"] --> ENTRY["api/index.mjs"]
    ENTRY --> ROUTER["Router: Map de siete rutas"]
    ROOT["Bootstrap: composición"] -. Conecta .-> ROUTER
    ROOT -. Construye .-> MOD["Catálogo, documentos, reclamos, tarifas, personal"]
    ROUTER --> MOD
    MOD --> ADP["Adaptadores propios de cada módulo"]
    ADP --> PG[("PostgreSQL compartido")]
    ADP --> ST["Storage"]
    MOD --> AUTH["Identidad de servidor"]
    SPA -->|SDK público y RLS: Nosotros y lecturas| PG
```

El nodo de adaptadores agrupa implementaciones, no es un repositorio genérico
ni un servicio independiente. Los contratos se prueban en
`tests/api-contract.test.mjs` y `tests/local-api.test.mjs`.
