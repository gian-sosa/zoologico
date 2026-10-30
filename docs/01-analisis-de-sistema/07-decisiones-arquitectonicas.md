# 07 · Decisiones arquitectónicas (ADR)

[Índice](../README.md) · [Drivers](06-driver-arquitectonicos.md) · [Estilo](../02-arquitectura-software/estilo-arquitectonico.md) · [Enfoque](../02-arquitectura-software/enfoque-aquitectonico.md)

Estos registros describen **decisiones observadas en el código**, no actas institucionales. Estado *adoptada* no implica despliegue, configuraciones ni métricas comprobadas en producción.

## Resumen

| ID | Decisión | Evidencia | Motivo y compromiso |
|---|---|---|---|
| ADR-001 | **Monolito modular con tres capas lógicas** para la solución y backend unificado. | `api/index.mjs`, `bootstrap.mjs`, `server/modules/`. | Solución frontend/backend organizada por responsabilidades; la única entrada Node agrupa los módulos de negocio. |
| ADR-002 | **Clean Architecture pragmática** como enfoque interno. | `domain/application/infrastructure/presentation`, inyección por `index.mjs`. | Separar reglas de SDK/HTTP y facilitar pruebas; no todas las lecturas de la SPA pasan por backend. |
| ADR-003 | SPA React + Node serverless + Supabase. | `src/`, `vercel.json`, `server/core/database/client.mjs`. | Evitar servidores autogestionados; asumir límites y dependencias de proveedor. |
| ADR-004 | Autorización por identidad, membresía y RLS. | `identity.mjs`, `photo_admins`, migraciones. | No confiar en ocultar botones; el acceso privilegiado exige controles propios. |
| ADR-005 | Backend con rutas estables y entrada única. | `router.mjs`, reescrituras y test de contratos. | Preservar `/api/*` mientras se modulariza la implementación. |
| ADR-006 | Persistencia compartida y adaptadores por módulo. | Repositorios Supabase, RPC del catálogo. | Centralizar datos sin BD por módulo; cuidar límites de esquema y permisos. |
| ADR-007 | Moderación/archivos con estados, validaciones e idempotencia. | `photos`, `documents`, `claims`. | Evitar publicaciones indebidas, duplicaciones y falsos éxitos; SQL/Storage no forman una transacción distribuida. |
| ADR-008 | Pruebas de arquitectura y contrato como parte del diseño. | `tests/architecture.test.mjs`, `tests/api-contract.test.mjs`. | Detectar regresiones al evolucionar módulos; requieren ejecutarse en CI/local. |
| ADR-009 | Organización modular del frontend coherente con el backend. | `src/modules/`, `tests/frontend-module-boundaries.test.mjs`. | Presentación y lógica de UI agrupadas por capacidad; conservar fachadas y stores heredados hasta refactorizaciones verificadas. |

## ADR-001 · ¿Por qué monolito modular con tres capas?

Las **tres capas** del estilo son: (1) **presentación**, que incluye React y controladores HTTP en runtimes diferentes; (2) **lógica de negocio**, que reúne aplicación + dominio; y (3) **datos**, que contiene repositorios, adaptadores y conexión a Supabase. Así puede explicarse **toda la solución**, sin afirmar que React se ejecuta dentro del mismo proceso Node.

El alcance del zoológico reúne capacidades de negocio bien definidas (fauna, fotos, documentos, reclamaciones y tarifas) que **comparten autenticación, autorización y PostgreSQL**, y que no requieren despliegue independiente demostrado. Por ello se eligió **un backend de entrada única** compuesto por módulos diferenciados.

**Ventajas para este caso:** despliegue coordinado, menos gestión de infraestructura que microservicios, alta cohesión por funcionalidad y cambios internos localizables. **Compromisos:** los módulos comparten artefacto y fallo potencial de ejecución; sus límites deben defenderse con pruebas, no solo carpetas. Vercel ejecuta el punto de entrada como función serverless: *serverless describe el alojamiento, no niega la unidad del monolito*.

## ADR-002 · ¿Por qué Clean Architecture?

El enfoque es **distinto del estilo de tres capas**: divide internamente el negocio en aplicación y dominio, e invierte dependencias hacia reglas y contratos. No existe una contradicción entre el esquema de tres bandas y las cuatro carpetas internas.

Se necesita proteger la lógica sensible ante cambios de framework, SDK y protocolo. Cada módulo separa funciones puras de **dominio**, casos de **aplicación**, adaptadores de **infraestructura** y controladores de **presentación**. El bootstrap inyecta repositorios y dependencias, así los casos de uso no deben crear clientes Supabase ni recibir objetos HTTP.

**Ventajas:** mayor testabilidad, reglas de autorización y negocio localizables, dependencias controladas y adaptación de servicios externos sin rehacer la lógica central. **Compromiso:** añade piezas y contratos; se aplica pragmáticamente sin crear clases ficticias ni exigir que cada lectura pública del frontend atraviese el backend.

## ADR-003 a ADR-006 · Despliegue y datos

```mermaid
flowchart LR
    SPA["SPA React"] -->|"HTTPS /api/*"| API["Entrada única api/index"]
    API --> COMP["Bootstrap + módulos por capas"]
    COMP --> REPO["Repositorios Supabase"]
    REPO --> PG[("PostgreSQL compartido")]
    REPO --> STORE["Storage"]
    COMP --> ID["Auth / membresía"]
    SPA -->|"Consultas públicas/autorizadas<br/>con RLS"| PG
```

Se mantienen las rutas HTTP anteriores mediante reescrituras; `POST /api/tariffs` se incorporó para escrituras administrativas. Lecturas públicas o autorizadas pueden seguir usando SDK Supabase con RLS.

## ADR-007 y ADR-008 · Seguridad, calidad y operación

- La subida de fotografías realiza reserva, procesamiento y confirmación; solo `published` es visible al público.
- Reclamaciones usan `submission_key`, hash y recuperación idempotente; el correo Resend se activa solo con configuración y no define la existencia de la hoja.
- Catálogo aplica validación de especie/recinto y `zoo_catalog_change` con versión esperada para detectar escrituras concurrentes.
- Existen pruebas Node y SQL, pero **no** se declara que todas hayan pasado ni que exista monitoreo continuo a partir de su mera presencia.

## ADR-009 · Frontend modular sin romper contratos

Las vistas se encuentran ahora en `src/modules/*/presentation`, mientras que las carpetas `application`, `domain` e `infrastructure` organizan funciones y contratos progresivamente. Se conservaron reexportaciones de `src/features`, `src/pages` y `src/components` para proteger importaciones antiguas. **No se afirma que cada store React cumpla inversión de dependencias estricta**; el backend tiene una aplicación más completa del enfoque Clean.

[Ver módulos de la aplicación completa](../02-arquitectura-software/modulos-fullstack.md).

## Alternativas descartadas por ahora

| Alternativa | Razón |
|---|---|
| Microservicios | No se ha acreditado necesidad de despliegues ni bases aisladas; aumentarían observabilidad y complejidad distribuida. |
| Sitio puramente estático | No cubre operaciones protegidas, moderación ni recepción confiable de documentos. |
| Event-driven con broker/Redis | No hay colas ni consumidores implementados; no deben dibujarse como infraestructura real. |

Si cambian el volumen, equipo o requisitos, estas decisiones pueden reevaluarse con mediciones.
