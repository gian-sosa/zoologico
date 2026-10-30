# Monolito modular por capas · Vista full-stack

[Índice](../README.md) · [Estilo](estilo-arquitectonico.md) · [Clean Architecture](enfoque-aquitectonico.md) · [C4](../04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md)

## Alcance

La solución del Zoológico La Totorilla tiene **módulos equivalentes en la SPA y en el backend**, organizados según **tres capas lógicas**. El **backend** es el monolito modular propiamente ejecutado como una unidad Node en Vercel; el **frontend React** se ejecuta en el navegador y no comparte ese proceso. Presentar «toda la aplicación modular» es correcto; afirmar «React y Node corren en un único proceso monolítico» no lo es.

## Diagrama por capas y capacidades

```mermaid
flowchart TB
  U["Visitantes / administradores"] --> SPA["SPA React + TypeScript<br/>Navegador"]
  subgraph MOD["Una solución modular por funcionalidades"]
    direction TB
    subgraph L1["1. CAPA DE PRESENTACIÓN"]
      UI["Vistas React · Formularios · Mapa · Panel"]
      HTTP["Controladores HTTP Node · /api/*"]
    end
    subgraph L2["2. CAPA DE LÓGICA DE NEGOCIO"]
      direction LR
      CA["Catálogo / recintos"]
      FO["Fotografías"]
      DO["Documentos"]
      RE["Reclamaciones"]
      TA["Tarifas"]
    end
    subgraph L3["3. CAPA DE DATOS"]
      RP["Repositorios de módulo · SDK / RPC / Storage"]
    end
  end
  SPA --> UI
  UI -->|"HTTP/JSON"| HTTP
  HTTP --> CA & FO & DO & RE & TA
  CA & FO & DO & RE & TA --> RP
  RP --> DB[("PostgreSQL compartido<br/>Supabase · RLS")]
  RP --> ST["Supabase Storage"]
  UI -->|"Lecturas RLS"| DATA["Supabase Data API"]
  DATA --> DB
  UI --> AUTH["Supabase Auth"]
  RE -. "Si está configurado" .-> EMAIL["Resend"]
```

**Convención:** las bandas L1–L3 representan responsabilidad, no tres servidores. Los cinco módulos de negocio pertenecen a **un solo backend**, pero la capa de presentación tiene implementaciones web y HTTP separadas.

## Tabla de correspondencias

| Funcionalidad | Frontend | Backend | Persistencia relevante |
|---|---|---|---|
| Catálogo, especies y recintos | `src/modules/catalog` | `server/modules/catalog` | `zoo_species`, `zoo_enclosures`, `zoo_species_enclosures`, `species-media`. |
| Fotografías | `src/modules/photos` | `server/modules/photos` | `visitor_photos`, `visitor-photos`. |
| Mesa de Partes | `src/modules/documents` | `server/modules/documents` | `discount_requests`, `request-documents`. |
| Reclamaciones | `src/modules/claims` | `server/modules/claims` | `consumer_claims`, correo opcional. |
| Tarifas | `src/modules/tariffs` | `server/modules/tariffs` | `tariff_overrides`. |
| Identidad y roles | `src/modules/auth` | `server/core/auth` (transversal) | Supabase Auth y `photo_admins`. |

Todas esas tablas pertenecen a **una base PostgreSQL**; los tres buckets de Storage son contenedores de objetos, no bases SQL.

## Estructura real

```text
src/
  app/router.tsx
  modules/
    catalog/  photos/  documents/
    claims/   tariffs/ auth/
      presentation/         # vistas y componentes
      application/          # hooks y API para UI
      domain/               # tipos y reglas puras trasladadas
      infrastructure/       # parte de adaptadores
  features/                 # stores activos y rutas de compatibilidad
  pages/ components/        # páginas transversales y reexportaciones
api/
  index.mjs                 # única entrada Node
server/
  app/bootstrap.mjs
  app/router.mjs
  modules/
    catalog/ photos/ documents/ claims/ tariffs/
      presentation/
      application/
      domain/
      infrastructure/
  core/auth/ core/database/ core/http/
supabase/migrations/        # SQL, RLS, RPC y Storage
```

## Equivalencia con Clean Architecture

| Tres capas (estilo) | Cuatro responsabilidades internas (enfoque) |
|---|---|
| Presentación | Presentación. |
| Lógica de negocio | Aplicación + Dominio. |
| Datos | Infraestructura y repositorios. |

En el backend la inversión de dependencias se verifica por pruebas de arquitectura; en frontend hay **organización en carpetas de cuatro capas**, pero parte de la lógica sigue en stores de transición. Evitar presentar la separación Clean como completa sin comprobar cada dependencia.

## Evidencia, límites y verificación

- Código modular: `src/modules/`, `server/modules/`, `api/index.mjs`, `vercel.json`.
- Pruebas: `npm run build`, `npm run lint`, `npm test`, además de `tests/architecture.test.mjs` y `tests/frontend-module-boundaries.test.mjs`.
- Backend protegido: JWT, membresía, RLS y RPC. Parte de la SPA accede directamente a la Data API con el SDK público.
- Vercel es la plataforma de despliegue; Resend es un **adaptador condicional**, no una notificación garantizada.
- No se implementa pasarela de pagos, Redis en producción ni bus de eventos; no incluirlos en diagramas actuales.
