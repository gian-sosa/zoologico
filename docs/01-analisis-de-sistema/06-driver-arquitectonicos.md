# 06 · Drivers arquitectónicos

[Índice](../README.md) · [RF y aceptación](03-requisitos-funcionales.md) · [ADR](07-decisiones-arquitectonicas.md)

Un driver es una necesidad, riesgo o restricción que condiciona el diseño,
no una tecnología elegida sin justificación.

| ID | Driver | Origen actual | Respuesta estructural |
|---|---|---|---|
| DA01 | Facilitar consulta pública en móvil. | HU01–HU04, HU15, HU19; AC02/AC04. | SPA, carga diferida, rutas de ficha y Nosotros. |
| DA02 | Proteger datos privados y jerarquía. | HU07, HU11, HU14, HU21–HU24; AC01. | Google, membresía, jerarquía servidor/SQL, RLS y mínimo privilegio. |
| DA03 | Procesar medios y PDF sin mezclar privacidad. | HU10, HU18, HU20; AC01/AC06. | Buckets por finalidad, validación de formatos, optimización cliente y Sharp donde corresponde. |
| DA04 | Mantener consistencia ante concurrencia/reintentos. | HU08, HU12, HU16–HU17, HU20, HU23; AC06. | RPC transaccionales, versión de catálogo, idempotencia de hoja y reuso de subida del equipo. |
| DA05 | Mantener varias capacidades con pocos desplegables. | Catálogo, documentos, reclamos, tarifas y personal. | Backend monolítico modular, cinco módulos y PostgreSQL compartido. |
| DA06 | Probar decisiones sin infraestructura real. | Evolución y riesgo de regresiones. | Casos de uso con dependencias inyectadas, reglas puras y pruebas arquitectónicas. |
| DA07 | Preparar crecimiento dentro de límites conocidos. | AC03/AC05. | Serverless, paginación e índices; k6 y mediciones aún pendientes. |
| DA08 | Comunicar fallos parciales sin falsos éxitos. | Fotos de equipo, PDF y correo. | Guardar antes de limpiar, recepción por etapas, correo pendiente y errores explícitos. |
| DA09 | Explicar y verificar el cambio desde la especificación. | Criterios de evaluación y mantenimiento. | HU → RF/CA → diseño → código → prueba; SDD en el documento de RF existente. |

```mermaid
flowchart TB
    D1["DA05: capacidades relacionadas"] --> STYLE["Monolito modular por capas"]
    D2["DA06: reglas comprobables"] --> CLEAN["Clean Architecture pragmática"]
    D3["DA02 y DA04: seguridad e integridad"] --> DATA["Membresía, RLS, RPC e idempotencia"]
    D4["DA09: cambio trazable"] --> SPEC["RF y aceptación"]
    SPEC --> TEST["Prueba y evidencia del mismo commit"]
    STYLE --> TEST
    CLEAN --> TEST
    DATA --> TEST
```

La respuesta a cada driver se verifica en archivos y pruebas enlazados, no por
la apariencia de los diagramas. Seguridad/integridad son prioritarias. Capacidad,
disponibilidad y experiencia con usuarios requieren mediciones independientes.
