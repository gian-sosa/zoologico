# Documentación de análisis y arquitectura · Zoológico La Totorilla

[Volver al README principal](../README.md)

La fuente de verdad es el **código actual del repositorio**. Para la exposición, el estilo se expresa con **tres capas lógicas: presentación, lógica de negocio y datos**; el enfoque **Clean Architecture** organiza internamente dependencias y responsabilidades del backend. Esta colección corresponde al **backend monolítico modular por capas** implementado con una entrada Node y cinco módulos, con separación inspirada en **Clean Architecture**. El frontend es una SPA y Supabase sigue siendo una plataforma gestionada externa.

## Guía de lectura

| Sección | Pregunta | Documentos |
|---|---|---|
| **01. Análisis** | ¿Quién usa el sistema y qué exige? | [Actores](01-analisis-de-sistema/01-actores.md) · [Historias](01-analisis-de-sistema/02-historias-del-usuario.md) · [Requisitos](01-analisis-de-sistema/03-requisitos-funcionales.md) · [Calidad](01-analisis-de-sistema/04-atributos-de-calidad.md) · [Restricciones](01-analisis-de-sistema/05-restricciones.md) · [Drivers](01-analisis-de-sistema/06-driver-arquitectonicos.md) · [ADR](01-analisis-de-sistema/07-decisiones-arquitectonicas.md) · [Escenarios](01-analisis-de-sistema/08-escenarios-atributos-calidad.md) |
| **02. Arquitectura** | ¿Qué estilo y enfoque se implementaron? | [Vista global](02-arquitectura-software/arquitectura-inicial.md) · [Componentes](02-arquitectura-software/componentes-arquitectonicos.md) · [Estilo y por qué](02-arquitectura-software/estilo-arquitectonico.md) · [Enfoque y por qué](02-arquitectura-software/enfoque-aquitectonico.md) |
| **03. Diseño** | ¿Cómo se distribuyen reglas y responsabilidades? | [Diseño de módulos](03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md) · [Patrones](03-diseño-de-software/diseño-interno/patrones-de-diseño.md) · [Principios](03-diseño-de-software/diseño-interno/principios-de-diseño.md) |
| **04. C4** | ¿Cómo se explica el sistema por niveles? | [C1 · Contexto](04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md) · [C2 · Contenedores](04-modelo-c4/Nivel2-DiagramadeContenedores.md) · [C3 · Componentes](04-modelo-c4/Nivel3-Diagrama-de-Componentes.md) · [C4 · Código](04-modelo-c4/Nivel4-DiagramadeCodigo.md) |

**Actualización de frontend:** la aplicación web también distribuye sus vistas y reglas por módulos `src/modules/` con capas `presentation`, `application`, `domain` e `infrastructure`, preservando importaciones antiguas mediante fachadas. [Ver arquitectura de extremo a extremo](02-arquitectura-software/modulos-fullstack.md).

## Arquitectura resumida

```mermaid
flowchart TB
    A["Necesidades, actores, HU y RF"] --> B["Decisiones: monolito modular por capas"]
    B --> C["Enfoque Clean Architecture"]
    C --> D["Modelo C4"]
    D --> E["C1: contexto"]
    D --> F["C2: SPA + backend único + Supabase"]
    D --> G["C3: módulos internos de backend"]
    D --> H["C4: funciones y contratos reales"]
```

## Criterios de evidencia

- **Implementado en código:** existe la ruta, módulo o SQL. No equivale a un despliegue productivo verificado.
- **Configuración requerida:** depende de variables de entorno, OAuth, políticas instaladas o proveedor externo. Especialmente Resend.
- **Meta de calidad propuesta:** debe medirse con herramientas y condiciones acordadas; no se informa como resultado.
- **No implementado / cobertura pendiente:** pagos, reservas, una QR física comprobada para *cada* especie, Redis, colas o cron garantizados.
- **Base de datos:** una instancia PostgreSQL gestionada por Supabase, con tablas de varios módulos; los buckets de Storage no son otras bases PostgreSQL.

Los diagramas integrados utilizan **`mermaid`** para que GitHub los renderice sin generar archivos de imagen. Las imágenes PNG/SVG existentes en `docs/img/` se consideran material anterior y **no** son la fuente principal de esta revisión: pueden representar una arquitectura previa.

## Evidencia comprobable

| Código | Qué acredita |
|---|---|
| [`api/index.mjs`](../api/index.mjs), [`server/app/bootstrap.mjs`](../server/app/bootstrap.mjs), [`server/app/router.mjs`](../server/app/router.mjs) | Entrada única, composición de módulos y enrutamiento. |
| [`server/modules/`](../server/modules/) | Catálogo, fotos, documentos, reclamaciones y tarifas con cuatro capas. |
| [`server/core/`](../server/core/) y [`shared/`](../shared/) | Autenticación, utilidades HTTP y validadores puros. |
| [`src/app/router.tsx`](../src/app/router.tsx), [`src/features/`](../src/features/) | SPA, fichas, mapa, comunidad y administración. |
| [`supabase/migrations/`](../supabase/migrations/) | Tablas, relaciones, RPC, grants, RLS, Storage y cuotas. |
| [`tests/architecture.test.mjs`](../tests/architecture.test.mjs), [`tests/api-contract.test.mjs`](../tests/api-contract.test.mjs) | Límites de dependencias y compatibilidad HTTP comprobables localmente. |
| [`vercel.json`](../vercel.json) | Reescrituras de rutas antiguas a `/api/index`. |

## Para la exposición

- **6. Estilo arquitectónico:** **monolito modular con arquitectura en tres capas** para explicar la solución. El **backend Node** es la unidad monolítica; la SPA React es un cliente ejecutado en navegador. [Justificación detallada](02-arquitectura-software/estilo-arquitectonico.md).
- **7. Enfoque arquitectónico:** **Clean Architecture pragmática**, con dominio, aplicación, infraestructura y presentación; la lógica de negocio del estilo se divide internamente en aplicación + dominio. [Justificación detallada](02-arquitectura-software/enfoque-aquitectonico.md).
- **C4:** nivel 1 personas y sistemas; nivel 2 unidades desplegables y datos; nivel 3 módulos del backend; nivel 4 funciones reales de un caso de uso.

**Fecha de corte del análisis:** 30 de octubre de 2026. El documento no sustituye pruebas de producción ni revisión de credenciales y políticas del entorno.
