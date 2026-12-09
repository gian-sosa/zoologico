# Verificación local y trazabilidad

La [especificación](spec-rubrica.md) se registró antes de desarrollar las pruebas. Los cambios de esta rama son pruebas, comandos y documentación. No se aplican migraciones ni se alteran rutas productivas.

| Requisito | Implementación | Evidencia que genera |
| --- | --- | --- |
| RV-04 | Especificación versionada en un commit previo y esta relación de aceptación | Historial Git y comandos de verificación |
| RV-06 | `npm run test:e2e:local` | Dos flujos en Chromium: ficha publicada visible y borrador no disponible. Es navegador → API real de catálogo → SDK Supabase → adaptador local → PostgreSQL embebido |
| RV-08 | `npm run test:budget` | Manifiesto Vite de producción: JavaScript inicial ≤ 110 KiB gzip e Inicio ≤ 125 KiB gzip; la ficha y el panel conservan entradas diferidas; el panel no entra en el grafo estático de Inicio |
| RV-09 | `node scripts/verify-db-scale-local.mjs > db-scale.json` | Planes PostgreSQL con 1.000 y 25.000 solicitudes sintéticas, uso no forzado del índice de bandeja y medianas para primera página, offset fijo, página profunda y conteo |

## Repetición

En la raíz del repositorio, con Node.js 24:

```sh
npm ci
npx playwright install chromium
npm run build
npm run lint
npm test
npm run test:browser
npm run test:e2e:local
npm run test:budget
node scripts/verify-db-scale-local.mjs > db-scale.json
npm run test:coverage -- --runInBand --coverageDirectory=./coverage-rubrica
```

`TEST_SCREENSHOT_DIR` guarda las capturas del E2E y `FRONTEND_BUDGET_JSON` permite guardar el resultado del presupuesto. El E2E admite `PLAYWRIGHT_EXECUTABLE_PATH` si se dispone de Chromium compatible. Los JSON, capturas y cobertura son resultados locales; no subirlos inadvertidamente a Git.

## Interpretación

El E2E adicional valida el flujo público del catálogo. El adaptador local conecta el SDK con las funciones SQL que utiliza el catálogo; no valida el servicio administrado de Supabase ni flujos con Auth, Storage, CDN o correo. El presupuesto mide tamaño de JavaScript, no rendimiento real del visitante ni concurrencia del backend. PostgreSQL embebido permite comparar planes y observar el costo de la paginación profunda y el conteo en condiciones controladas; sus tiempos no se extrapolan a producción. Las pruebas existentes con Node siguen activas; Jest agrega casos de dominio, pero sus porcentajes no representan toda la suite.

No se ejecuta k6 ni se modifica el informe final.

## Resultados del incremento RF20 (2026-12-08, hora de Perú)

La [especificación de RF20](spec-rubrica.md#incremento-sdd-rf20-y-autorización-del-personal)
se publicó en el commit
[`12dac08`](https://github.com/gian-sosa/zoologico/commit/12dac081d875df08c5e35b681e310a47a519e483),
antes de adaptar la prueba. Al ejecutar el SQL anterior contra las migraciones
de la jerarquía vigente, se rechazó el alta del fixture administrativo por
falta de una identidad Google institucional verificada. La ejecución se detenía
antes de comprobar la lectura de reclamos. Fue un problema de la preparación
de la prueba, no un fallo confirmado del producto.

| Comando | Resultado local |
|---|---|
| `node --test tests/rf20-sql.test.mjs` | 1 suite SQL aprobada: RF20-CA1–CA4, controles previos y verificación de rollback. PostgreSQL 17.5 con PGlite en memoria. |
| `npm test` | 133/133 aprobadas; incluye RF20. |
| `npm run test:api` | 18/18 aprobadas; subconjunto de la suite general. |
| `npm run test:architecture` | 11/11 aprobadas; subconjunto de la suite general, incluida la trazabilidad. |
| `npm run build` | Compilación exitosa. |
| `npm run lint` | Sin errores; 5 advertencias en código no modificado. |

No hubo cambios en la aplicación, dependencias, esquema productivo ni flujo
de publicación. GitHub Actions ejecuta el nuevo caso dentro de su paso
`npm test`; consultar los checks del PR para ver el estado efectivo de esa
revisión. El ensayo no mide paginación, OAuth, PostgREST ni producción.

## Criterio 5: pruebas unitarias e integración

**Base:** `5384946`. [Especificación y aceptación C5-CA1 a C5-CA6](spec-rubrica.md#incremento-sdd-criterio-5-pruebas-unitarias-e-integración).
No se confirmó un defecto de aplicación; este incremento no modifica el código productivo.

### Clasificación y resultados de la ejecución local

| Familia | Qué se verifica | Base | Resultado del incremento |
|---|---|---:|---:|
| Node Test Runner (total) | Unidades de dominio y aplicación con dobles; integración HTTP y SQL; reglas de arquitectura, trazabilidad y regresión | 133/133 | 146/146 |
| Jest (unidades) | Dominio de backend y reglas compartidas con dependencias aisladas | 15/15 (2 suites) | 27/27 (3 suites) |
| API (subset de Node) | Métodos, JSON, validación y permisos; servidor HTTP y adaptadores reales con servicios externos doblados | 18/18 | 26/26 |
| SQL (subset de Node) | RF20 y catálogo: migraciones en PostgreSQL 17.5 con PGlite, datos sintéticos | 1/1 (RF20) | 2/2 |
| Arquitectura (subset de Node) | Límites del monolito modular y enlaces de trazabilidad | 11/11 | 11/11 |
| Navegador (fuera de la cobertura V8 aquí) | Interfaz con servicios simulados y flujo público de catálogo sobre API/SDK y PostgreSQL locales | Workflow anterior: navegador simulado | Ver ambos pasos y capturas en GitHub Actions del PR |
| Build y lint | TypeScript/Vite y revisión estática | No contados como pruebas | Ambos exit 0; 5 advertencias de lint preexistentes |

Los subconjuntos no se suman al total Node. Los tests nuevos cubren publicación y
mantenimiento, coordenadas y medios; límites y manejo de errores en documentos,
reclamaciones y tarifas; caducidad, roles y sesión; y reemplazo de fotos en Nosotros.
La nueva integración pasa por `api/index.mjs` y las siete rutas especificadas,
sin conectarse a Supabase, correo u OAuth externos. Las dos pruebas SQL son
separadas del contrato HTTP; no prueban PostgREST administrado.

### Cobertura medida por instrumento, no global

| Instrumento | Revisión | Sentencias | Funciones | Líneas | Ramas |
|---|---|---:|---:|---:|---:|
| Node/c8 | Base | 25,95 % | 56,84 % | 25,95 % | 80,30 % |
| Node/c8 | Incremento | 26,42 % | 60,08 % | 26,42 % | 82,79 % |
| Jest/V8 | Base | 13,75 % | 25,45 % | 13,75 % | 45,45 % |
| Jest/V8 | Incremento | 31,66 % | 47,76 % | 31,66 % | 65,50 % |

Node/c8 incluye todo el código JS/TS de `api/`, `server/`, `shared/` y
`src/`, incluso archivos no cargados (`all: true`). Excluye solo pruebas
y declaraciones de tipos. Algunos helpers de frontend cargan TypeScript
transpilado desde URLs `data:`, que no suma ejecución atribuible al archivo
original, y el navegador no aporta cobertura a este informe. Por ello la
métrica amplia de líneas es conservadora. V8 solo informa ramas que
descubre al cargar código: un porcentaje de ramas alto no implica que la
mayoría de las ramas del producto se hayan ejecutado.

Jest usa el alcance original `server/{app,modules,core}/` y `shared/` y
mide únicamente sus propias suites, no los 146 casos Node. Se incluyen
los archivos no ejecutados dentro de esos patrones. Los denominadores V8
de ramas y funciones pueden crecer cuando se cargan módulos adicionales.
Por estas diferencias no se combinan ni se promedian los dos informes.

**Metas y pisos.** Las metas de 80 % de sentencias/funciones/líneas y 75 % de
ramas no se declaran cumplidas en conjunto. Los pisos de CI en ese mismo orden
son Node **26/59/26/81** y Jest **30/45/30/63**, por debajo de lo medido en esta
revisión y por encima de la base publicada para cada instrumento. Protegen
la mejora sin excluir pantallas, adaptadores ni otros módulos con cobertura
baja. El siguiente paso para acercarse a las metas es atribuir la cobertura
de React mediante instrumentación del navegador y cubrir ramas de adaptadores
que aún solo se prueban indirectamente.

### Reproducción y fuentes para la monografía

- `npm ci` y `npm run test:coverage` (Node.js 24). Para repetir la base Node,
  ejecutar el mismo c8 con la lista de archivos de prueba de `5384946` y con
  `--check-coverage=false`; las pruebas añadidas no pertenecen a esa medición.
  Para la base Jest, ejecutar el comando de cobertura de `5384946`, sin los
  pisos posteriores; los patrones de producción no cambian.
- `npm run test:api`, `npm run test:sql`, `npm run test:architecture`,
  `npm run build` y `npm run lint`. Con Chromium instalado, ejecutar
  `npm run test:browser` y `npm run test:e2e:local`.
- HTML: `coverage/node/index.html` y `coverage/jest/index.html`.
  JSON: `coverage-final.json` y `coverage-summary.json` en cada carpeta.
  LCOV: `lcov.info` en cada carpeta. Los reportes históricos guardados
  directamente en `coverage/` no corresponden a este incremento.
- En el PR: historial con especificación primero, job `validate`, resumen
  de métricas y artefactos `cobertura-criterio-5` y `ci-screenshots`. La
  evidencia no debe presentarse como prueba contra sistemas de producción.

## Criterio 6: pruebas End to End (E2E)

### Línea base y diseño

- Revisión de partida: `ac83e2d` (criterio 5 integrado). Node: **146/146**; Jest: **27/27**. Los subconjuntos de Node no se suman al total.
- El script `verify-improvements-browser.mjs` recorre grupos de interfaz con APIs y SDK simulados: tarifas, equipo público, personal, visualización y errores recuperables. La prueba anterior `verify-catalog-e2e-local.mjs` acredita **dos lecturas**: publicada visible y borrador no disponible. No hacía mutaciones ni probaba Auth o Storage. Los scripts específicos de fauna, equipo y movimiento son comprobaciones complementarias de interfaz: no se convierten en resultados de persistencia por estar automatizados. El workflow de producción es un smoke público, de lectura, separado.
- Se fijó Playwright Test a la misma versión que Playwright. Cada caso inicia Vite/React, SDK real y una base PGlite en memoria con las migraciones del repositorio. Las rutas `/api/*` pasan por el backend Node real; las lecturas de tarifas, equipo y bandejas usan el SDK real desde el navegador. Un adaptador HTTP acotado traduce esas peticiones a SQL; la base ejecuta las políticas, restricciones y funciones migradas. La identidad y los objetos se sustituyen localmente: no se ejecutan servicios Auth, PostgREST o Storage de Supabase. No hay envío de correo, OAuth de Google ni conexión con producción.
- Se evaluó la [pila local de Supabase](https://supabase.com/docs/guides/local-development/cli/getting-started) para verificar los servicios sustituidos. Se conservó PGlite en la puerta obligatoria: no hay runtime de contenedores en el entorno de trabajo, no existe una configuración de Supabase local versionada y el objetivo de esta suite es observar aplicación y persistencia, no reemplazar la comprobación del proveedor. Queda una segunda pasada opcional con un proyecto local desechable no vinculado, identidades nuevas y almacenamiento local para verificar Auth, rangos PostgREST, cargas y enlaces firmados; no usar respaldos de producción. Para OAuth real, usar un cliente de Google dedicado a pruebas y cuenta de QA; para correo, usar un buzón capturador de QA, nunca destinatarios reales.
- Los contextos bloquean conexiones de navegador fuera del origen de la aplicación, service workers y WebSocket. El backend usa solo el listener de loopback y bloquea salidas no locales. El entorno carga configuración sintética, no `.env`; se libera la base, las sesiones y los objetos al terminar cada caso. Avance por elementos, eventos HTTP y estado real, sin pausas fijas ni reintentos automáticos.

### Inventario de escenarios

Cada ejecución usa su propia base y los perfiles Chromium escritorio y móvil emulado. **BD** = migraciones/RLS y persistencia real PostgreSQL local; **A** = sesión/identidad sintética; **O** = transporte y bytes de objetos locales; **R** = pérdida de respuesta de red provocada tras la persistencia real. En todos ellos se usa un adaptador HTTP de Supabase, no el servicio desplegado.

| Caso | Precondición y pasos | Resultado esperado | Entorno |
| --- | --- | --- | --- |
| E2E-01 | Visitante; Inicio → Explorar → búsqueda y zoom; abrir una ficha publicada y la URL de un borrador. | La ficha publicada se muestra y el borrador no se lista ni se abre. | BD |
| E2E-02 | Tarifa y perfil iniciales; visitar Entradas y Nosotros. | La interfaz muestra el precio y el perfil guardados localmente. | BD |
| E2E-03 | Visitante de prueba; enviar solicitud válida sin adjunto. | HTTP 201, código y fila recibida, sin ruta de archivo. | BD+A |
| E2E-04 | Visitante de prueba y PDF generado; enviar solicitud con el archivo. | HTTP 201, código, fila recibida y mismos bytes PDF en el objeto local. | BD+A+O |
| E2E-05 | Libro habilitado con proveedor sintético; ingresar DNI inválido, corregir, perder la primera respuesta y reenviar. | Mensaje de validación, valores conservados, misma constancia y una sola fila. | BD+R |
| E2E-06 | Navegador sin sesión; abrir la URL del panel. | Se envía al acceso, no muestra el panel. | BD |
| E2E-07 | Colaborador sintético; abrir el panel. | Accede al espacio del personal sin opciones de administrador. | BD+A |
| E2E-08 | Administrador sintético; alta/edición de recinto, alta de ficha como borrador y publicación de una ficha existente; recargar. | Persiste la relación, la edición y la publicación aparece en la ficha pública. | BD+A |
| E2E-09 | Administrador sintético, tarifa adulta 8; guardar 9,25 y abrir Entradas como visitante. | SQL y precio público reflejan el nuevo importe. | BD+A |
| E2E-10 | General y colaborador sintéticos; invitar, cancelar, revocar membresía, recargar y cerrar sesión. | Cambios y auditoría SQL, colaborador revocado sin acceso y cierre efectivo de la sesión local. | BD+A |
| E2E-11 | Administrador sintético y PNG generado; crear, sustituir foto, recargar, eliminar. | El perfil y WebP se muestran; al sustituir o borrar se retira el objeto anterior. | BD+A+O |
| E2E-12 | Visitante y administrador sintéticos; enviar documento desde Mesa, consultar Solicitudes. | La fila recibida es la misma que aparece en la bandeja autorizada. | BD+A |
| E2E-13 | Libro preparado; registrar hoja y entrar a Reclamaciones como administrador. | La constancia, el código y el contenido coinciden con la hoja local en la bandeja. | BD+A |

### Ejecución y evidencias

```sh
npm ci
npx playwright install chromium
npm run test:e2e
```

Los formatos están en `artifacts/e2e/html/index.html`, `artifacts/e2e/results.json` y `artifacts/e2e/junit.xml`. Las capturas de casos aprobados y capturas/trazas de los fallidos, cuando el navegador sigue disponible, quedan en `artifacts/e2e/test-results/`. Para abrir el HTML después de descargar el artefacto: `npx playwright show-report artifacts/e2e/html` o señalar la ruta `html` extraída. Para diagnóstico puntual: `npx playwright show-trace <trace.zip>`. Chromium es obligatorio; Firefox y WebKit se seleccionan con `E2E_BROWSER_MATRIX=1` tras instalarlos. Mientras no se ejecuten, no se reportan como aprobados ni como parte del total obligatorio. Móvil emulado no acredita teléfonos físicos.

**Resultados verificables.** La [ejecución de referencia en main](https://github.com/gian-sosa/zoologico/actions/runs/48215541555) terminó satisfactoriamente antes de este incremento. La comprobación local anterior del catálogo también pasó con dos lecturas. En el entorno de trabajo, build y lint pasaron (cinco advertencias preexistentes), Node 146/146, Jest 27/27, API 26/26, arquitectura 11/11 y SQL 2/2. Los reportes de cobertura del criterio 5 siguen separados y con sus umbrales intactos.

El resultado observado y estado de cada caso E2E se conservan en `results.json` y el reporte HTML del job `validate` en las [comprobaciones del PR #36](https://github.com/gian-sosa/zoologico/pull/36/checks). Usar `expected`, `unexpected`, `flaky` y `skipped` del JSON (ejecuciones por perfil), no contar las filas de aceptación como ejecuciones. Las capturas recomendadas para la monografía son: consola de CI con el SHA, HTML de ambos perfiles, croquis en móvil, recibo de Mesa de Partes con PDF, constancia idempotente y una evidencia posterior a un cambio del panel. Todas las identidades y envíos en esas capturas son de prueba. No confundir esta evidencia con una validación en producción.

## Criterio 7: interfaz y experiencia de usuario

**Revisión base:** `13f717b` (criterio 6 integrado). **Alcance:** mejorar problemas reproducibles sin reemplazar identidad, estructura, contenidos ni funciones. [Especificación C7-CA1–CA5](spec-rubrica.md#incremento-sdd-criterio-7-interfaz-y-experiencia-de-usuario), [protocolo de usabilidad](usabilidad-c7.md) e [instrucciones de Lighthouse](lighthouse-c7.md).

**Diagnóstico y correcciones.** La interfaz ya mantenía paleta, botones, tarjetas reutilizadas, navegación adaptable y mensajes textuales. La ruta pública del croquis usa scroll **interno** de forma deliberada; no se elimina para hacer pasar un informe. La base no tenía enlace de salto a contenido. Ahora es el primer Tab y Enter mueve el foco al contenido: la navegación habitual permanece intacta. Axe identificó tres marcadores con problemas de área táctil a 390 px (recintos 5, 6, 7); el mapa móvil aumenta la separación sin cambiar las coordenadas y conserva zoom, selección y desplazamiento. En Inicio, Lighthouse identificó retraso de renderizado del título en móvil; se elimina solo la animación que ocultaba ese título al inicio, no el contenido ni el resto de la identidad visual.

**Tabla para la monografía.** Matriz de resultados técnicos y de tareas humanas. El informe es del alcance observado, no una certificación WCAG ni una medición de experiencia de campo.

| Aspecto | Línea base / problema | Evidencia posterior y alcance |
| --- | --- | --- |
| Adaptación y controles | Comparar anchos 320, 390, 430, 768, 1024, 1280, 1440 y 1920. | Inicio, Explorar, Alpaca, Mesa de Partes, Libro, acceso, panel y Fauna del panel: 64 combinaciones. |
| Accesibilidad automatizada | `target-size` en tres marcadores móviles; no atribuir a todo el sitio. | Escaneos axe de los ocho estados a 390 y 1440 px, sin excluir nodos; resultado y elementos pendientes de revisión en JSON. |
| Teclado y percepción | No existía salto de bloques; Toque, zoom y movimiento requieren comprobación adicional. | Casos de foco visible, salto, menú/Escape, errores textuales, zoom táctil y movimiento reducido. |
| Lighthouse | Medianas por página y perfil, tres mediciones por celda. | Revisar los reportes comparativos; no sumar puntuaciones ni tratar TBT como INP. |
| Usuarios y SUS | Sin participantes observados. | Guion para 6 visitantes y 4 personas de personal, plantillas anónimas y cálculo. No se ha medido éxito sin ayuda, bloqueos ni SUS. |

**Reproducción.** `npm ci`, `npx playwright install --with-deps chromium`, `npm run test:ux`, `npm run audit:ux`. Axe es la regresión con aserciones; Lighthouse no bloquea por una puntuación menor a 90. GitHub conserva el mismo job `validate` con las suites anteriores y añade el artefacto `evidencia-ux-criterio-7`. El informe incluye reglas que axe deja para revisión manual. Aún debe comprobarse con lector de pantalla y dispositivos reales, incluyendo ampliación de texto del navegador, navegación de todos los diálogos y contraste de estados y fondos dinámicos. La simulación de tamaño de fuente no reemplaza esa prueba.

## Criterio 8: escalabilidad del frontend y backend

**Revisión base:** `bb7f6ef` (criterio 7 fusionado). [Especificación y aceptación](spec-rubrica.md#criterio-8-escalabilidad-del-frontend-y-backend) registradas antes de cambiar código. No se modifica Vercel, Cloudflare, Supabase, bases, arquitectura ni despliegue productivo. Node 24 y Chromium 143 en laboratorio; tasas y latencias de esta bitácora no constituyen un compromiso operativo.

### Diseño actual y límites

- Vite y React separan Inicio, Explorar, ficha, login y panel mediante importaciones dinámicas por ruta; separan vendor React y permiten diferir imágenes de tarjetas. Se conserva la fuente Inter variable local (preload del subconjunto latino) y el video de Inicio sigue cargando el reproductor externo solo al pulsar el botón. Las fotografías mantienen dimensiones y el mapa conserva su archivo de descarga y sus coordenadas. Los originales históricos PNG/MP3 no son el peso de la entrada inicial; medir sus descargas cuando la ficha los requiera.
- Antes, las dos fotos de portada se pedían prácticamente al mismo tiempo; la segunda pesa 169 362 B. Ahora se difiere para que no compita inicialmente; con movimiento reducido solo se solicita si se elige. El mapa usa prioridad baja y decodificación asíncrona; el directorio limita el DOM a 24 tarjetas, ordena una vez por catálogo y filtra sobre todos los registros. La foto y el mapa mantienen contenido, resolución, botones y destinos. No se agregan dependencias.
- `api/index.mjs` usa reescrituras estáticas hacia un solo router y módulos por caso de uso. El mapa de handlers de arranque no guarda usuarios; el cliente Supabase se construye por solicitud, sin persistir sesión ni refrescarla automáticamente, y el token queda en el contexto de la petición. No se demostró una fuga ni un cuello de botella del código del backend por lo que no se modificó. Las fallas/latencias de Supabase o proveedores y las operaciones de imagen siguen siendo riesgos; los 504 inducidos aquí prueban manejo de resultado externo sintético, **no prueban** un límite de espera productivo. El cliente web ya usa límites de 15 s (lectura de catálogo) y 30 s (escritura).
- Solo GET público anónimo de fauna, sin credenciales, cookie ni actualización explícita, es elegible para `s-maxage=60`. Lectura administrativa, refresh y errores se comprueban como `no-store`. En el laboratorio **todas** las solicitudes HTTP alcanzan el router local, no hay CDN; no se presupone ni se cuantifica el HIT de Vercel/Cloudflare. El JSON del catálogo completo aún crece linealmente: paginar la interfaz reduce el DOM, no la transferencia; ante un crecimiento real, evaluar un contrato de resúmenes paginados y consulta separada de ficha/recintos, con revisión de AC/compatibilidad y datos del criterio 9.
- La consulta de solo lectura de Vercel devuelve framework Vite, Node 24.x, despliegue productivo READY y región reportada `iad1`, y el API de registros confirma plan Hobby. No se verificaron activación de Fluid Compute ni valores efectivos de memoria, duración, concurrencia o cuotas de esta función; no se sustituyen por tablas de valores predeterminados. Observability Plus no está habilitado (API 404); el agregado de registros de producción de 30 minutos no devolvió grupos de niveles y la consulta de métricas no devolvió serie (400). **No acredita cero errores ni cero tráfico**. No se obtuvieron series de invocaciones, latencia, errores, memoria, transferencia ni Core Web Vitals de usuarios. Los componentes Analytics y Speed Insights están montados en `src/App.tsx`. No se compraron ni habilitaron servicios.
- Escalamiento horizontal: Vercel puede crear instancias independientes y, con Fluid Compute cuando esté habilitado, gestionar trabajo concurrente en la misma instancia. Varios procesos no eliminan los límites de Supabase, proveedor de correo o integridad de escrituras. Escalamiento vertical: considerar CPU/memoria y duración solo después de medir utilización por ruta, costos, consultas y errores de staging; no asumir que aumentar recursos resuelve colas, red o cuota. Fuentes: [Vercel Functions: límites](https://vercel.com/docs/functions/limitations), [Fluid Compute](https://vercel.com/fluid), [Core Web Vitals](https://web.dev/articles/vitals) y [escenarios k6](https://grafana.com/docs/k6/latest/using-k6/scenarios/).

### Reproducción y alcance

| Evidencia | Comando / artefacto | Qué representa |
| --- | --- | --- |
| Presupuesto | `FRONTEND_BUDGET_JSON=artifacts/scale/budget.json npm run test:budget`; usar `BUDGET_SOURCE_ROOT` para un checkout base con dependencias. | Suma gzip por archivo y cierre de importaciones estáticas, no bytes transferidos. CSS, medios y Explorar informativos; los límites de entrada e Inicio continúan como bloqueo. |
| Crecimiento UI | `npm run test:scale:frontend`; `SCALE_SOURCE_ROOT` para el checkout base; `SCALE_EXPECT_PAGING=1` en revisión final. | Build Vite de producción, Pixel 7 emulado, CPU ×4, tres contextos fríos por volumen; renderer real, respuesta sintética, sin base de datos. Mediana de latencias desde el navegador automatizado hasta resultado observable; no INP. Conteo de peticiones incluidas visitas a ficha y página siguiente si existe. Heap JS CDP es puntual, no RSS del navegador ni comparación de compresión. |
| Origen HTTP | `npm run test:scale:backend`, `backend.json`. | 5 oleadas por nivel, cliente y servidor mismo proceso, controlador y caso de uso reales; DB/Auth simulados con retardos, sin CDN. Paralelismo del doble, RSS/CPU compartidos y percentiles se reportan. 401/403 esperados cuentan como chequeos válidos, no errores técnicos. 503/504 inducidos se separan. |
| Lighthouse | `npm run audit:ux`, `LIGHTHOUSE_OUTPUT`, `LIGHTHOUSE_LABEL`. | Tres navegaciones por ruta y perfil con fixture efímero y PGlite, medianas y reportes HTML/JSON. Lighthouse no reproduce el tráfico ni el INP de campo; TBT no es INP. |
| Diseño de carga | [`profiles-c8.json`](../../tests/load/profiles-c8.json), scripts k6 existentes `catalog.k6.js` y `fauna-1000.k6.js`. | Diseño de 50/100/250/500/1000/1500/2000 VU. 500 es meta AC05; 2000 es exploratorio. Etapas, umbrales por métricas y tratamientos cacheable/origen documentados; ejecución de k6 y autorización de staging quedan para C13. |
| CI | `validate` conserva suites anteriores y publica `evidencia-escalabilidad-criterio-8` más informes C7. | Presupuesto, cuatro volúmenes con una muestra por nivel y prueba concurrente reducida de 12 clientes. Sin k6 masivo ni umbral Lighthouse variable por runner. |

### Trazabilidad para la monografía

| Atributo y escenario | Requisitos relacionados / alcance | aceptación | Implementación y evidencia |
| --- | --- | --- | --- |
| AC02 / EQ-02 | Consulta de fauna, ficha y recintos; información de Inicio; experiencia móvil. | C8-CA1, C8-CA2, C8-CA3 | `src/app/router.tsx`, `HomeHeroImage.tsx`, `MapaPage.tsx`, `IllustratedMap.tsx`; presupuesto, navegador y Lighthouse. Cumple presupuesto y regresión funcional; rendimiento de campo parcial. |
| AC05 / EQ-05 | Crecimiento de consultas públicas y separación de catálogos público/privado; RF20 conserva verificaciones previas. | C8-CA4, C8-CA5 | `api/index.mjs`, `server/app`, `server/modules/catalog`; prueba HTTP local y perfiles. Capacidad de staging y producción no demostrada. |
| AC02 / AC05 | Reproducibilidad del cambio, validación continua y evidencia. | C8-CA6 | `.github/workflows/modular-architecture.yml`, artefactos y esta bitácora. |

Para APA 7, usar numeración de la monografía vigente y pies de tabla con el alcance del entorno. No mezclar «registros» (UI), «solicitudes simultáneas» (oleadas HTTP) y «usuarios virtuales» (campaña sostenida).
