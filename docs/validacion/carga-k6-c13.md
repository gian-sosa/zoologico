# Criterio 13: pruebas de carga con k6

## Alcance y método

El objetivo de AC05/EQ-05 es **500 VU sostenidos**, p95 < 2000 ms, error técnico < 1 % y checks > 99 %. Los escalones de 1000, 1500 y 2000 son exploratorios, no sustituyen una campaña controlada en el alojamiento. La línea de base de arquitectura es la revisión `9c30362` (incluye la corrección de caché posterior al PR #42). C8 midió oleadas HTTP con dobles; C9 midió crecimiento SQL y transacciones nativas; C11 confirmó caché en un modelo local y un HIT puntual. No son ejecuciones k6 comparables ni prueban cantidad de VU.

**Laboratorio:** k6 1.3.0 (Linux amd64) con SHA-256 del archivo oficial verificado. Vite compila la SPA; Node sirve el HTML de entrada y un JS generado real. Las rutas públicas de React son pruebas HTTP: no se mide ejecución en el navegador, LCP, INP ni un recorrido humano. El controlador y caso de uso de fauna y el repositorio real se ejecutan contra un adaptador RPC SQL local, con las migraciones versionadas y el fixture efímero de PGlite PostgreSQL 17.5. No es un pool o clúster PostgreSQL nativo: comparte un motor WASM y serializa transacciones. Ninguna consulta llega a Supabase, Vercel, Resend o Google OAuth alojados. No se subieron fotos ni documentos en la campaña de lectura.

**Guardas:** servidor efímero escuchando solo en `127.0.0.1`, secreto aleatorio del lanzador, comprobación previa de marca y asset del build, lista de GET exactos, sin redirecciones ni configuración de proxy. La versión normal del catálogo y la lectura `refresh=1` se separan. La caché local es de una clave e interpreta `s-maxage` del origen, con conteo HIT, MISS, BYPASS y coalescencia; no es el CDN. Se precalienta la conectividad antes de k6 sin introducir una entrada canónica. El ejecutor acota VU/duración, 700 000 peticiones como límite absoluto por corrida, 11 GB de cuerpo servido y umbral combinado de RSS de 3,2 GB. Son límites conservadores del ensayo, no cuotas de proveedores. Registra salida original, código de salida, métricas, recursos del proceso y prueba de recuperación al volver a leer el origen. Se detiene la subida si una corrida falla.

**Diseño:** modelo cerrado `ramping-vus`, pasos AC05 de C8 (50, 100, 250 y 500 VU con 120 s a 500 y descenso) y perfiles exploratorios independientes. Se planifican también spike/soak y la escalera extendida original. Perfil de lectura secuencial por iteración, con pausa de un segundo: 50 % documentos HTML de Inicio/Explorar/Entradas/Alpaca, 20 % JS estático, 20 % catálogo canónico, 10 % origen `refresh`. Es una mezcla razonada de visita pública, no tráfico observado ni navegación SPA completa. ID de ruta, nivel, fase, grupo y estado de caché conservan métricas separadas. El umbral aborta una meseta si supera los límites después de su calentamiento; un escalón posterior no valida uno fallido. Una campaña de escritura funcional es aparte y no equivale a carga masiva.

**Métricas:** p50/p90/p95/p99, media y máximo se calculan directamente de las muestras de cada serie; no se promedian percentiles. El gauge de VU incluye observaciones etiquetadas durante la meseta, no se infiere que se ejecutó lo que solo estaba configurado. Para filas por fase, la tasa de un subcontador k6 puede conservar el denominador de la corrida: usar la gráfica temporal y, en fases completas, el conteo de esa meseta dividido por su duración. Se preservan HTTP 429/503/504, fallos de transporte y verificaciones; los 4xx esperados de una prueba funcional negativa se informan aparte. Los ticks CPU y RSS se observan a intervalos desde Linux; Node/React/PGlite y k6 comparten máquina y loopback. El uso del proceso Node incluye Vite, no solo la base de datos; no se obtuvo telemetría por consulta ni locks de un PostgreSQL nativo en esta campaña de lectura.

## Reproducibilidad y límites de proveedor

```sh
node scripts/run-k6-c13.mjs smoke artifacts/c13/smoke
python3 scripts/report-k6-c13.py artifacts/c13 --out artifacts/c13/informe
```

Se puede seleccionar un perfil de laboratorio explícito por su nombre, nunca una URL. Los escalones altos no son parte de CI; el chequeo `validate` prueba solo el smoke de 1 VU, sin tráfico de carga remoto. El directorio de la corrida contiene `summary.json`, `timeseries.csv.gz`, `resources.jsonl`, `run.json` y consola. El informe exporta JSON/CSV/Markdown/HTML y gráficas. Los scripts antiguos en `tests/load/` se conservaron como antecedente; **no son el lanzador autorizado ni se ejecutaron en C13**. No se contrataron planes ni se cambiaron infraestructura o políticas.

Fuentes consultadas: [Grafana k6: umbrales](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [salida CSV](https://grafana.com/docs/k6/latest/results-output/real-time/csv/), [política de pruebas de carga de Vercel](https://vercel.com/kb/guide/what-s-vercel-s-policy-regarding-load-testing-deployments) y [recomendación de staging de Supabase](https://supabase.com/docs/guides/deployment/going-into-prod).

## Modo opcional de presentación

Desde la raíz del repositorio en **Linux o WSL**, con Node, k6 y una terminal interactiva con `script` (util-linux):

```sh
LAB_NATIVE_SUMMARY=1 node scripts/run-k6-c13.mjs explore-50 artifacts/c13/demo-50
python3 scripts/report-k6-c13.py artifacts/c13/demo-50
```

Para los otros escalones, usar `explore-500` o `explore-1000` con una carpeta nueva. El modo visual rechaza perfiles que exceden 1000 VU y carpetas ya existentes. Los perfiles históricos y sus resultados se conservan, no se vuelven a evaluar aquí. Sin la variable (o con un valor distinto de `1`), se conserva la salida clásica sin colores en `console.log`.

k6 dibuja directamente el progreso y el resumen compacto con **THRESHOLDS**, **TOTAL RESULTS**, **HTTP**, **EXECUTION** y **NETWORK**. No se hace una segunda corrida para obtener el resumen. Del mismo ensayo se guardan `run.json`, `summary.json`, `timeseries.csv.gz`, `resources.jsonl` y `console.log` (diagnóstico y resumen C13 original por fase). El exportador existente genera JSON, CSV, HTML y Markdown sin modificar las evidencias crudas. El resumen nativo agrega los valores de toda la corrida; para el dictamen de una meseta se usa el informe por fase. La sesión visual completa (progreso, colores, resumen nativo y diagnóstico) también se conserva automáticamente en `terminal-nativa.log`.

**PowerShell en Windows:**

```powershell
$env:LAB_NATIVE_SUMMARY = '1'
node scripts/run-k6-c13.mjs smoke artifacts/c13/demo-powershell-1vu
python scripts/report-k6-c13.py artifacts/c13/demo-powershell-1vu
```

En Windows se duplican las salidas de k6 hacia la terminal y los registros. k6 genera el resumen compacto; en una terminal compatible, el lanzador colorea encabezados y marcas en la copia visible, sin alterar el registro crudo. El muestreo del proceso usa la CPU y el working set de Windows; se conserva la guarda de memoria combinada. Sin `/proc/net/dev`, el volumen de red se reporta mediante las métricas de k6 y los bytes HTTP del laboratorio, no como tráfico del adaptador. Si no se puede medir memoria y CPU, no se continúa sin la protección: usa WSL/Linux. La prueba real local en PowerShell a 1 VU verificó las cinco secciones, el progreso y los reportes.

**Regresión local** (Linux/WSL con `script` y Python 3; no se incorporó al pipeline):

```sh
python3 scripts/verify-k6-c13-presentation.py artifacts/c13/verificacion-presentacion
```

La regresión compara el mismo perfil en ambos modos (por defecto smoke; añade `explore-50` como segundo argumento para usar 50 VU), verifica configuración y umbrales, monitoreo real, transcripción ANSI con progreso y resumen nativo, esquema y contenido de evidencias, recuperaciones HTTP 200 y rechazos previos a la carga. Es una comprobación de equivalencia del modo, no una medición de capacidad ni una sustitución de los resultados históricos. Referencia del formato visual: [Grafana k6: resumen de fin de prueba](https://grafana.com/docs/k6/latest/results-output/end-of-test/).

Verificación en Linux: los dos modos aprobaron con k6 v1.3.0 en smoke (14 solicitudes por modo) y k6 v2.4.0 en `explore-50` (847 solicitudes en clásico y 848 en nativo). El número de iteraciones puede variar ligeramente en un escenario de duración fija; la configuración, los umbrales y el formato de las evidencias se mantuvieron. La ejecución en WSL es la alternativa documentada para Windows; estas corridas se verificaron en Linux.

## Resultados observados: escalera, AC05, exploración

| Perfil | VU objetivo | Meseta programada | GET medidos en meseta | p95 (ms) | Errores técnicos / checks | Dictamen |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| Smoke final | 1 | 12 s | 12 | 13,54 | 0 % / 100 % | Aprobó |
| Línea base | 5 | 12 s | 60 | 8,86 | 0 % / 100 % | Aprobó |
| Previo 50 | 50 | 12 s | 599 | 7,98 | 0 % / 100 % | Aprobó |
| Previo 100 | 100 | 12 s | 1 199 | 8,06 | 0 % / 100 % | Aprobó |
| Previo 250 | 250 | 12 s | 2 979 | 8,88 | 0 % / 100 % | Aprobó |
| AC05 | **500** | **120 s** | **59 600** | **10,85** | **0 % / 100 %** | Meta de laboratorio aprobada |
| Exploratorio | 1000 | 12 s | 11 913 | 13,93 | 0 % / 100 % | Aprobó solo la meseta corta |
| Exploratorio | 1500 | 12 s | 9 528 | 52,54 | 0 % / 100 % parcial | Alcanzado, interrumpido por guarda (exit 105) |
| Exploratorio | 2000 | — | — | — | — | No ejecutado |

El gauge registró 500 durante la meseta (mínimo y máximo 500) y sus 59 600 GET equivalen a 496,67 solicitudes/s en 120 s. p50/p90/p95/p99 de esa fase: 5,63/8,54/10,85/17,30 ms. En la corrida completa hubo 110 566 solicitudes HTTP (incluido handshake), 110 565 checks válidos, 5 677 216 463 bytes recibidos por k6 y 16 595 953 enviados. El laboratorio observó 11 066 lecturas al origen/repositorio (incluida la verificación previa), 22 105 HIT y 8 MISS, sin egress bloqueado ni fallos internos. Son números de alcance local y de la mezcla HTTP, no esperas de usuarios reales.

A 1500 VU, los procesos llegaron a 3 262 496 768 bytes de RSS combinada muestreada, por encima del presupuesto de 3 200 000 000. La mayor componente fue k6 (2 276 843 520 bytes frente a 985 653 248 de Node). k6 recibió la parada antes del descenso; no fue una falla de un SLA del backend, tampoco se completó la meseta, y no se elevó el límite para llegar artificialmente a 2000. La lectura de recuperación dio 200 con 56 fichas. Máximo observado: **1500**. Máximo aprobado en escalón corto: **1000**. Máximo del objetivo académico sostenido con el protocolo AC05: **500**. No se ejecutó la escalera ampliada completa de C8.

### Comparaciones por escenario

- **Spike:** de 50 a 250 VU en 2 s, mantuvo 250 VU durante 15 s (3 732 solicitudes en la meseta, p95 8,30 ms, 0 % de errores), volvió a 50 y terminó con recuperación HTTP 200.
- **Caché experimental vs. origen:** dos corridas comparables de 50 VU, ambas con 599 solicitudes en la meseta. Con caché: 87 invocaciones de catálogo al origen/repositorio, 168 HIT y un MISS en la corrida de laboratorio, contando el preflight; con modelo apagado: 255 invocaciones, cero HIT. La reducción fue de 168 invocaciones (65,9 % del origen en este experimento), no de solicitudes del generador ni de latencia de Vercel. p95 de meseta: 7,98 ms vs. 9,18 ms. Preservar la diferencia entre mezclar lecturas, acelerar una misma ruta y mejorar LCP.
- **Escrituras funcionales separadas:** k6, 1 VU, 14 POST sintéticos; diez recepciones de Mesa de Partes con 201, un PDF en Storage local y un 429 esperado de cuota; dos respuestas 201 del mismo reclamo y un 409 por contenido distinto con la misma clave. Persistió una sola reclamación sin correo; cero accesos externos. No se considera el 429/409 un fallo técnico de carga de lectura ni se declara capacidad de escritura simultánea.
- **Soak:** la corrida dedicada de 50 VU y 900 s de meseta se documenta por separado con su salida, gauge, recuperación y uso de recursos en el informe final del PR. No se deduce estabilidad de 15 min a partir del spike, la meseta de 500 o las rampas cortas.
- **Cuello observado:** memoria del conjunto generador + servidor en el perfil interrumpido. No se modificó el código productivo ni se cambió el método para ocultarlo. Antes de volver a evaluar 1500/2000, usar un generador separado o con presupuesto acreditado, y repetir a partir de 1000 con las mismas verificaciones.

### Decisión

El objetivo de 500 VU queda acreditado dentro del laboratorio aislado. La capacidad sostenida del sitio en producción, los servicios y cuotas reales y la respuesta de múltiples regiones siguen sin medirse. Las conclusiones no sustituyen una prueba de staging autorizada.
