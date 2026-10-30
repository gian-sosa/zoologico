# Patrones y mecanismos de diseño · Plataforma Zoológico La Totorilla

[Índice](../../README.md) · [Diseño interno](diseño-interno-de-modulos.md) · [Principios SOLID](principios-de-diseño.md)

## Patrones comprobables en código

| Patrón / técnica | Ejemplo verificable | Beneficio en el proyecto |
|---|---|---|
| **Monolito modular / Modularization** | `api/index.mjs` + `server/modules/` y `src/modules/`. | Agrupa funciones del zoológico por área de negocio; un backend desplegable. |
| **Layered Architecture (3 capas lógicas)** | Presentación, aplicación/dominio e infraestructura. | Distingue interfaz, reglas y persistencia sin confundir procesos. |
| **Ports & Adapters** | `createCatalog({ repository, images, newId })`. | Los casos de uso consumen contratos sin instanciar Supabase. |
| **Repository** | `server/modules/catalog/infrastructure/repository.mjs`. | Encapsula `zoo_catalog_read/change` y Storage. |
| **Dependency Injection** | `catalogModule(...)`, `server/app/bootstrap.mjs`. | Conecta controladores, casos de uso y dependencias concretas. |
| **Controller/HTTP Adapter** | `server/modules/*/presentation/`. | Valida peticiones, verifica sesión y traduce resultados a HTTP. |
| **Module Facade / Compatibility Facade** | `src/modules/*/index.ts` y reexportaciones en `src/features/`. | Mantiene importaciones antiguas durante la refactorización. |
| **React Context / Observer** | `src/features/auth/auth.context.tsx`. | Propaga estado de sesión a la UI. |
| **State-oriented workflow** | Estados de foto `uploading/pending/published/rejected/deleting`. | Define transiciones y recuperación; no es necesariamente la clase GoF State. |
| **Idempotency Key** | `claims/application/claims.mjs` y `submission_key`. | Previene duplicación al reintentar una reclamación. |
| **Optimistic Concurrency Control** | RPC `zoo_catalog_change` con versión esperada. | Evita sobrescrituras silenciosas de fichas/recintos. |

## Ejemplo: inversión de dependencias

```mermaid
flowchart TB
    HTTP["catalogController · Presentación"] --> UC["createCatalog.change · Caso de uso"]
    UC --> DOM["catalogChange · Dominio"]
    UC --> PORT["Puerto: repository.change/read"]
    INF["catalogRepository(db) · Infraestructura"] -. "Implementa" .-> PORT
    INF --> DB[("PostgreSQL · RPC")]
    ROOT["catalogModule(...) · Composición"] -. "Inyecta contratos"| UC
    ROOT -. "Construye adaptador"| INF
```

El puerto es un **contrato estructural de objeto JavaScript**, no una clase inventada. En ejecución el caso de uso invoca la función del repositorio que recibió; en dependencias estáticas **no importa** el adaptador concreto.

## Ejemplo: idempotencia de reclamación

```mermaid
flowchart LR
    FORM["Reclamación con UUID"] --> HASH["Normalizar y obtener hash"]
    HASH --> SAVE{"¿Clave ya registrada?"}
    SAVE -->|"No"| NEW["Insertar hoja"]
    SAVE -->|"Sí, igual contenido"| SAME["Recuperar misma hoja"]
    SAVE -->|"Sí, distinto contenido"| CON["409 Conflicto"]
    NEW -. "Si está configurado" .-> MAIL["Intentar correo Resend"]
    SAME -. "Reintento controlado" .-> MAIL
```

La idempotencia de **persistencia** no implica garantía de entrega única del mensaje por el proveedor de correo.

## Patrones y tecnologías que NO deben afirmarse

No se usa Express como dependencia del backend actual: el router es una función ESM sobre la interfaz HTTP de la plataforma. No existen microservicios, broker de eventos, cola Redis ni pasarela de pagos implementada. El uso de React Router o hooks no demuestra por sí solo MVC/MVVM completo. Clean Architecture es un **enfoque de diseño**, no un servicio externo.
