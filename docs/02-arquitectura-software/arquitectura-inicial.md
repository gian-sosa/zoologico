# Arquitectura de software · Visión integral

[Índice](../README.md) · [Estilo](estilo-arquitectonico.md) · [Enfoque](enfoque-aquitectonico.md) · [C4](../04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md)

## Diagnóstico de la versión actual

La **Plataforma Web del Zoológico La Totorilla** organiza sus funcionalidades en módulos de extremo a extremo, con las tres capas lógicas del estilo **monolito modular con arquitectura en capas**: **presentación, lógica de negocio y datos**. Estas capas son una forma de explicar toda la solución; **no significan que React y Node.js se ejecuten en el mismo proceso**.

- **Navegador:** SPA React + TypeScript, organizada en `src/modules/`, con páginas, componentes y parte de la lógica de interfaz.
- **Backend propio:** una función Node ESM en `api/index.mjs`, que usa `server/app/bootstrap.mjs` y `server/app/router.mjs` para coordinar cinco módulos integrados en una sola unidad lógica.
- **Persistencia e identidad:** Supabase ofrece **una base PostgreSQL compartida** (tablas, RLS y RPC), Storage (objetos) y Auth (identidad); son recursos externos, no módulos Node independientes.
- **Integraciones:** Resend solo está disponible cuando está correctamente configurado. Vercel aloja la SPA y la entrada del backend; Analytics y Speed Insights son herramientas de medición.

**Enfoque de diseño:** Clean Architecture en el backend, con `presentation / application / domain / infrastructure`. El frontend adopta la misma nomenclatura organizativa, pero ciertos stores heredados aún combinan acceso a datos y gestión de estado.

## Estilo global · Tres capas

```mermaid
flowchart TB
  PERS["Visitantes y personal autorizado"] --> SPA["Cliente web<br/>React + TypeScript · SPA"]
  subgraph APP["Solución modular Zoológico La Totorilla"]
    direction TB
    subgraph PRE["1. PRESENTACIÓN"]
      P1["Páginas, rutas y componentes React<br/>src/modules/*/presentation"]
      P2["Controladores HTTP Node<br/>server/modules/*/presentation"]
    end
    subgraph NEG["2. LÓGICA DE NEGOCIO"]
      direction LR
      C["Catálogo y recintos"]
      F["Fotografías"]
      D["Documentos"]
      R["Reclamaciones"]
      T["Tarifas"]
    end
    subgraph DAT["3. DATOS"]
      REPO["Repositorios y adaptadores<br/>server/modules/*/infrastructure"]
    end
  end
  SPA --> P1
  P1 -->|"HTTPS /api/* · JSON"| P2
  P2 --> C & F & D & R & T
  C & F & D & R & T --> REPO
  REPO --> DB[("Supabase PostgreSQL<br/>Una base relacional · RLS/RPC")]
  REPO --> STORE["Supabase Storage<br/>Fotos · documentos · media"]
  P1 -->|"SDK público + RLS, en algunas lecturas"| DATAAPI["Supabase Data API"]
  DATAAPI --> DB
  P1 --> AUTH["Supabase Auth<br/>Sesiones"]
  REPO -. "Solo si habilitado" .-> MAIL["Resend<br/>Copia de reclamos"]
```

**Lectura precisa:** la presentación tiene componentes en **dos runtimes** (navegador y backend); los módulos de negocio del monolito son los cinco módulos Node. La «capa de datos» es acceso a persistencia, no una base independiente por módulo. PostgreSQL se dibuja como **cilindro**, Storage como almacenamiento de objetos y Auth como servicio de identidad.

## Dos formas complementarias de clasificar la arquitectura

| Pregunta | Respuesta | Evidencia |
|---|---|---|
| ¿Cómo se relacionan navegador y servidor? | Cliente-servidor. | SPA React, peticiones HTTPS a API y servicios externos. |
| ¿Qué estilo tiene el backend? | Monolito modular por capas. | Una entrada Node, bootstrap, router y cinco módulos internos. |
| ¿Cómo se organiza la aplicación completa? | Módulos funcionales con tres capas lógicas. | `src/modules/*` y `server/modules/*`. |
| ¿Qué enfoque siguen las dependencias internas? | Clean Architecture pragmática. | Dominio puro, casos de uso, repositorios inyectados, controladores. |
| ¿Cómo se despliega? | Vercel serverless + SPA estática; Supabase gestionado. | `vercel.json`, `api/index.mjs`. |

## Flujos verificables

| Operación | Ruta y destino |
|---|---|
| Fichas y recintos | SPA → `GET /api/fauna` → catálogo → RPC `zoo_catalog_read`. |
| Edición del catálogo | SPA → `POST /api/fauna` → autorización → dominio → `zoo_catalog_change`. |
| Fotografías | SPA → `/api/photos` (subida/moderación); publicación y lectura por RLS. |
| Mesa de Partes | SPA → `/api/documents`; PDF opcional a Storage, bandeja privada autorizada. |
| Reclamaciones | SPA → `/api/claims`; inserción idempotente; correo condicionado. |
| Tarifas | Lecturas públicas mediante Supabase Data API; escritura autorizada mediante `POST /api/tariffs`. |

## Estructura y pruebas

```text
src/modules/                 # módulos React: catalog, photos, documents, claims, tariffs, auth
  <modulo>/presentation/     # páginas y componentes
  <modulo>/application/      # acciones, hooks, contratos de UI
  <modulo>/domain/           # tipos y reglas que han sido trasladados
  <modulo>/infrastructure/   # adaptadores; parte de stores persisten en src/features
api/index.mjs                # única entrada HTTP propia
server/app/                  # composición y router
server/modules/              # catalog, photos, documents, claims, tariffs
  <modulo>/presentation/     # controladores HTTP
  <modulo>/application/      # casos de uso
  <modulo>/domain/           # validaciones/reglas puras
  <modulo>/infrastructure/   # repositorios y servicios
supabase/migrations/         # tablas, RLS, funciones RPC, Storage
```

Los archivos antiguos de `src/features/`, `src/pages/` y `src/components/` incluyen reexportaciones o adaptadores de compatibilidad y algunos stores activos. Los tests `tests/architecture.test.mjs`, `tests/frontend-module-boundaries.test.mjs` y `tests/api-contract.test.mjs` verifican límites y contratos básicos.

## Alcance y precisión

Esta es una documentación del **código**, no una garantía de producción, ni una medición de disponibilidad/escalabilidad. No existe pasarela de pagos implementada. Los módulos no se despliegan como microservicios; no existe una BD por módulo. [Vista de extremo a extremo](modulos-fullstack.md).
