# Arquitectura de software · Visión integral actual

[Índice](../README.md) · [Estilo](estilo-arquitectonico.md) · [Enfoque](enfoque-aquitectonico.md) · [Componentes](componentes-arquitectonicos.md)

El nombre histórico del archivo se conserva para no romper enlaces. Su contenido
describe la versión actual, no un diseño inicial ya sustituido.

## Runtimes y responsabilidades

- **Navegador:** SPA React/TypeScript, páginas generales en `src/pages/` y siete
  módulos en `src/modules/`: catálogo, documentos, reclamos, tarifas, Auth, equipo
  y personal. La carga de rutas y secciones pesadas es diferida.
- **Backend propio:** monolito modular Node ESM; `api/index.mjs` exporta el handler
  compuesto por `server/app/bootstrap.mjs`. El router registra siete rutas en
  cinco módulos: catálogo, documentos, reclamos, tarifas y personal.
- **Supabase:** un PostgreSQL compartido, Auth y Storage. Las lecturas directas,
  URLs privadas y gestión de Nosotros desde la SPA usan el cliente público y RLS.
- **Integraciones:** Google OAuth y, si está configurado, Resend. Vercel sirve
  el sitio de referencia; Cloudflare administra DNS y tiene un check Workers
  independiente. Un check verde no demuestra que la API Node se ejecute en Workers.

## Capas lógicas y frontera de ejecución

```mermaid
flowchart TB
    U["Visitantes y personal"] --> UI["Presentación navegador: React"]
    UI -->|HTTPS /api/*| HTTP["Presentación servidor: controladores"]
    subgraph NODE["Backend Node: monolito modular"]
        HTTP --> CAT["Catálogo y recintos"]
        HTTP --> DOC["Documentos"]
        HTTP --> CL["Reclamaciones"]
        HTTP --> TAR["Tarifas"]
        HTTP --> STAFF["Personal y accesos"]
        CAT --> ADP["Repositorios y adaptadores por módulo"]
        DOC --> ADP
        CL --> ADP
        TAR --> ADP
        STAFF --> ADP
    end
    ADP --> PG[("Supabase PostgreSQL: RLS y RPC")]
    ADP --> ST["Storage: medios y PDF"]
    UI --> TEAM["Nosotros: caso de uso y store de equipo"]
    TEAM -->|SDK público y RLS| PG
    TEAM -->|Foto pública y escritura autorizada| ST
    UI -->|Otras lecturas bajo RLS| PG
    UI --> AUTH["Supabase Auth y Google"]
    HTTP --> AUTH
    CL -. Correo condicionado .-> MAIL["Resend"]
```

**Presentación, negocio y datos son capas lógicas**, no tres servidores.
Clean Architecture subdivide negocio en aplicación y dominio y orienta sus
dependencias hacia el núcleo. React y Node no comparten proceso.

## Decisiones y evidencia

| Pregunta | Respuesta | Evidencia |
|---|---|---|
| Unidad del monolito | Backend Node, no toda la SPA dentro del mismo proceso. | `api/index.mjs`, `server/app/bootstrap.mjs`. |
| Independencia de reglas | Aplicación recibe repositorios, reloj o procesamiento como capacidades. | `server/modules/*/application/`, `tests/architecture.test.mjs`. |
| Módulo Nosotros | Caso de uso frontend + SDK/RLS; no otro módulo Node ficticio. | `src/modules/team/application/team.ts`, `infrastructure/team.store.ts`. |
| Accesos jerárquicos | Reglas, casos de uso, repositorio RPC y controlador de personal. | `server/modules/staff/`. |
| Infraestructura compartida | Identidad, cliente de BD, HTTP, errores y procesamiento Sharp. | `server/core/`. |
| API pública | Siete rutas bajo una entrada propia. | [Inventario de contratos](componentes-arquitectonicos.md#contratos-http). |
| Especificación verificable | HU, RF, aceptación y pruebas enlazadas. | [SDD](../01-analisis-de-sistema/03-requisitos-funcionales.md). |

## Límites

La organización frontend todavía contiene entradas de transición y stores
activos en `src/features/`; no es Clean Architecture estricta en todo el cliente.
No existen Blog/Comunidad de visitantes, API de fotos, pagos, reservas, Redis,
broker ni despliegues independientes por módulo.

Las capacidades de escalabilidad, entrega de correo y OAuth real necesitan
verificación operativa. Una arquitectura o un build aprobado no las certifica.
