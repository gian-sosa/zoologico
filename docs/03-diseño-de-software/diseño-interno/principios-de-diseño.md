# Principios de diseño · SOLID, capas y modularidad

[Índice](../../README.md) · [Diseño interno](diseño-interno-de-modulos.md) · [Patrones](patrones-de-diseño.md)

## Marco de diseño

La Totorilla utiliza **tres capas lógicas** para el estilo de la solución: presentación, lógica de negocio y datos. En el **backend** se aplica **Clean Architecture**, distinguiendo dominio, aplicación, infraestructura y presentación. Son vistas compatibles, no dos diagramas de desplegables diferentes.

## Principios SOLID con evidencias

| Principio | Evidencia del código | Observación |
|---|---|---|
| **S · Responsabilidad única** | `catalogController` maneja HTTP, `catalogChange` valida dominio y `catalogRepository` ejecuta RPC. | La separación del frontend todavía es parcial en stores heredados. |
| **O · Abierto/cerrado** | Fábricas de casos de uso reciben repositorios y procesadores externos. | Una nueva regla puede requerir modificar el caso de uso, no obliga a crear clases abstractas. |
| **L · Sustitución** | Se pueden usar dobles que respeten `read/change/upload` al probar casos de uso. | No hay jerarquía de clases de dominio a la que atribuir LSP automáticamente. |
| **I · Segregación de interfaces** | Puertos pequeños como `read/change`, `reserve/confirm` y `save/reset`. | Los contratos son estructuras JavaScript, no interfaces TypeScript runtime. |
| **D · Inversión de dependencias** | `createCatalog({ repository, images, newId })` y `bootstrap.mjs`. | El composition root sí conoce adaptadores para poder inyectarlos. |

## Reglas adicionales

- **Alta cohesión:** el código se agrupa por capacidades: catálogo, fotografías, documentos, reclamaciones y tarifas. Auth es una preocupación transversal.
- **Bajo acoplamiento:** los módulos del backend evitan importar internals de otros módulos; usan interfaces públicas.
- **Separación de responsabilidades:** HTTP, validación de negocio, persistencia y UI deben evolucionar con límites claros.
- **Defensa en profundidad:** validaciones de formulario, controladores, identidad/membresía, RLS y constraints SQL.
- **KISS/YAGNI:** un único backend modular, sin obligar microservicios, buses o bases independientes.
- **Compatibilidad:** las reexportaciones antiguas del frontend impiden romper imports mientras se ordena la estructura.

## Dependencias del enfoque, distintas del flujo de ejecución

```mermaid
flowchart TB
  PRE["Presentación · UI y controladores"] --> APP["Aplicación · casos de uso"]
  APP --> DOM["Dominio · reglas puras"]
  INF["Infraestructura · repositorios"] -. Cumple puertos de la aplicación .-> APP
  INF --> DOM
  ROOT["Bootstrap / módulo index"] -. Inyecta .->  APP
  ROOT -. Compone .->  INF
  INF --> PG[("PostgreSQL compartido")]
```

En un diagrama de ejecución la secuencia habitual es UI → API → caso de uso → repositorio → BD. En Clean Architecture, en cambio, las dependencias de **importación** apuntan hacia los casos de uso y el dominio. No son contradicciones: son dos perspectivas distintas.

## Pruebas de límites

| Comprobación | Evidencia |
|---|---|
| Dominio sin Supabase ni HTTP | `tests/architecture.test.mjs`. |
| Aplicación backend sin infraestructura concreta | `tests/architecture.test.mjs`. |
| Imports entre módulos y ciclos en backend | `tests/architecture.test.mjs`. |
| Organización del frontend y límites básicos | `tests/frontend-module-boundaries.test.mjs`. |
| Métodos/rutas HTTP y rewrites | `tests/api-contract.test.mjs`, `tests/local-api.test.mjs`. |
| Reglas de acceso SQL | `supabase/tests/security.sql`, `fauna_security.sql`, si se ejecutan en un entorno adecuado. |

Ejecutar `npm run build`, `npm run lint` y `npm test` tras cambios. El paso de pruebas no demuestra automáticamente que todos los escenarios de navegador, despliegue, rendimiento y accesibilidad estén cubiertos.

## Limitaciones reconocidas

No se ha convertido todo el frontend en puertos puros: algunos stores mantienen acceso SDK directo; están protegidos por RLS en operaciones permitidas. SQL y Storage no forman una transacción distribuida. Compartir un backend implica riesgo de fallo compartido. Los atributos de escalabilidad y disponibilidad deben medirse, no presumirse por el patrón elegido.
