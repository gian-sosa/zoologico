# Estilo arquitectónico · Monolito modular con arquitectura en tres capas

[Índice](../README.md) · [Vista global](arquitectura-inicial.md) · [Clean Architecture](enfoque-aquitectonico.md) · [Modelo C4](../04-modelo-c4/Nivel2-DiagramadeContenedores.md)

## Elección para el Zoológico La Totorilla

**Estilo escogido:** **monolito modular con arquitectura en capas**. Para comunicar el estilo en la exposición se utilizan **tres capas**:

1. **Presentación:** páginas/componentes React y controladores HTTP del backend, ubicados en runtimes diferentes.
2. **Lógica de negocio:** casos de uso, validaciones, entidades y reglas de catálogo, fotos, documentos, reclamos y tarifas.
3. **Datos:** repositorios/adaptadores que acceden a PostgreSQL (RLS/RPC) y Storage en Supabase.

**Unidad monolítica real:** el **backend Node.js** tiene `api/index.mjs` como punto de entrada, `bootstrap.mjs` como composición y `router.mjs` como despachador. La SPA es cliente separado. El sistema **completo** comparte un diseño modular por capas, pero no es un único proceso de ejecución.

## Diagrama de estilo · Tres capas y módulos

```mermaid
flowchart TB
    U["Visitantes · personal autorizado"] --> WEB["Navegador web o móvil<br/>SPA React + TypeScript"]
    subgraph SOL["Plataforma Web del Zoológico La Totorilla · solución modular"]
      direction TB
      subgraph CP["1. PRESENTACIÓN"]
        direction LR
        UI["Vistas y formularios React<br/>Fauna · mapa · comunidad · bandejas"]
        API["Controladores HTTP<br/>Node.js · /api/*"]
      end
      subgraph CN["2. LÓGICA DE NEGOCIO"]
        direction LR
        CAT["Catálogo y recintos"]
        PH["Fotografías"]
        DOC["Documentos"]
        CL["Reclamaciones"]
        TAR["Tarifas"]
      end
      subgraph CD["3. DATOS"]
        REPO["Repositorios y adaptadores<br/>Supabase SDK · RPC · Storage"]
      end
    end
    WEB --> UI
    UI -->|"HTTPS JSON"| API
    API --> CAT & PH & DOC & CL & TAR
    CAT & PH & DOC & CL & TAR --> REPO
    REPO --> PG[("PostgreSQL compartido<br/>Una base SQL: fauna, fotos, solicitudes, reclamos, tarifas")]
    REPO --> ST["Storage<br/>archivos multimedia y PDF"]
    UI -->|"Consultas permitidas por RLS"| DAPI["Supabase Data API"]
    DAPI --> PG
    UI --> AUTH["Supabase Auth · identidad"]
    CL -. "Correo si se configura" .-> MAIL["Resend · servicio externo"]
    classDef database fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#064e3b
    class PG database
```

**Notas de lectura:** el marco de «solución modular» es **lógico**, no un único proceso que contenga React. Los cinco módulos del **backend** forman una unidad de despliegue; el frontend también se agrupa por funcionalidad (`src/modules/`). PostgreSQL es la **única base relacional representada**; Auth y Storage no son bases PostgreSQL adicionales. No se incluye pasarela de pagos ni Express porque no forman parte de la implementación actual.

## ¿Por qué fue elegido?

1. **Adecuación al alcance:** el zoológico necesita capacidades interrelacionadas (especies y recintos, moderación de fotos, solicitudes PDF, reclamaciones y tarifas), no servicios autónomos con ciclos de vida independientes.
2. **Una entrega de backend coordinada:** la entrada única y la composición de módulos reducen el número de desplegables, contratos de red y configuraciones frente a microservicios.
3. **Separación por responsabilidades:** presentación, negocio y datos permiten ubicar cambios en el lugar correcto y explicar el diseño en términos comprensibles.
4. **Base compartida con integridad:** relaciones especie–recinto, roles, control de versiones, idempotencia y políticas RLS se apoyan en PostgreSQL sin sincronizar múltiples bases.
5. **Evolución gradual:** pueden añadirse fichas, nuevos recintos o reglas de moderación por módulos; los límites deben comprobarse mediante tests, no solamente carpetas.
6. **Coste y complejidad proporcionados:** aprovecha Vercel y Supabase existentes sin administrar varios servicios Node separados.

## Evidencias del repositorio

| Elemento | Evidencia |
|---|---|
| Unidad Node | `api/index.mjs` + `server/app/bootstrap.mjs` + `server/app/router.mjs`. |
| Módulos backend | `server/modules/catalog`, `photos`, `documents`, `claims` y `tariffs`. |
| Presentación modular | `src/modules/catalog`, `photos`, `documents`, `claims`, `tariffs` y `auth`. |
| Acceso a datos | Repositorios de `infrastructure/`, `zoo_catalog_change`, `tariff_overrides`. |
| Despliegue | `vercel.json` reescribe las rutas antiguas hacia `/api/index`. |
| Verificación | `tests/architecture.test.mjs`, `tests/frontend-module-boundaries.test.mjs`, `tests/api-contract.test.mjs`. |

## Qué NO significa este estilo

- No significa que todo se ejecute en el mismo proceso: **React se ejecuta en el navegador**, Node como backend y Supabase como servicio externo.
- No equivale a microservicios, ni a una BD independiente por módulo.
- El hosting serverless es una **táctica de despliegue**, no un estilo alternativo que impida el monolito modular.
- No asegura por sí solo 500 usuarios concurrentes, 99,5 % de disponibilidad ni correos entregados; esos son escenarios medibles, no resultados confirmados.

> **Para exponer:** «Elegimos el monolito modular por capas porque necesitamos varias funciones relacionadas en una sola solución, con un backend unificado y PostgreSQL compartido. Cada módulo mantiene su responsabilidad y el diseño en tres capas separa la interfaz, las reglas del negocio y la persistencia, evitando la complejidad innecesaria de microservicios».
