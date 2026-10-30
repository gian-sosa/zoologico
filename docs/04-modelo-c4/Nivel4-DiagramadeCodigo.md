# Modelo C4 · Nivel 4: Código del módulo Catálogo

[Índice](../README.md) · [C3 · Componentes](Nivel3-Diagrama-de-Componentes.md) · [Diseño de módulos](../03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md)

## Alcance

Este nivel amplía **el módulo Catálogo** de C3 para responder: **¿qué funciones y contratos concretos colaboran cuando un administrador guarda una especie?** Se usa código existente, no clases ficticias: `catalogController`, `createCatalog`, `catalogChange`, `validateSpecies` y `catalogRepository`.

## Diagrama de código y dependencias

```mermaid
flowchart LR
    UI["FaunaManager.tsx<br/>saveCatalogChange"] -->|"POST /api/fauna + JWT"| HTTP["catalogController(resolve)<br/>presentation/catalog.mjs"]
    HTTP --> AUTH["identity.catalogAdmin(...)"]
    HTTP --> USE["createCatalog(...).change(body, actor)<br/>application/catalog.mjs"]
    USE --> DOM["catalogChange(body)<br/>domain/change.mjs"]
    DOM --> VAL["validateSpecies / validateEnclosure<br/>shared/fauna.mjs"]
    USE --> PORT["Contrato repository.change/read"]
    IMPL["catalogRepository(db)<br/>infrastructure/repository.mjs"] -. "Implementa" .-> PORT
    IMPL --> RPC[("zoo_catalog_change<br/>zoo_catalog_read<br/>PostgreSQL RPC")]
    COMP["catalogModule(...)<br/>index.mjs"] -. "Inyecta" .-> HTTP
    COMP -. "Crea repositorio/caso de uso" .-> IMPL
    COMP -. "Crea caso de uso" .-> USE
```

**Interpretación:** las flechas punteadas señalan composición/implementación del contrato. `createCatalog` **no importa** `catalogRepository` directamente; se le entrega mediante inyección. Las flechas HTTP/SQL representan efectos de ejecución, no imports entre el navegador y el servidor.

## Contratos y firmas reales

| Función | Archivo | Responsabilidad |
|---|---|---|
| `saveCatalogChange(body)` | `src/features/catalog/catalog.store.ts` | Envía cambio y refresca caché pública. |
| `catalogController(resolve)` | `server/modules/catalog/presentation/catalog.mjs` | HTTP, JSON, autorización, códigos y errores. |
| `identity.catalogAdmin(authorization)` | `server/core/auth/identity.mjs` | Verifica token, dominio institucional y membresía. |
| `createCatalog({ repository, images, newId })` | `server/modules/catalog/application/catalog.mjs` | Ofrece `read`, `change` y `upload`. |
| `catalogChange(body)` | `server/modules/catalog/domain/change.mjs` | Verifica acción, versión y estructura del registro. |
| `validateSpecies(raw)` / `validateEnclosure(raw)` | `shared/fauna.mjs` | Reglas puras de fauna/recintos. |
| `catalogRepository(db)` | `server/modules/catalog/infrastructure/repository.mjs` | Implementa `read/change/upload` sobre RPC y Storage. |
| `zoo_catalog_change` | `supabase/migrations/20261027200802_fauna_cms.sql` | Persistencia SQL con validación, versión y auditoría. |

## Secuencia: guardar una especie

```mermaid
sequenceDiagram
    actor A as Administrador
    participant UI as FaunaManager / catalog.store
    participant HTTP as catalogController
    participant ID as identity.catalogAdmin
    participant UC as createCatalog.change
    participant DOM as catalogChange
    participant DB as catalogRepository / PostgreSQL
    A->>UI: Edita y guarda ficha
    UI->>HTTP: POST /api/fauna (JSON, JWT)
    HTTP->>ID: Verifica token y membresía
    ID-->>HTTP: actor autorizado
    HTTP->>UC: change(body, actor)
    UC->>DOM: catalogChange(body)
    DOM-->>UC: Cambio validado
    UC->>DB: repository.change(change, actor)
    DB->>DB: RPC zoo_catalog_change y versión esperada
    alt Guardado correcto
        DB-->>UC: Confirmación
        UC->>DB: repository.read(true)
        DB-->>UC: Catálogo
        UC-->>HTTP: Catálogo
        HTTP-->>UI: HTTP 200 JSON
    else Versión en conflicto
        DB-->>HTTP: Error SQL 40001
        HTTP-->>UI: HTTP 409 VERSION_CONFLICT
    end
```

## ¿Qué significa «validación de entrada» en C4?

En **presentación**, comprobar que el método está permitido, el cuerpo es JSON, la versión es un entero válido y el token pertenece a una persona autorizada. En **dominio**, `catalogChange` y `validateSpecies` comprueban acción, estructura, textos, slug y reglas propias de especie/recinto. En **PostgreSQL**, constraints y RPC garantizan integridad y concurrencia de la escritura. Las tres validaciones se complementan: la UI por sí sola no impone permisos.

## Qué prueba y qué NO prueba este diagrama

- **Sí representa código presente** en la revisión: compositores, controladores, casos de uso, validadores y repositorios.
- **No inventa** clases UML, bases de datos por módulo ni una función HTTP por microservicio.
- El camino de medios usa `/api/fauna-media` y `createCatalog().upload`; no debe confundirse con el POST de cambios de datos.
- El diagrama no acredita que las pruebas o el despliegue vigente hayan sido ejecutados; para comprobar contratos usar `npm run test:architecture`, `npm run test:api` y revisión SQL autorizada.

**Frase para la exposición:** «C4 muestra el flujo de funciones reales: React solicita un cambio, el controlador verifica permisos, el caso de uso aplica validaciones de dominio y el repositorio concreta la operación en PostgreSQL; una versión antigua produce conflicto en vez de sobrescribir otra edición».
