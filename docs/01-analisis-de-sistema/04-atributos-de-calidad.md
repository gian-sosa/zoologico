# 04 · Atributos de calidad

[Índice](../README.md) · [Escenarios y medición](08-escenarios-atributos-calidad.md)

Los atributos no son nuevas funcionalidades: miden **cómo** responde el sistema. Se priorizan **seguridad, rendimiento, disponibilidad, usabilidad, escalabilidad e integridad**. Los valores indicados a continuación son **metas propuestas, no resultados verificados**.

| ID | Atributo | Escenario principal | Herramienta / evidencia | Meta orientativa |
|---|---|---|---|---|
| AC01 | **Seguridad** | Un visitante no puede modificar fauna, aprobar fotos, cambiar tarifas ni consultar documentos privados. | OWASP ZAP, pruebas HTTP negativas, `supabase/tests/security.sql` y `fauna_security.sql`. | 0 fallos críticos de autorización en escenarios definidos. |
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
