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
y declaraciones de tipos. En la medición histórica anterior, algunos helpers
de frontend cargaban TypeScript transpilado desde URLs `data:`, sin atribuir
esa ejecución al archivo original (corregido posteriormente, ver abajo).
El navegador no aporta cobertura a este informe. V8 solo informa ramas que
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

### Corrección posterior del CI: atribución de TypeScript

La [ejecución 111](https://github.com/gian-sosa/zoologico/actions/runs/48708150041)
falló en Node/c8. La reproducción local pasó sus 161 pruebas, pero midió
23,91 % de líneas/sentencias frente al piso de 26 %. El helper `importTs`
ahora usa hooks de Node con URLs de archivo y mapas de fuentes inline:
mantiene los dobles aislados y permite atribuir la ejecución al TS original.
No se cambiaron el inventario, las exclusiones ni los pisos de `.c8rc.json`.

Verificación local con Node **24.24.0**, igual versión mayor que CI:
**164/164 pruebas**, **26,27 %** de líneas/sentencias, **62,68 %** de
funciones y **84,16 %** de ramas. No es una nueva ejecución de GitHub Actions.
El workflow también exige que la instalación de Chromium haya terminado
correctamente antes de ejecutar Lighthouse, incluso en su ruta de diagnóstico
tras otros fallos.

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
- Solo GET público anónimo de fauna, sin credenciales, cookie ni actualización explícita, es elegible para `s-maxage=60`. Lectura administrativa, refresh y errores se comprueban como `no-store`. En el laboratorio **todas** las solicitudes HTTP alcanzan el router local, no hay CDN; no se presupone ni se cuantifica el HIT de Vercel/Cloudflare. La SPA reutiliza el catálogo público en memoria durante 60 segundos y deduplica peticiones en curso; la prueba registra una sola consulta al navegar a la ficha. El JSON del catálogo completo aún crece linealmente: paginar la interfaz reduce el DOM, no la transferencia; ante un crecimiento real, evaluar un contrato de resúmenes paginados y consulta separada de ficha/recintos, con revisión de AC/compatibilidad y datos del criterio 9.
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
| AC02 / EQ-02 | HU01–HU03, RF01–RF05: Inicio, tarifas, mapa, búsqueda y ficha. | C8-CA1, C8-CA2, C8-CA3 | `src/app/router.tsx`, `HomeHeroImage.tsx`, `MapaPage.tsx`, `IllustratedMap.tsx`; presupuesto, navegador y Lighthouse. Cumple presupuesto y regresión funcional; rendimiento de campo parcial. |
| AC05 / EQ-05 | HU03, HU07, HU16–HU18; RF05, RF11 y RF22–RF24: catálogo, autorización y roles. La regresión de RF20 se conserva. | C8-CA4, C8-CA5 | `api/index.mjs`, `server/app`, `server/modules/catalog`; prueba HTTP local y perfiles. Capacidad de staging y producción no demostrada. |
| AC02 / AC05 | Reproducibilidad del cambio, validación continua y evidencia. | C8-CA6 | `.github/workflows/modular-architecture.yml`, artefactos y esta bitácora. |

Para APA 7, usar numeración de la monografía vigente y pies de tabla con el alcance del entorno. No mezclar «registros» (UI), «solicitudes simultáneas» (oleadas HTTP) y «usuarios virtuales» (campaña sostenida).

**Regresión local.** Build y lint correctos (cinco advertencias previas); 146 pruebas Node, 27 Jest, 26 E2E, 12 UI/UX, 15 verificaciones antiguas de navegador y dos lecturas del catálogo con PostgreSQL efímero. Se conservaron los límites separados de cobertura Node/Jest. Los recorridos de Vite en desarrollo usaron dependencias locales enlazadas y emitieron una advertencia local por la ruta de la fuente; las compilaciones de producción para presupuesto, crecimiento y Lighthouse sirvieron los recursos sin ese problema. El workflow instala dependencias en el checkout y vuelve a ejecutar todas las suites. No se cambiaron diagramas: no hubo cambio estructural.

### Resultados comparativos de laboratorio

**Presupuesto y recursos compilados**

| Conjunto | Antes (KiB gzip) | Después (KiB gzip) | Límite (KiB gzip) |
| --- | --- | --- | --- |
| Entrada JS | 82.49 | 82.49 | 110 |
| Inicio JS | 92.74 | 92.83 | 125 |
| Explorar JS | 117.05 | 117.32 | Informativo |
| Entrada CSS | 18.43 | 18.43 | Informativo |
| Inicio CSS | 25.99 | 25.99 | Informativo |
| Explorar CSS | 25.43 | 25.48 | Informativo |

*Nota.* Tamaño gzip por archivo, sin caché ni red. CSS y Explorar solo informativos; medios en budget.json.

**Crecimiento del directorio: antes → después**

| Registros | Tarjetas | Nodos | Render, ms | Búsqueda, ms | Filtro de recinto, ms | Ficha, ms | Peticiones HTTP |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 50 | 50 → 24 | 1234 → 796 | 1910 → 1799 | 114 → 135 | 284 → 166 | 152 → 142 | 33 → 37 |
| 250 | 250 → 24 | 4634 → 796 | 2492 → 1772 | 237 → 136 | 1301 → 184 | 190 → 152 | 33 → 37 |
| 500 | 500 → 24 | 8884 → 796 | 3670 → 1798 | 367 → 166 | 2424 → 262 | 153 → 227 | 33 → 36 |
| 1000 | 1000 → 24 | 17384 → 796 | 7303 → 1992 | 527 → 201 | 4924 → 228 | 178 → 176 | 33 → 35 |

*Nota.* Medianas de tres muestras por tamaño. Incluye navegación por página siguiente en la revisión final. En ambos casos, una sola petición de catálogo compartida con la ficha; payload de 2 226 923 B sin comprimir con 1000 registros. Heap JS y tamaño de payload en el CSV. Las fichas pueden fluctuar; la reducción corresponde a la lista y el filtro, no a todos los tiempos.

**Lighthouse: medianas antes → después**

| Ruta | Perfil | Rendimiento (/100) | LCP (s) | TBT (ms) | CLS |
| --- | --- | --- | --- | --- | --- |
| / | Móvil | 80 → 82 | 4.95 → 4.59 | 37 → 14 | 0.00 → 0.00 |
| / | Escritorio | 99 → 99 | 0.93 → 0.88 | 14 → 8 | 0.00 → 0.00 |
| /explorar | Móvil | 82 → 82 | 4.52 → 4.51 | 65 → 34 | 0.00 → 0.00 |
| /explorar | Escritorio | 99 → 99 | 0.91 → 0.91 | 0 → 0 | 0.00 → 0.00 |
| /entradas | Móvil | 97 → 97 | 2.39 → 2.39 | 26 → 9 | 0.00 → 0.00 |
| /entradas | Escritorio | 100 → 100 | 0.54 → 0.54 | 0 → 26 | 0.00 → 0.00 |

*Nota.* Tres muestras por ruta y perfil en Lighthouse 13.7.0 con Chromium 143 y PGlite. Inicio y Explorar móvil siguen por encima de 2,5 s de LCP y por debajo de 90/100; CLS sí cumple en las muestras. No hay medición válida de INP de campo. El criterio 7 registró 79/82 de rendimiento móvil para Inicio/Explorar; no se mezcla con esta comparación.

En la primera traza móvil de Inicio, la solicitud de la segunda fotografía comenzó a los 236 ms antes, frente a 2606 ms después; su transferencia registrada fue 169632 B. Diferir no equivale a eliminar bytes para quien ve la segunda foto.

**Solicitudes al origen HTTP simulado en aislamiento**

| Concurrentes por oleada | Completadas después | RPC después | p50 después (ms) | p95 antes → después (ms) | p99 después (ms) | Req/s después | Error técnico (%) | Checks (%) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 10 | 50 | 40 | 13.84 | 19.92 → 18.38 | 24.01 | 281.63 | 0.00 | 100.00 |
| 25 | 125 | 95 | 15.86 | 51.63 → 33.48 | 40.68 | 574.06 | 0.00 | 100.00 |
| 50 | 250 | 190 | 22.30 | 32.89 → 36.42 | 42.99 | 936.51 | 0.00 | 100.00 |
| 100 | 500 | 375 | 34.07 | 63.00 → 77.51 | 114.14 | 1196.57 | 0.00 | 100.00 |

*Nota.* 925 solicitudes normales por revisión, sin CDN. Además, 8 respuestas 503, 8 respuestas 504 inducidas y 2 comprobaciones de recuperación por revisión, excluidas de la tasa normal. Sin cambios en el backend, diferencias temporales no demuestran una mejora allí. El JSON conserva CPU, RSS y p95 del bucle local. No equivale a VU sostenidos.

En las comprobaciones puntuales de la infraestructura publicada, ambas rutas de scripts de Analytics y Speed Insights respondieron HTTP 200 con JavaScript. El catálogo devolvió HTTP 200 JSON en la revisión bb7f6ef, X-Vercel-Cache: MISS y Cache-Control: public, max-age=0. Un MISS observado no describe una tasa de aciertos.

**Resultado de evaluación:** se demuestra el presupuesto, la separación de rutas, la mejora del directorio con catálogos grandes y la consistencia concurrente local. La medición de campo de AC02 y la capacidad objetivo de AC05 siguen abiertas; las 500 VU de staging y la exploración hasta 2000 no se ejecutaron.

## Criterio 9: escalabilidad de base de datos

**Base:** `8a35484`, con el criterio 8 ya fusionado. La [especificación](spec-rubrica.md#criterio-9-escalabilidad-de-base-de-datos) precede las pruebas. No se cambiaron contratos de aplicación, configuraciones ni esquema remoto. Se separan tres fuentes: metadatos agregados de la base operativa, volumen sintético bajo PGlite y solapamientos controlados en PostgreSQL nativo.

### Esquema efectivo y consultas críticas

| Flujo | Evidencia en migraciones y esquema | Lectura medible |
| --- | --- | --- |
| Mesa de Partes | UUID, FK de titular, ruta única de adjunto, estados `uploading/received`, trigger transaccional de cuota y RLS administrativa. `discount_requests_inbox_idx` indexa estado y fecha, sin el desempate UUID. | Consulta del store: solo `received`, fecha e ID descendentes, OFFSET de 50 y conteo exacto. Cursor alternativo de fecha + UUID; una comparación SQL, no una nueva interfaz. |
| Libro de Reclamaciones | Clave única de idempotencia, hash y comprobaciones sobre JSON; código/identidad única; RLS y grants por columnas. | Bandeja por `sequence_number` único; recuperación de un reintento por `submission_key`; cola de correo pendiente por fecha y límite 50, invocada por script administrativo. |
| Fauna y recintos | Slug y número únicos; asociaciones con PK de dos columnas y FK; publicación protegida por RLS; RPC de lectura agrega JSON y RPC de escritura hace cambios/versiones y auditoría en una transacción. | Lectura completa real, resumen exploratorio de 50, ficha, relaciones por especie y recinto, recinto por número. Una fila de EXPLAIN para el RPC no equivale a una fila leída. |
| Personal y auditoría | PK de membresía, unicidad de correo y de administrador general; invitaciones y auditoría restringidas al servidor, triggers de activación/protección y bloqueos de fila. | Membresía por PK; consultas diagnósticas de auditoría reciente y por actor (no se presentan como funciones públicas existentes). |

**Supabase 17.11, región São Paulo, plan Free.** Confirmados los nueve identificadores de migraciones, diez relaciones públicas de alcance con RLS activa y los índices de consulta efectiva. Punto de observación en UTC del 9 de diciembre de 2026: `max_connections=60`, tres reservadas a superusuario, cinco conexiones cliente y ningún bloqueo de tipo Lock visible en ese instante. Esto no determina el límite de Supavisor, del API, los recursos contratados o la capacidad sostenida. Las métricas privadas no se difundieron: solo conteos, bytes, nombres de esquema/índice y atributos de objetos. `pg_stat_statements` mostró 633 entradas y 84 455 llamadas acumuladas, sin leer ni exportar SQL, parámetros, usuarios o registros; no atribuir el agregado al tráfico de una consulta o a una hora específica. El índice de Mesa de Partes registraba 350 escaneos acumulados. `n_live_tup` es una estimación, no un conteo exacto.

**Advisors.** Rendimiento: dos FK sin índice en tablas pequeñas de personal, y cero escaneos registrados para el índice inverso de recintos. Se conserva: soporta la consulta por recinto en escala y la FK, y no se elimina un índice por baja actividad. Seguridad: dos tablas de personal con RLS sin política cliente (denegación por diseño); el Advisor marca políticas dirigidas al rol `authenticated`, que también puede existir para una sesión anónima. Para las bandejas, la condición adicional de membresía se comprobó con roles sintéticos; el aviso genérico no es evidencia de lectura indebida. También hubo aviso de protección de contraseñas filtradas: fuera de este criterio; no se cambiaron autenticación ni configuraciones. Los resultados son una observación, no una certificación de seguridad. [Advisors de Supabase](https://supabase.com/docs/guides/database/database-advisors).

### Metodología y reproducción

- Línea base original: `npm run test:db-scale`, 1 000 y 25 000 solicitudes. Versión ampliada: `npm run test:db-growth`. CI ejecuta `DB_GROWTH_SMOKE=1`: 1 000 filas, tres muestras por consulta e invariantes de paginación/RLS, sin umbral temporal bloqueante. Para un destino distinto use `DB_GROWTH_DIR`. No se utilizan URLs ni credenciales de producción.
- PGlite 17.5, migraciones versionadas completas, fixture de administración vigente y sin red. Cinco documentos por titular sintético, 80 % recibidos; fechas repetidas cada siete filas, reclamos en tres estados (5 % pendientes). El volumen principal mide 1k/5k/10k/25k/50k/100k de solicitudes, reclamaciones y eventos sintéticos de personal. Fauna añade hasta 25k especies sintéticas y sus relaciones; recintos añade 900 respetando la numeración máxima 999 y el catálogo inicial. El sistema no adquiere 100k recintos ni se implica que ese volumen descrito exista en producción. Los fixtures no rebajan RLS, restricciones ni cuotas durante la medición; el arranque compartido instala su identidad General sintética y vuelve a activar el trigger antes de las pruebas. No se siembran archivos reales ni se envían correos.
- `ANALYZE`, calentamiento por consulta y 20 mediciones en serie por nivel (p95 de rango más cercano). `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` con el planificador por defecto; se exportan tiempos de planificación/ejecución, índices, tipos de escaneo, filas y bloques. Las filas examinadas se aproximan por nodos de escaneo; el plan externo de una función puede ser opaco. Sin latencia de red, PostgREST, colas o caché CDN. Los tamaños de catálogo comparan JSON generado localmente sin compresión; no son bytes transferidos por HTTP. [EXPLAIN](https://www.postgresql.org/docs/17/using-explain.html).
- Páginas de 50: primera, aproximadamente 30 % y 80 % de registros visibles. El ancla preexistente del cursor excluye el coste de buscarla mediante OFFSET: sirve para navegación secuencial, no para saltar directamente a una página. El ensayo contrasta identidades de filas para cada posición y recorre el prefijo del snapshot sin duplicados ni omisiones (todo el fixture en CI); no garantiza igualdad al recibir inserciones en medio del recorrido. El conteo exacto se separa; una consulta de 51 filas solo informa si queda otra página, no reemplaza el total exacto mostrado. [PostgreSQL: LIMIT/OFFSET](https://www.postgresql.org/docs/17/queries-limit.html).
- PostgreSQL nativo 17.12: `C9_PG_BIN=/ruta/bin C9_PG_DRIVER=/ruta/node_modules/pg node scripts/verify-db-native-concurrency.mjs informe.json`. Driver `pg` local separado, no se agrega a las dependencias del producto. Puede usar socket Unix local; si el entorno lo impide, `C9_PG_LOOPBACK=1` usa TCP privado 127.0.0.1 y contraseña aleatoria efímera. Dos sesiones de trabajo y una observadora con `pg_blocking_pids`; aislamiento READ COMMITTED, esquema real (se excluyen dos migraciones de contenido no necesarias para estas carreras). No es una medición de throughput. Los hashes y resultados exactos se guardan en el JSON portable.

### Integridad verificada

| Caso paralelo | Resultado PostgreSQL nativo |
| --- | --- |
| Reintento de reclamación | Una fila; ambos resultados recuperan el mismo código; la misma clave con contenido distinto se rechaza. No se midió envío ni doble entrega de correo. |
| Cuota de Mesa de Partes | La décima solicitud se confirma, la undécima se rechaza (`P0001`); quedan diez filas y contador 10. |
| Versión de catálogo | El segundo cambio con la versión anterior recibe `40001`; versión final 2 y auditoría coherente, incluyendo creación. |
| Revocación frente a invitación | El administrador revocado no termina de invitar (`42501`); cero invitaciones y una revocación registrada. |

La prueba automatizada en PGlite también verifica cuatro perfiles: General/administrador pueden leer ambas bandejas; colaborador/visitante no leen ninguna. Ninguno de los cuatro en consultas directas recibe especies no publicadas por las tablas expuestas. Las suites SQL heredadas siguen probando relaciones, privacidad y RF20.

### Trazabilidad y decisiones

| Atributo / escenario | RF y aceptación | Evidencia |
| --- | --- | --- |
| AC01 / EQ-01 | RF11, RF16, RF23, RF27–RF31; C9-CA1/CA5 | RLS, roles del fixture, RPC de personal, SQL heredado y ensayo nativo. |
| AC02 / EQ-02 | RF03–RF05, RF16; C9-CA2–CA4 | Planes de consulta y tamaños del catálogo; no sustituye el LCP/INP del criterio 8. |
| AC05 / EQ-05 | RF05, RF16, RF21–RF24; C9-CA2–CA4/CA6 | Volumen hasta 100k de filas sintéticas; no sustituye VU, capacidad de Supabase ni staging. |
| AC06 / EQ-06 | RF15–RF24; C9-CA3/CA5 | Deduplificación, cuotas, relaciones, conflicto de versión y orden estable. |

Ante crecimiento real, medir latencia y saturación con métricas agregadas antes de cambiar la arquitectura. Si suben conexiones o aparecen tiempos de espera, comparar pool directo, sesión o transacción en [Supavisor](https://supabase.com/docs/guides/database/supavisor); si CPU/memoria sostienen el problema, evaluar escalamiento vertical; si aumentan lecturas satisfechas sin consistencia inmediata, evaluar réplica; si retención/volumen y planes lo justifican, revisar particionamiento. No habilitar estos mecanismos por el solo resultado sintético.

### Resultados de laboratorio y dictamen

**Paginación profunda y conteo (p95, ms)**

| Filas por bandeja | Mesa OFFSET | Mesa cursor | Reclamos OFFSET | Reclamos cursor | Mesa conteo exacto |
| --- | --- | --- | --- | --- | --- |
| 1 000 | 0,852 | 0,384 | 0,561 | 0,242 | 0,480 |
| 5 000 | 3,545 | 0,308 | 1,855 | 0,214 | 2,069 |
| 10 000 | 19,366 | 0,370 | 3,730 | 0,225 | 3,555 |
| 25 000 | 36,916 | 0,288 | 14,447 | 0,209 | 12,345 |
| 50 000 | 96,286 | 0,275 | 19,610 | 0,316 | 16,034 |
| 100 000 | 200,184 | 0,330 | 41,802 | 0,253 | 32,307 |

*Nota.* PGlite, 20 muestras por consulta. Páginas de 50 al 80 % de filas visibles. El cursor se compara con un ancla conocida; no incluye el salto por OFFSET ni sustituye el conteo exacto. Ambas variantes devolvieron los mismos IDs bajo los filtros ensayados.


**Coste de catálogo completo frente a proyección**

| Especies totales (con semillas) | Recintos | Relaciones | RPC completo p95 (ms) | RPC JSON (MiB) | Proyección de 50 p95 (ms) | Proyección de 50 (bytes) |
| --- | --- | --- | --- | --- | --- | --- |
| 1057 | 957 | 1321 | 46,092 | 2,13 | 0,224 | 4859 |
| 5057 | 957 | 6321 | 222,501 | 9,58 | 0,225 | 4859 |
| 10057 | 957 | 12571 | 505,518 | 18,89 | 0,202 | 4859 |
| 25057 | 957 | 31321 | 1 259,712 | 46,83 | 0,229 | 4859 |

*Nota.* La proyección es una alternativa exploratoria; devuelve 50 resúmenes, no todas las fichas ni recintos. El tamaño de una ficha sintética fue de 2261 bytes en la proyección de detalle. El catálogo queda fijo en los dos niveles siguientes, que aumentan las bandejas y auditoría.


**Cola de correo: índice parcial experimental a 100 000 reclamaciones**

| Variante | p95 (ms) | Escaneo | Filas examinadas aprox. | Mediana insertar 500 (ms) |
| --- | --- | --- | --- | --- |
| Índices actuales | 23,113 | Limit, Sort, Seq Scan | 100000 | 11,358 |
| Índice parcial experimental | 0,098 | Limit, Index Scan | 50 | 12,045 |

*Nota.* La cola contiene 5 % de pendientes. El índice local ocupó 128 KiB; la inserción tuvo siete muestras con rollback, comparación descriptiva sin p95. Es una mejora de la consulta en laboratorio, no una migración aprobada. La cola actual quedó debajo del presupuesto de 200 ms.


**Lectura de la prueba.** A 100 000 solicitudes, la primera página dio p95 0,255 ms y la intermedia 23,082 ms. La página profunda con OFFSET superó 100 ms y recorrió una parte amplia de la bandeja; el cursor equivalente pasó a 0,330 ms y el plan eligió el índice real sin forzarlo. El conteo exacto añadió hasta 32,307 ms; adelantar 51 filas informa si hay más pero no ofrece el total. La primera referencia histórica registró mediana 30,009 ms en OFFSET 12 500 con 25 000 filas; no se compara esa posición con el 80 % de visibles de la nueva matriz como si fuera el mismo escenario.

**Decisión.** El cursor es la primera opción si crecen las bandejas: especificar navegación hacia delante/atrás, anclas, refresco frente a inserciones y total exacto antes de cambiar el store. Para fauna, priorizar resumen paginado y ficha por separado preservando búsqueda, recintos, caché y autorización; la serialización completa ya supera 200 ms en el nivel de 5000 especies sintéticas. No cambiar el contrato actual para sustituir todas las fichas por un resumen. No se agrega el índice de pendientes por una carga hipotética: la consulta no rompe su presupuesto, el proyecto tenía una estimación de cero reclamos vivos y el índice aumenta espacio y mantenimiento. La evidencia conserva planes y un candidato cuantificado para reevaluar.

**Cobertura del criterio.** Se demostró el comportamiento SQL ante hasta 100 000 filas, las rutas de acceso de los índices, el coste de proyecciones y el resultado bajo conflictos reales de dos sesiones. Quedan sin acreditar capacidad sostenida, tiempos productivos bajo carga, límites efectivos del pool/API y la campaña de VU de AC05. No se modificaron los datos ni las políticas de producción.

## Criterio 10: configuración de dominio, DNS y CDN

La [bitácora de infraestructura](infraestructura-c10.md) aporta diagrama, roles de proveedores, registros NS/A/CNAME, redirecciones, evidencias de CDN, compatibilidad y limitaciones. [Especificación previa](spec-rubrica.md#criterio-10-configuración-de-dominio-dns-y-cdn). No se alteraron registros ni infraestructura.

| Aceptación | Evidencia y trazabilidad |
| --- | --- |
| C10-CA1 | Cloudflare y Vercel de solo lectura, delegación del registro, Cloudflare/Google/Quad9. |
| C10-CA2 | Cuatro entradas HTTP/HTTPS, ruta/consulta verificadas, RF01–RF05 y ficha QR Alpaca; canónicas comprobadas en React. |
| C10-CA3 | HTTPS, cabeceras y ausencia observada de contenido mixto en tres vistas públicas. TLS independiente se distingue del intermediario local. |
| C10-CA4 | Archivos del HTML real y evidencia del borde Vercel; no extrapolar geografía o ratio de caché. |
| C10-CA5 | Script acotado, pruebas offline, diagnóstico CI y smoke productivo preservado, sin cambios de hosting ni credenciales. |

## Criterio 11: implementación de caché

[Política, consistencia, diagrama, evaluación y reproducción](cache-c11.md) · [Especificación previa](spec-rubrica.md#criterio-11-implementación-de-caché).

| RF y atributo | Aceptación | Resultado y evidencia |
| --- | --- | --- |
| RF03–RF05; AC02/EQ-02, AC05/EQ-05 | C11-CA1/CA4/CA5/CA6 | TTL y deduplicación del frontend, recursos observados, medidas de loopback y diagnóstico Vercel. No se deduce rendimiento de campo ni capacidad productiva. |
| RF11, RF16, RF20, RF22–RF24; AC01/EQ-01, AC06/EQ-06 | C11-CA2/CA3/CA4 | Revisión e invalidación local tras guardar, origen no-store protegido, pruebas de variantes y Storage, RLS conservada. |
| AC01, AC02, AC05 y AC06 | C11-CA5/CA6 | Ensayos repetibles, artefactos y CI sin cargas ni purgas remotas. |

## Criterio 13: pruebas de carga con k6

[Metodología y resultados](carga-k6-c13.md) · [Especificación previa](spec-rubrica.md#criterio-13-pruebas-de-carga-con-k6).

| Atributo / RF | Aceptación | Evidencia |
| --- | --- | --- |
| AC05 / EQ-05, RF01–RF05 | C13-CA2/3/4 | Etapas de k6, 500 VU por 120 s aprobados en laboratorio y 1000 VU en escalón corto; 1500 alcanzados e interrumpidos, 2000 no ejecutados. |
| AC01 / EQ-01, AC06 / EQ-06, RF15–RF24 | C13-CA1/2/4 | Aislamiento, controles de presupuesto y pruebas funcionales de escritura independientes. |
| AC02 / EQ-02, AC05 / EQ-05 | C13-CA3/5 | Métricas HTTP por nivel/grupo, modelo de caché, reporte de recursos y CI smoke. No mide LCP/INP ni capacidad en producción. |
