# Modelo C4 · Nivel 4: Código del módulo Catálogo

[Índice](../README.md) · [C3 · Componentes](Nivel3-Diagrama-de-Componentes.md) · [Diseño interno](../03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md)

## Alcance

Ampliamos el **componente Catálogo del C3** con **funciones existentes**: edición de una especie, comprobación del administrador, validación del cambio, caso de uso y repositorio Supabase. Los nodos representan funciones/contratos reales, no clases UML inventadas. Este escenario corresponde a **HU16 → RF22 → CA-RF22** de la [especificación SDD](../01-analisis-de-sistema/03-requisitos-funcionales.md).

## Diagrama C4 · Código (Mermaid)

```mermaid
flowchart LR
    UI["FaunaManager.tsx<br/>Pantalla administrativa"] -->|saveCatalogChange; POST /api/fauna + JWT| CTRL["catalogController(resolve)<br/>presentation/catalog.mjs"]
    CTRL -->|Verifica token y membresía| ID["identity.catalogAdmin(...)<br/>core/auth/identity.mjs"]
    CTRL -->|"change(body, actor)"| UC["createCatalog(...).change<br/>application/catalog.mjs"]
    UC -->|Valida y normaliza| DOM["catalogChange(body)<br/>domain/change.mjs"]
    DOM --> RULE["validateSpecies / validateEnclosure<br/>shared/fauna.mjs"]
    UC --> PORT["Contrato repository.change/read<br/>Puerto de aplicación"]
    INF["catalogRepository(db)<br/>infrastructure/repository.mjs"] -. Implementa .-> PORT
    INF --> RPC[("PostgreSQL · RPC<br/>zoo_catalog_change / zoo_catalog_read")]
    COMP["catalogModule(...)<br/>index.mjs · composición"] -. Inyecta controlador, caso de uso y repositorio .-> UC
    COMP -. Crea adaptador .-> INF
    COMP -. Crea handler .-> CTRL
    classDef domain fill:#fff7ed,stroke:#f59e0b,color:#78350f
    classDef database fill:#dcfce7,stroke:#16a34a,color:#14532d
    class DOM,RULE domain
    class RPC database
```

**Nota de dependencias:** `PORT` designa el **contrato de objeto funcional** que `createCatalog` consume, no una clase/archivo `interface` independiente. El flujo de ejecución hacia la persistencia y las dependencias estáticas **no son la misma cosa**: la aplicación no importa directamente el SDK.

## Funciones y código fuente

| Función o contrato | Archivo | Responsabilidad |
|---|---|---|
| `saveCatalogChange(body)` | `src/features/catalog/catalog.store.ts`; entrada de transición `src/modules/catalog/application/index.ts`. | Invoca la API y actualiza caché. No es una fachada raíz de módulo. |
| `FaunaManager` | `src/modules/catalog/presentation/FaunaManager.tsx`. | Formulario y edición con estado local. |
| `catalogController(resolve)` | `server/modules/catalog/presentation/catalog.mjs`. | Método GET/POST, body JSON, token, respuesta HTTP. |
| `identity.catalogAdmin(...)` | `server/core/auth/identity.mjs`. | Token, dominio y membresía `photo_admins`. |
| `createCatalog({ repository, images, newId })` | `server/modules/catalog/application/catalog.mjs`. | Casos `read/change/upload`, coordinación por puertos. |
| `catalogChange(body)` | `server/modules/catalog/domain/change.mjs`. | Acción, versión, especie/recinto. |
| `validateSpecies` / `validateEnclosure` | `shared/fauna.mjs`. | Validación pura. |
| `catalogRepository(db)` | `server/modules/catalog/infrastructure/repository.mjs`. | Implementa `read/change/upload` sobre RPC/Storage. |
| `zoo_catalog_change` / `zoo_catalog_read` | `supabase/migrations/20261027200802_fauna_cms.sql`. | Persistencia, lectura, versión y autorización SQL. |

## Secuencia · Guardar una especie

```mermaid
sequenceDiagram
  actor A as Administrador
  participant UI as FaunaManager React
  participant API as catalogController
  participant ID as identity.catalogAdmin
  participant UC as createCatalog.change
  participant DOM as catalogChange
  participant R as catalogRepository
  participant DB as PostgreSQL RPC
  A->>UI: Editar y guardar especie
  UI->>API: POST /api/fauna (JSON + JWT + version)
  API->>ID: catalogAdmin(authorization)
  ID-->>API: id de actor autorizado
  API->>UC: change(body, actor)
  UC->>DOM: catalogChange(body)
  DOM-->>UC: action, record y version validados
  UC->>R: change(change, actor)
  R->>DB: zoo_catalog_change(p_expected=version)
  alt Escritura confirmada
    DB-->>R: Éxito
    R-->>UC: Éxito
    UC->>R: read(admin=true)
    R->>DB: zoo_catalog_read
    DB-->>R: Catálogo actualizado
    R-->>UC: Catálogo
    UC-->>API: Catálogo
    API-->>UI: HTTP 200 JSON
  else Versión obsoleta
    DB-->>R: Error 40001
    R-->>API: Error propagado
    API-->>UI: HTTP 409 VERSION_CONFLICT
  end
```

## ¿Qué es «validación de entrada»?

1. **Presentación:** comprobar método HTTP, Content-Type JSON, estructura legible del cuerpo y versión entera no negativa; verificar identidad y membresía.
2. **Dominio:** validar acción permitida, slug, entidad especie o recinto y sus campos mediante `catalogChange`, `validateSpecies` / `validateEnclosure`.
3. **Persistencia:** aplicar constraints, RLS y RPC transaccional, incluida la versión esperada para no sobreescribir cambios concurrentes.

Las comprobaciones de interfaz mejoran la experiencia, pero **no sustituyen autorización del servidor ni integridad SQL**.

## Delimitaciones

- El ejemplo es el **cambio de datos del catálogo**: la subida de medios utiliza otro handler (`/api/fauna-media`).
- El código usa funciones ESM y contratos de objeto; no se presentan clases, interfaces TypeScript inventadas ni microservicios.
- La presencia del diagrama no certifica disponibilidad o rendimiento del despliegue.
- Este nivel corresponde al **backend del módulo Catálogo**; la UI aparece como consumidor externo al componente ampliado.

## Contrato comprobable y frontera de pruebas

`createCatalog({ repository, images, newId })` consume `repository.read`,
`repository.change` y `repository.upload`. El puerto es una capacidad estructural:
el caso de uso no construye el SDK ni recibe `req`/`res`.

- `server/fauna-api.test.mjs`: identidad, validación y transmisión de versión/actor a la RPC con persistencia simulada.
- `tests/fauna-catalog.test.mjs`: datos y disponibilidad según recintos.
- `scripts/verify-fauna-db.mjs`: versiones, rollback y RLS en PostgreSQL embarcado; requiere una instalación externa de PGlite y no lo ejecuta CI.
- `supabase/tests/fauna_security.sql`: prueba SQL separada, no certificada por el build.

El comportamiento de conflicto está implementado; no se atribuye una ejecución
real contra producción al test HTTP simulado.

> **Para exponer:** «En C4 llegamos a funciones reales: el administrador guarda una especie, el controlador comprueba el acceso, el caso de uso valida los datos del dominio y el repositorio ejecuta una RPC en PostgreSQL, detectando conflictos de versión».
