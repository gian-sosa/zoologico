# 08 · Escenarios medibles de atributos de calidad

[Índice](../README.md) · [Atributos](04-atributos-de-calidad.md)

Los números son **umbrales propuestos**. No se presentan como benchmarks ya obtenidos ni SLA aprobado.

| Escenario | Fuente / estímulo | Entorno y respuesta esperada | Medida y herramienta |
|---|---|---|---|
| EQ-01 · **Seguridad** (AC01) | Visitante intenta `POST /api/tariffs` o modificar fauna sin membresía. | API y RLS con identidades de prueba; denegación y ausencia de mutaciones. | 100 % de los casos negativos previstos rechazados; Node tests, OWASP ZAP y SQL RLS. |
| EQ-02 · **Rendimiento** (AC02) | Móvil abre ficha/recinto y navega entre vistas. | Red/dispositivo definidos, caché fría y caliente diferenciadas; carga fluida. | LCP ≤ 2,5 s, INP ≤ 200 ms y CLS ≤ 0,1; Lighthouse/PageSpeed/Speed Insights. |
| EQ-03 · **Disponibilidad** (AC03) | Se consulta la web y un endpoint durante el mes. | Monitor externo 24/7; registrar caídas e incidentes. | Uptime propuesto ≥ 99,5 %; UptimeRobot o Better Stack. |
| EQ-04 · **Usabilidad** (AC04) | Usuario móvil/teclado explora mapa, perfiles y formularios. | Anchos y ayudas técnicas acordados; navegación y mensajes claros. | Lighthouse Accesibilidad ≥ 90; axe DevTools y pruebas de tareas. |
| EQ-05 · **Escalabilidad** (AC05) | Aumento escalonado de visitantes y solicitudes. | Staging autorizado con datos sintéticos, monitoreo del backend y Supabase. | Hasta 500 usuarios concurrentes, p95 < 2 s, error técnico < 1 %; **k6/JMeter + Grafana**. |
| EQ-06 · **Integridad** (AC06) | Repetir reclamo o guardar catálogo sobre versión antigua. | BD controlada; recuperar registro o indicar conflicto sin duplicar. | 0 duplicados previstos y conflicto 409; pruebas API/SQL. |

## Asignación de evidencias por capa

- **Presentación:** tareas de mapa, fichas, perfiles y formularios en React; Lighthouse, axe y usuarios reales.
- **Lógica de negocio:** casos de uso, autorización, validación y rutas `/api/*`; pruebas Node, seguridad y carga k6/JMeter.
- **Datos:** PostgreSQL compartido, RLS, RPC y Storage; comprobar errores, latencias, integridad y límites del proveedor.

Clean Architecture subdivide internamente el negocio en **aplicación y dominio**; el mapa de responsabilidades no crea servidores adicionales. Los umbrales de 500 usuarios, p95 y disponibilidad son **metas**, no resultados.

## Secuencia de evaluación

```mermaid
flowchart LR
    R["Definir escenario<br/>y umbral"] --> P["Preparar entorno<br/>y datos sintéticos"]
    P --> E["Ejecutar herramienta<br/>y registrar evidencia"]
    E --> C{"¿Cumple la meta?"}
    C -->|Sí| V["Registrar condiciones<br/>y resultado medido"]
    C -->|No| A["Analizar cuello de botella<br/>o riesgo"]
    A --> R
```

## Cómo medir escalabilidad sin confundirla con rendimiento

1. Definir perfiles realistas: lectura de fauna, mapa y tarifas; cargas de escritura segregadas y autorizadas.
2. Aumentar progresivamente usuarios virtuales. **Usuarios concurrentes no equivalen directamente a solicitudes por segundo**.
3. Medir p50/p95/p99, errores técnicos, solicitudes/segundo y límites de Supabase/Vercel.
4. Repetir con el mismo entorno y registrar capacidad, coste, condiciones y efecto de aumentar recursos cuando sea posible.
5. Los rechazos **esperados** (401, 403, 409, 429 por pruebas negativas) no deben contabilizarse como fallas técnicas indistintas.

No se ejecutan estas pruebas contra producción sin permiso y datos de ensayo. `npm run test:architecture` y `npm run test:api` demuestran aspectos de código/contrato si pasan, **no** capacidad para 500 usuarios reales.

## Escenarios de fallos parciales

| Caso | Comportamiento respaldado por código | Riesgo pendiente |
|---|---|---|
| Falla guardar perfil después de subir su foto | La UI conserva foto subida e ID para reintentar; no elimina la foto anterior antes de guardar. | Conciliar objetos huérfanos con Storage API; no hay cron demostrado. |
| Documento queda incompleto | Registro `uploading` no se confunde con `received`. | Conciliación de documento/archivo. |
| Falla Resend | Hoja persistida con correo `pending`. | Reintentar envío cuando exista configuración; no acreditar entrega sin seguimiento. |
| Cambia versión de catálogo | RPC informa conflicto para evitar pisar otro cambio. | Explicar al administrador cómo actualizar antes de reenviar. |

Estos escenarios complementan la aceptación funcional de los RF. Sus umbrales
no se consideran alcanzados por pasar pruebas simuladas ni por un check de despliegue.

**EQ-05 y criterio 13:** la [campaña k6](../validacion/carga-k6-c13.md) mostró la viabilidad de 500 VU durante 120 s en loopback con datos sintéticos. Se mantienen los objetivos y las condiciones del escenario de staging; la medición local no verifica por sí sola Vercel ni Supabase alojados.
