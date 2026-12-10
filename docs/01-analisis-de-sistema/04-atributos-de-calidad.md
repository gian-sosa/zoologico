# 04 · Atributos de calidad

[Índice](../README.md) · [Escenarios y medición](08-escenarios-atributos-calidad.md)

Los atributos no son nuevas funcionalidades: miden **cómo** responde el sistema. Se priorizan **seguridad, rendimiento, disponibilidad, usabilidad, escalabilidad e integridad**. Los valores indicados a continuación son **metas propuestas, no resultados verificados**.

| ID | Atributo | Escenario principal | Herramienta / evidencia | Meta orientativa |
|---|---|---|---|---|
| AC01 | **Seguridad** | Un visitante/colaborador no puede modificar fauna, perfiles o tarifas, gestionar personal ni consultar bandejas privadas. | Pruebas negativas de API/casos de uso; SQL RLS en entorno controlado. ZAP es una herramienta propuesta, no ejecutada por CI. | 0 fallos críticos de autorización en escenarios definidos. |
| AC02 | **Rendimiento** | Fichas, mapa y tarifas cargan con latencia aceptable en móvil. | Lighthouse, PageSpeed Insights, Vercel Speed Insights. | LCP ≤ 2,5 s; INP ≤ 200 ms; CLS ≤ 0,1, como objetivos de experiencia. |
| AC03 | **Disponibilidad** | La consulta pública permanece accesible durante operación normal. | UptimeRobot o Better Stack, sondas HTTP, registros de Vercel. | Uptime mensual ≥ 99,5 % (propuesto, no SLA). |
| AC04 | **Usabilidad** | Una persona completa recorridos en móvil/teclado y comprende los errores. | Lighthouse, axe DevTools y prueba con usuarios. | Accesibilidad Lighthouse ≥ 90 y tareas definidas completadas. |
| AC05 | **Escalabilidad** | Aumenta el número de usuarios y las consultas no se degradan excesivamente. | **k6 o Apache JMeter**; Grafana/telemetría, latencias p95 y tasa de errores. | **500 usuarios concurrentes**, p95 < 2 s y errores técnicos < 1 % durante prueba acordada. |
| AC06 | **Integridad** | Reintentar reclamación no crea otra hoja; actualizar catálogo detecta conflictos. | Node Test Runner, pruebas API, PostgreSQL/RLS y simulación de reintentos. | 0 duplicados en casos de prueba, 409 ante versión/clave conflictiva. |

**Escalabilidad ≠ rendimiento:** rendimiento evalúa velocidad a una carga dada; escalabilidad evalúa qué sucede al aumentar esa carga y, cuando corresponde, la capacidad disponible. Las cifras de usuarios no han sido verificadas en producción.

## Correspondencia con las tres capas

| Capa | Medidas de calidad pertinentes |
|---|---|
| **1. Presentación** | Lighthouse, axe DevTools y pruebas de tarea/teclado para SPA React; medir LCP, INP y CLS. |
| **2. Lógica de negocio** | Pruebas Node de autorización, contratos, validaciones e integridad por módulo; k6/JMeter contra endpoints protegidos de ensayo. |
| **3. Datos** | RLS, RPC, cuotas, latencias de Supabase PostgreSQL, fallos de Storage y errores de persistencia. |

En Clean Architecture, los casos de uso y el dominio permanecen separados **dentro de la segunda capa lógica**. Los límites arquitectónicos no sustituyen la medición con herramientas.

## Respuesta técnica de la arquitectura

```mermaid
flowchart LR
    S["Seguridad e integridad"] --> AUT["Auth + membresía + RLS<br/>RPC y validación"]
    P["Rendimiento y disponibilidad"] --> CDN["SPA compilada + recursos diferidos<br/>servicios gestionados"]
    E["Escalabilidad"] --> L["Función serverless + Supabase<br/>medir límites y cuellos"]
    U["Usabilidad"] --> UX["Responsive + formularios<br/>pruebas con teclado"]
```

## Consideraciones de medición

1. Ejecutar pruebas de carga **solo en un entorno autorizado** con datos de prueba y cuotas conocidas.
2. Registrar escenario, número de usuarios virtuales, duración, percentiles, error esperado/no esperado y costes.
3. Para disponibilidad, monitorear al menos la página pública y un endpoint representativo, separando fallo de configuración de caída.
4. Evaluar seguridad del backend y RLS, no solo ocultamiento de botones.
5. Guardar fecha y evidencia: las metas del documento no deben declararse resultados antes de ejecutarlas.

La mantenibilidad es un **beneficio** de la modularidad y de Clean Architecture, pero no sustituye aquí al AC prioritario de **escalabilidad**.

## Estado de verificación y relación con SDD

Los RF de [la especificación](03-requisitos-funcionales.md) describen
comportamiento funcional; AC/EQ fijan atributos no funcionales. Un RF aprobado
con servicios simulados no acredita el p95, la disponibilidad ni la seguridad
completa de producción. `npm run check` ejecuta tipos/build, lint, Node tests y
navegador simulado y la suite SQL de RF20 incluida en `npm test`; no ejecuta
k6, Lighthouse ni ZAP.

La [prueba SQL de RF20](../../tests/rf20-sql.test.mjs) aplica las migraciones
pertinentes en PostgreSQL local (PGlite) con identidades de prueba. Verifica
AC01 y AC06 dentro de ese alcance; no verifica OAuth, PostgREST ni el entorno
de producción.

### Evidencia de escalabilidad (criterio 8)

La [bitácora del criterio 8](../validacion/ejecucion-rubrica.md#criterio-8-escalabilidad-del-frontend-y-backend) relaciona AC02/EQ-02 con los presupuestos, la optimización de medios y la prueba de directorio (C8-CA1–CA3), y AC05/EQ-05 con la concurrencia, la planificación k6 y CI (C8-CA4–CA6). Las mediciones locales no acreditan los umbrales en campo ni sustituyen la prueba de 500 usuarios concurrentes en staging.

### Evidencia de persistencia bajo crecimiento (criterio 9)

La [ejecución y matriz del criterio 9](../validacion/ejecucion-rubrica.md#criterio-9-escalabilidad-de-base-de-datos) relacionan AC01/EQ-01 con RLS y jerarquía administrativa, AC02/EQ-02 con planes y transferencia potencial, AC05/EQ-05 con volúmenes SQL y AC06/EQ-06 con idempotencia, cuotas y control transaccional. Las mediciones sintéticas no verifican el SLA productivo ni la campaña k6 del criterio 13.

### Evidencia k6 de AC05 (criterio 13)

Se conserva la meta de 500 VU y los umbrales de EQ-05. En el [laboratorio aislado](../validacion/carga-k6-c13.md#resultados-observados-escalera-ac05-exploración), 500 VU en 120 s de meseta aprobaron con p95 10,85 ms, errores técnicos 0 % y checks 100 %. Se aprobaron 1000 VU en un escalón exploratorio corto; 1500 se alcanzaron de forma parcial y el ejecutor detuvo la corrida por recursos. 2000 no se ejecutaron. La capacidad productiva no queda acreditada.
