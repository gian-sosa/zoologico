# Diseño interno de módulos · Zoológico La Totorilla

[Índice](../../README.md) · [Estilo de tres capas](../../02-arquitectura-software/estilo-arquitectonico.md) · [Patrones](patrones-de-diseño.md) · [C4](../../04-modelo-c4/Nivel4-DiagramadeCodigo.md)

## Estructura de la solución

La organización arquitectónica distingue **tres capas lógicas** en la solución completa y **cinco módulos backend** dentro de una única función Node. Las rutas de presentación React están agrupadas en módulos frontend, pero no se ejecutan dentro del backend.

| Tres capas del estilo | Frontend · `src/` | Backend · `server/` |
|---|---|---|
| **1. Presentación** | `src/modules/*/presentation` (vistas), `src/app/router.tsx`. | `server/modules/*/presentation` (controladores HTTP). |
| **2. Lógica de negocio** | `src/modules/*/application` (hooks/acciones), `domain` (datos/reglas trasladadas). | `server/modules/*/application` (casos de uso) y `domain` (reglas puras). |
| **3. Datos** | `src/modules/*/infrastructure` y algunos stores todavía en `src/features/`. | `server/modules/*/infrastructure` (repositorios y adaptadores). |

**Clean Architecture** es el enfoque interno: separa la segunda capa en **aplicación + dominio** y exige dependencias hacia reglas/contratos. No equivale a cuatro capas adicionales del estilo.

## Organización relevante del código

```text
src/
  app/router.tsx
  modules/
    catalog/  photos/  documents/  claims/  tariffs/  auth/
      presentation/         # interfaces del navegador
      application/          # hooks, acciones y contratos de UI
      domain/               # tipos, funciones puras y datos del catálogo
      infrastructure/       # adaptadores frontend
  features/                 # tiendas de datos activas y reexportaciones
server/
  app/bootstrap.mjs         # fábrica única createBackend
  app/router.mjs            # despachador de rutas
  core/                     # Auth, DB, HTTP y errores
  modules/
    catalog/ photos/ documents/ claims/ tariffs/
      presentation/         # controladores Node
      application/          # casos de uso
      domain/               # reglas e invariantes
      infrastructure/       # repositorios y adaptadores
      index.mjs             # composición del módulo
api/index.mjs               # única entrada backend
supabase/migrations/        # PostgreSQL compartido, RLS y RPC
```

Los directorios antiguos `src/pages/`, `src/components/` y `src/features/` incluyen reexportaciones/compatibilidad y algunas implementaciones todavía activas; no deben presentarse como «todo el código del frontend migrado a un núcleo puro».

## Módulos de negocio y procesos

| Módulo | Caso principal | Dominio | Persistencia / recursos |
|---|---|---|---|
| **Catálogo y recintos** | Leer, publicar, editar especie/recinto y subir medios. | `catalogChange`, `validateSpecies`, `validateEnclosure`. | `zoo_species`, `zoo_enclosures`, asociaciones y RPC; `species-media`. |
| **Fotografías** | Reserva, carga, sanitización, moderación y retirada. | Estados de publicación, pertenencia y versión. | `visitor_photos`, Sharp, `visitor-photos`. |
| **Documentos** | Mesa de Partes, formulario, PDF y eliminación autorizada. | `documentValues`, formato y límites de PDF. | `discount_requests`, `request-documents`. |
| **Reclamaciones** | Validación, hoja idempotente y copia condicionada. | `validateClaim`, `submission_key` y hash. | `consumer_claims` y adaptador Resend. |
| **Tarifas** | Validación, actualización y restablecimiento. | `tariffChange`, membresía. | `tariff_overrides`, RLS/JWT. |
| **Identidad** | Inicio de sesión y rol de personal. | Política de autorización (transversal). | `server/core/auth`, `photo_admins`, Supabase Auth. |

## Diagrama de tres capas por módulo

```mermaid
flowchart TB
   UI["Pantalla React · Catálogo"]
   subgraph MONO["Backend modular · única ejecución Node"]
     CTRL["1. Presentación<br/>catalogController"]
     NEG["2. Negocio<br/>createCatalog + catalogChange"]
     DAT["3. Datos<br/>catalogRepository"]
     CTRL --> NEG --> DAT
   end
   UI -->|"POST /api/fauna · JWT"| CTRL
   DAT --> PG[("PostgreSQL<br/>zoo_catalog_change")]
   classDef db fill:#dcfce7,stroke:#16a34a,color:#14532d
   class PG db
```

Este diagrama explica **el recorrido de una solicitud**, no la dirección de imports en Clean Architecture. El caso de uso recibe el contrato `repository` por inyección; no importa `catalogRepository` directamente.

## Detalle del módulo Catálogo

```mermaid
sequenceDiagram
  actor Admin as Administrador
  participant UI as FaunaManager
  participant HTTP as catalogController
  participant UC as createCatalog.change
  participant D as catalogChange
  participant R as catalogRepository
  participant PG as RPC PostgreSQL
  Admin->>UI: Guardar especie
  UI->>HTTP: POST /api/fauna
  HTTP->>HTTP: Comprueba JWT y membresía
  HTTP->>UC: change(body, actor)
  UC->>D: Validar acción, versión y entidad
  D-->>UC: Cambio validado
  UC->>R: change(...)
  R->>PG: zoo_catalog_change
  PG-->>R: Éxito o conflicto
  UC-->>HTTP: Catálogo actualizado / error
  HTTP-->>UI: 200 / 409
```

Los archivos son `src/modules/catalog/presentation/FaunaManager.tsx`, `server/modules/catalog/presentation/catalog.mjs`, `application/catalog.mjs`, `domain/change.mjs` e `infrastructure/repository.mjs`.

## Otros comportamientos relevantes

**Fotografías:** se recodifican con Sharp antes de aprobar/publicar; los estados `uploading`, `pending`, `published`, `rejected` y `deleting` permiten recuperación ante fallos parciales. La marca `deletion_requested` es distinta del estado de publicación.

**Documentos:** la reserva y la confirmación del PDF son pasos distintos. El reconocimiento de formato no equivale a un antivirus.

**Reclamaciones:** reintentar con la misma clave y contenido recupera la hoja; otra carga con la misma clave puede generar conflicto. Resend se usa solo con configuración.

**Tarifas:** la SPA puede leer `tariff_overrides` vía SDK y RLS; las escrituras protegidas utilizan `POST /api/tariffs`.

## Verificación

`tests/architecture.test.mjs` comprueba límites del backend; `tests/frontend-module-boundaries.test.mjs` revisa rutas modulares y prohibiciones iniciales en el frontend; `tests/api-contract.test.mjs` protege rutas HTTP. Ejecutar `npm run build`, `npm run lint` y `npm test` después de cambios; las pruebas no sustituyen ensayos de carga ni revisión visual.
