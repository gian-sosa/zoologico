# Diseño interno de módulos · Zoológico La Totorilla

[Índice](../../README.md) · [Patrones](patrones-de-diseño.md) · [Principios](principios-de-diseño.md)

## Organización real

El backend utiliza cinco **módulos de negocio** construidos con fábricas de funciones ESM. Cada módulo publica su composición por `index.mjs`; el archivo `server/app/bootstrap.mjs` ensambla todos en una aplicación.

```text
server/
  app/
    bootstrap.mjs
    router.mjs
  core/
    auth/ database/ errors/ http/
  modules/
    catalog/
    photos/
    documents/
    claims/
    tariffs/
      domain/
      application/
      infrastructure/
      presentation/
      index.mjs
api/
  index.mjs
```

| Módulo | Dominio | Caso de uso | Infraestructura | Presentación |
|---|---|---|---|---|
| Catálogo | `change.mjs`, `media.mjs` | `catalog.mjs` | `repository.mjs` | `catalog.mjs`, `media.mjs` |
| Fotografías | `photo.mjs` | `photos.mjs` | `repository.mjs`, `image.mjs` | `controller.mjs` |
| Documentos | `document.mjs` | `documents.mjs` | `repository.mjs` | `controller.mjs` |
| Reclamaciones | `claim.mjs` | `claims.mjs` | `repository.mjs`, `mail.mjs`, `settings.mjs` | `controller.mjs` |
| Tarifas | `tariff.mjs` | `tariffs.mjs` | `repository.mjs` | `controller.mjs` |

## Ejemplo 1 · Catálogo de especies

```mermaid
flowchart LR
    UI["FaunaManager React"] -->|"POST /api/fauna"| CTR["catalogController"]
    CTR --> ID["identity.catalogAdmin"]
    CTR --> UC["createCatalog().change"]
    UC --> DOM["catalogChange<br/>validateSpecies / validateEnclosure"]
    UC --> REP["catalogRepository.change"]
    REP --> RPC[("RPC zoo_catalog_change<br/>PostgreSQL")]
    RPC -->|"Versión/conflicto/éxito"| REP
```

El validador de dominio comprueba acción, registro y versión. El repositorio encapsula `db.rpc(...)`. La escritura real se realiza en una función SQL transaccional con control de concurrencia; no se debe inventar una tabla separada por cada módulo.

## Ejemplo 2 · Fotografías y moderación

```mermaid
stateDiagram-v2
    [*] --> uploading: reserva SQL
    uploading --> pending: Storage confirma
    pending --> published: aprobar
    pending --> rejected: rechazar
    pending --> deleting: autorizar retiro
    published --> deleting: autorizar retiro
    rejected --> deleting: autorizar retiro
    deleting --> [*]: borrar objeto y registro
```

El propietario también puede establecer la **marca** `deletion_requested`, que **no** es un estado de publicación. El caso de uso `photoDecision` comprueba propiedad, rol y cambios concurrentes. `sanitizeWebp` usa Sharp y pertenece a infraestructura.

## Ejemplo 3 · Documentos y reclamaciones

- **Documentos:** `documentValues` verifica los campos; `recognizablePdf` reconoce formato básico (no antivirus). `createDocuments` coordina `reserve → upload → receive` si hay archivo; `discount_requests` conserva su nombre histórico.
- **Reclamaciones:** `validateClaim` valida campos; `createClaims.submit` usa clave única/hash para evitar duplicados. El adaptador de correo solo intenta Resend si hay configuración: una falla del correo no anula una hoja ya registrada.
- **Tarifas:** `tariffChange` valida IDs y precios; `createTariffs` comprueba membresía y usa repositorio con JWT, de modo que RLS vuelva a verificar permisos.

## Colaboración entre módulos

```mermaid
flowchart TB
    ROOT["bootstrap.mjs (composition root)"] --> C["catalogModule"]
    ROOT --> P["photosModule"]
    ROOT --> D["documentsModule"]
    ROOT --> R["claimsModule"]
    ROOT --> T["tariffsModule"]
    ROOT --> CORE["core: cliente de datos, identidad, HTTP"]
    C & P & D & R & T --> PG[("PostgreSQL compartido")]
    C & P & D --> ST["Storage"]
    R -. "Correo configurado" .-> MAIL["Resend"]
```

Las flechas entre módulos/servicios de este diagrama representan **composición y uso**, no HTTP entre microservicios.

## Fallos parciales y recuperación

| Caso | Estado posible | Consideración |
|---|---|---|
| Timeout de foto | `uploading` en BD, objeto posiblemente subido. | Limpieza supervisada; evitar borrar sin inspección. |
| Error al eliminar foto | `deleting`. | Reintentar eliminación antes de quitar fila. |
| PDF incompleto | `submission_status = uploading`. | Conciliación específica necesaria; no confundir con `received`. |
| Correo pendiente | Hoja persistida, `receipt_email_status = pending`. | Reintentos cuando esté configurado; `sent` significa aceptado por proveedor. |
| Edición concurrente de fauna | Error de versión. | Mostrar conflicto y refrescar catálogo. |

## Pruebas y evidencia

- `tests/architecture.test.mjs`: capas, imports entre módulos y ausencia de ciclos.
- `tests/api-contract.test.mjs` y `tests/local-api.test.mjs`: contratos y adaptador Vite.
- `server/fauna-api.test.mjs`, `tests/photos.test.mjs`, `server/claims-api.test.mjs`, `tests/documents-api.test.mjs` y `tests/tariffs-api.test.mjs`: contratos/operaciones en sus respectivos flujos.
- `supabase/tests/security.sql` y `fauna_security.sql`: permisos y reglas SQL en entorno preparado.

**No se declaran los tests como ejecutados aquí**. La arquitectura está comprobada por inspección de código; deben correrse los comandos para obtener un resultado de ejecución.
