# 06 · Drivers arquitectónicos

[Índice](../README.md) · [Decisiones](07-decisiones-arquitectonicas.md)

Un **driver arquitectónico** es una necesidad, riesgo o restricción que condiciona decisiones estructurales, no una simple tecnología.

| ID | Driver | Origen | Decisión que lo responde |
|---|---|---|---|
| DA01 | Facilitar consulta pública y navegación móvil. | HU01–HU04, HU15; AC02 y AC04. | SPA, React Router, carga diferida y URLs públicas por slug. |
| DA02 | Proteger datos personales y operaciones administrativas. | HU07, HU11, HU14; AC01. | Auth, membresía explícita, RLS y validación del token en controladores. |
| DA03 | Procesar archivos de usuarios de forma confiable. | HU05, HU10; AC01 y AC06. | Backend Node, Sharp, cuotas, Storage privado y estados de recepción/moderación. |
| DA04 | Asegurar consistencia de catálogo, moderación y reclamaciones. | HU09, HU12, HU16–HU17; AC06. | RPC transaccional, versión optimista, idempotencia y actualizaciones condicionales. |
| DA05 | Mantener un sistema con varias capacidades sin multiplicar despliegues. | Funciones de catálogo, fotos, documentos, reclamos y tarifas. | Monolito modular por capas con una entrada HTTP y cinco módulos de negocio. |
| DA06 | Facilitar pruebas de reglas y cambios localizados. | Evolución del producto, riesgo de regresiones. | Clean Architecture con dominio puro, casos de uso, repositorios inyectados y pruebas de dependencias. |
| DA07 | Soportar mayor demanda dentro de recursos razonables. | AC03 y AC05. | Vercel serverless, Supabase administrado; validar carga con k6/JMeter. |
| DA08 | Tolerar fallos parciales de servicios externos sin falsear resultados. | Fotos, PDF, correo. | Estados intermedios, reintentos/limpieza supervisados, errores HTTP y correo pendiente. |
| DA09 | Que la **aplicación completa** se explique con módulos funcionales y tres capas sin duplicar servicios. | Requerimiento de exposición y refactorización del frontend. | `src/modules/` y `server/modules/`; presentación, lógica de negocio y datos; Clean Architecture interno. |

## Relación entre drivers, estilo y enfoque

**Estilo:** tres capas lógicas (presentación, negocio, datos) con una **unidad Node monolítica modular**. **Enfoque:** Clean Architecture es la regla de dependencias de la implementación interna; **aplicación y dominio** componen el negocio. El frontend dispone de módulos de presentación con adaptadores heredados aún activos.

```mermaid
flowchart TB
    D1["DA05 · Una aplicación<br/>y módulos cohesionados"] --> STYLE["Estilo: monolito modular por capas"]
    D2["DA06 · Reglas comprobables<br/>y dependencias controladas"] --> CLEAN["Enfoque: Clean Architecture"]
    D3["DA02-DA04 · Seguridad e integridad"] --> BOTH["Auth + RLS + casos de uso<br/>+ repositorios + pruebas"]
    STYLE --> BOTH
    CLEAN --> BOTH
    D4["DA01 / DA07 · Web, móvil y escala"] --> DEP["React SPA + Vercel serverless<br/>+ Supabase"]
```

## Evidencia técnica

- `api/index.mjs` es la **única** función de entrada propia en `api/`.
- `server/app/bootstrap.mjs` compone cinco módulos **sin convertirlos en servicios de red independientes**.
- `src/modules/` organiza las vistas por funcionalidad; `tests/frontend-module-boundaries.test.mjs` revisa límites iniciales.
- `server/modules/*/domain` conserva reglas; `application` coordina; `infrastructure` integra Supabase; `presentation` atiende HTTP.
- `tests/architecture.test.mjs` rechaza dependencias invertidas y ciclos del grafo de ejecución.
- `tests/api-contract.test.mjs` comprueba métodos y cuerpos de error de las rutas compatibles.

## Priorización

**Seguridad e integridad** son críticas por datos privados y registros. **Experiencia pública** garantiza utilidad del sistema. **Modularidad, testabilidad y escalabilidad** permiten evolucionar sin desplegar microservicios prematuramente.

El volumen real de usuarios, los tiempos p95 y la disponibilidad **no** están demostrados por la estructura; deben medirse y revisarse según el entorno real.
