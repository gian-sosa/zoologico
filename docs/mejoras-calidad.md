# Calidad, verificación y límites actuales

[Índice](README.md) · [Especificación SDD](01-analisis-de-sistema/03-requisitos-funcionales.md) · [Persistencia](../BD.md)

## Comportamientos protegidos

| Área | Garantía de código y prueba |
|---|---|
| Tarifas | Lote validado completo y escritura única; cero explícito, vacío inválido, borrador conservado y rechazo de doble envío. |
| Lectura/caché | Peticiones compartidas y revisiones impiden sobrescribir con datos antiguos; fallo distinto de conjunto vacío. |
| Catálogo | Publicación, disponibilidad por recintos, versión optimista y asociaciones transaccionales. |
| Nosotros | Todos los perfiles, errores/reintento, UUID estable, subida reutilizada y guardar antes de limpiar foto anterior. |
| Personal | Solo niveles inferiores, correo institucional, invitación vigente y errores legibles sin perder el formulario. |
| Documentos | PDF opcional, cuota, reserva antes de Storage y recepción confirmada; bandeja paginada/privada. |
| Reclamaciones | Clave/hash idempotente; correo fallido no elimina la hoja; configuración y red fallida son estados distintos. |
| Navegación | Carga diferida, conservación de búsqueda/zoom al navegar por anclas, formularios con foco en errores y acceso por teclado. |
| Migraciones | Versiones de archivos alineadas con el historial remoto; no reaplicar SQL bajo fechas locales inventadas. |
| CI | Selectores estables de acciones de tarifas y evidencia antes de cerrar el navegador ante fallo. |

El layout de referencia en `8fcccf1` contiene el enlace de accesibilidad de salto
al contenido y su prueba. Este documento no da por publicados cambios locales
que no estén en la referencia revisada.

## Qué ejecuta cada comando

| Comando / archivo | Alcance | No acredita |
|---|---|---|
| `npm test` | Reglas, casos de uso, contratos HTTP, stores con dobles, arquitectura y trazabilidad documental. | Supabase real, Google completo, correo entregado ni carga. |
| `npm run test:architecture` | Reglas de dependencias backend, imports y documentación verificable. | Certificación de toda la arquitectura ni todas las pruebas frontend. |
| `npm run test:api` | API y adaptador local, mayoritariamente con servicios simulados. | E2E contra servicios remotos. |
| `npm run test:team` | Store y casos de uso de equipo con dobles. | Políticas RLS reales por sí solas. |
| `npm run test:browser` | React/navegador real con Supabase/API simulados; incluye invitación/revocación y tarifas. | Persistencia remota, OAuth real o correo. |
| `node scripts/verify-team-browser.mjs` | CRUD de equipo, fotos, reemplazo, errores y permisos visuales, con servicios simulados. | Escrituras remotas. |
| `node scripts/verify-fauna-browser.mjs` | CMS en navegador con fixtures. | RPC real. |
| `scripts/verify-fauna-db.mjs` | PostgreSQL embarcado y RLS/catálogo, si se proporciona PGlite. | Ejecución automática en CI o contra Supabase real. |
| `supabase/tests/security.sql` | Suite SQL manual histórica. | Resultado vigente: los fixtures de personal necesitan actualizarse. |
| `supabase/tests/fauna_security.sql` | Casos SQL de catálogo en un entorno preparado. | Aprobación actual sin ejecutar y registrar resultado. |

Los scripts SQL son **evidencia de escenarios**, no informes actuales. No se
ejecutan por `npm test` ni deben lanzarse ciegamente contra producción.

## Regresión local y CI

```bash
npm ci
npx playwright install chromium
npm run check
```

`check` encadena tipos/build, lint, Node tests y navegador. GitHub Actions instala
Chromium y usa Node 24 en Ubuntu; registra el SHA de la revisión.
Los flujos de navegador simulan servicios y bloquean conexiones externas.
Viewports: **320, 390, 768 y 1440 px**.

Con `TEST_SCREENSHOT_DIR` se guardan capturas; ante fallo, PNG, árbol accesible,
diagnóstico y traza antes de cerrar. En CI se conservan en `ci-screenshots`.
`PLAYWRIGHT_CHANNEL=chrome` permite un Chrome instalado, pero debe comprobarse
también Chromium cuando se pretende reproducir CI.

## CI/CD: publicación y evidencia para la exposición

### Flujo y controles

1. **PR o push a `main`:** el job estable `validate` ejecuta `npm ci`, build,
   lint, pruebas Node y navegador simulado. Tiene permisos `contents: read`,
   límite de 20 minutos, cancelación de revisiones anteriores y acciones
   oficiales fijadas por SHA. Checkout no conserva credenciales.
2. **Vercel:** prepara el build en paralelo, pero el Deployment Check
   **`GitHub CI: validate`** exige ese check de GitHub antes de asignar dominios
   productivos. La configuración remota usa `blocks: deployment-alias`,
   `targets: [production]`, `requires: none` y timeout de 1200 s.
   No requiere agregar tokens ni cambiar de plan.
3. **Después de un evento exitoso de Production creado por `vercel[bot]`:**
   [workflow de smoke](../.github/workflows/production-smoke.yml) ejecuta
   [verify-deployment.mjs](../scripts/verify-deployment.mjs). El destino es el
   dominio público fijo, nunca una URL arbitraria del evento.
4. El smoke espera de forma acotada el SHA esperado mediante HEAD a la API
   (sin consulta de catálogo), comprueba portada React, catálogo JSON y estado
   del libro. Fuerza lectura del catálogo para no confundir una copia de CDN
   con otra revisión. El router expone solo un SHA válido en `X-Release-Sha`.
5. Conserva resumen y `deployment-smoke.json` por 14 días; las capturas de CI
   se conservan 7 días. Fallos producen un job rojo. No hay rollback automático
   ni modificación de datos desde estas comprobaciones.

Los workflows están separados deliberadamente: un evento de despliegue no debe
crear otro check `validate` omitido que se confunda con el check requerido.
La integración real de Vercel registra el entorno `Production` incluso con
`production_environment: false`; el filtro usa el nombre y autor verificados.

### Evidencia y límites

- Último remoto auditado: `8fcccf1`; CI aprobado con
  [ejecución y artefactos](https://github.com/gian-sosa/zoologico/actions/runs/45074434799).
  Vercel, Supabase y Workers también aprobaron esa revisión.
- El check de Vercel fue creado y vuelto a consultar:
  `chk_26d60238-ec33-4ea7-8e1d-51519311c36f`. Antes no existía ningún check
  de promoción. Configuración en
  [Build and Deployment](https://vercel.com/gian-carlos-projects-cdef4fe3/zoologico/settings/build-and-deployment).
- Verificación local de este ajuste: **127 pruebas Node**, build y navegador
  aprobados con Node 24. `actionlint` validó ambos workflows sin errores.
  Permanecen advertencias de lint existentes, sin errores nuevos.
- La configuración remota del gate está activa. Los cambios locales del
  workflow, cabecera y smoke deben publicarse antes de atribuirles una ejecución
  real. No se provocó un fallo de producción para demostrar el bloqueo.
- GitHub reporta `main` sin protección; protección/rulesets devuelve una
  limitación del plan Free para este repositorio privado. No se cambió su
  visibilidad ni se contrató un plan. El gate de Vercel no impide pushes a `main`
  ni cambios privilegiados a configuración/Force Promote.
- Preview no tiene `SUPABASE_URL` ni `SUPABASE_SERVICE_ROLE_KEY`. Es intencional
  no copiar secretos productivos: no anunciar un preview como prueba de todas
  las API. Un entorno completo necesita una base aislada y configuración propia.
- Supabase conserva ocho migraciones alineadas y únicamente la rama `main`.
  El check verde no acredita tests SQL ni una base preview aislada. No se cambia
  el proceso de migración productiva en este ajuste.
- El smoke es una comprobación de lectura, no E2E completo: `ready: false` del
  libro se registra como advertencia, no como evidencia de envío funcional.
- Smoke fallido requiere revisión humana; ante otro despliegue o rollback
  concurrente puede fallar la comparación de SHA. No se presenta como éxito
  del commit esperado una respuesta de otro commit.

### Demostración al docente y recuperación

1. Abrir un PR y mostrar el SHA evaluado, cada paso de `validate`, el resumen
   y sus artefactos; en PR el SHA puede ser el merge de prueba de GitHub.
2. Mostrar en Vercel el check requerido `validate`. Al publicar `main`,
   comprobar que el mismo SHA aprueba CI y queda asignado al dominio solo
   después del gate. No usar Force Promote para la demostración.
3. Mostrar la ejecución `smoke-production`, el SHA observado y su informe.
   Si falta la cabecera en una revisión anterior, no inventar su aprobación.
4. Para demostrar un fallo de CI, usar una rama/PR de prueba con una aserción
   fallida y no integrarla. Eso demuestra CI negativo, pero no por sí solo un
   bloqueo de promoción: este último necesita una prueba controlada aparte.
5. Ante una regresión, identificar el último deployment productivo saludable,
   usar **Instant Rollback** de Vercel si está disponible para ese deployment
   y volver a verificar las rutas. No cambia ni revierte la base de datos.
   No se ha ejecutado una reversión como parte de este ajuste.
6. Si el código anterior no es compatible con el esquema vigente, no revertir
   a ciegas: preparar una corrección compatible. No usar `migration down` o
   borrar datos para recuperar el frontend.

## Caché del catálogo público

- El store conserva la última lectura y su fecha en memoria. Montar otra vista,
  recuperar el foco o el temporizador de 60 s no repite la consulta si la última
  lectura exitosa tiene menos de 60 s. Las consultas simultáneas se comparten.
- Reintentar/actualizar explícitamente evita esa reutilización: usa `no-store`
  y un parámetro `refresh` que la API también trata como no cacheable.
- GET público exitoso sin Authorization/Cookie permite
  `Cache-Control: public, max-age=0, s-maxage=60`, con
  `Vary: Authorization, Cookie`. No se añade `stale-while-revalidate` para no
  ampliar más el periodo de datos antiguos.
- Consultas administrativas, escrituras, errores y lecturas forzadas mantienen
  `no-store`. No se comparten borradores con visitantes.
- Guardar actualiza la memoria del editor e invalida su fecha de lectura.
  **No purga la CDN global:** otros visitantes pueden recibir la respuesta
  anterior durante su TTL. El TTL de CDN y los 60 s de reutilización cliente
  se pueden acumular; no se promete propagación instantánea de mantenimiento.
  Si se requiere efecto inmediato global, hará falta invalidación explícita.

`npm run check` pasó con 122 pruebas Node, build y navegador simulado después
de este cambio; lint conserva advertencias anteriores. Las nuevas pruebas
verifican vencimiento, actualización forzada y separación público/administrativo.
No se cambió configuración remota ni se generó carga contra producción.
La caché compartida requiere un hosting que respete estas cabeceras:
**Vite local no proporciona una CDN**, por lo que k6 local no mide sus aciertos.
Tras desplegar se debe comprobar HIT/MISS/edad y el número de llamadas reales
a Supabase. Reducir consultas al origen no implica reducir el JSON que k6 recibe.

## Prueba de carga k6: catálogo público

El script [catalog.k6.js](../tests/load/catalog.k6.js) consulta **solo**
`GET /api/fauna`: 10 segundos hasta 1 usuario virtual, 30 segundos hasta 5
y 10 segundos hasta 0, con pausa de 1 segundo entre iteraciones.
No crea datos ni inicia sesión. No se ejecuta en `npm test`, `check` ni CI.

1. Comprobar `k6 version`.
2. Revisar qué servicios usa el backend: **localhost puede consultar Supabase
   de producción**. Las lecturas también consumen recursos.
3. Arrancar `npm run dev` y usar el puerto anunciado por Vite.
4. En otra terminal, desde la raíz del proyecto:

   ```powershell
   k6 run -e BASE_URL=http://localhost:5173 --summary-export="$env:TEMP/k6-catalog-summary.json" tests/load/catalog.k6.js
   ```

   En CMD, sustituir la opción de salida por
   `--summary-export="%TEMP%\k6-catalog-summary.json"`.

Sin configuración de servidor, `/api/fauna` puede devolver 503: el fallo no
debe ocultarse con un fallback de datos. Se bloquean redirecciones y destinos
remotos por defecto. Para un entorno remoto **previamente autorizado**, usar
su origen en `BASE_URL` y añadir `-e ALLOW_REMOTE=true`. Un preview puede seguir
apuntando a la base productiva; no habilitar esta opción sin comprobarlo.

Umbrales iniciales: errores HTTP < 1 %, p95 < 2000 ms y todas las comprobaciones
aprobadas (HTTP 200 y arrays `species`/`enclosures`). k6 devuelve un código
distinto de cero si incumple los umbrales. Son criterios iniciales, no un SLA.
El cuerpo vacío con ambos arrays se admite: no se fija un número de especies.

Para evidencia académica registrar fecha, commit y cambios locales, entorno,
dependencias reales/simuladas, etapas, peticiones, solicitudes/segundo, p95,
errores y resultado de los umbrales. Conservar el JSON fuera del repositorio
y resumir aquí la ejecución real. Cinco usuarios virtuales no equivalen a cinco
solicitudes/segundo ni acreditan 500 usuarios. Este script mide HTTP del catálogo,
no renderizado de React, medios, OAuth ni toda la base de datos.

Validación del script (22 de noviembre de 2026): ejecución local contra un
servidor **simulado**, sin Supabase, de las tres etapas completas: 116 peticiones,
0 % de errores HTTP y 100 % de comprobaciones aprobadas. Se verificó además
el rechazo de URL ausente/destino remoto y el fallo de umbrales ante HTML con
HTTP 200. Estos resultados comprueban el funcionamiento del script, **no la
capacidad del proyecto**. Son distintos de la ejecución del usuario descrita
a continuación.

### Perfil gradual de 50 usuarios

El perfil por defecto sigue siendo de 5 usuarios. Para probar hasta 50,
después de comprobar el entorno y sus servicios:

```powershell
k6 run -e BASE_URL=http://127.0.0.1:5173 -e LOAD_PROFILE=50 --summary-export="$env:TEMP/k6-catalog-50-summary.json" tests/load/catalog.k6.js
```

Etapas: 20 s hasta 10 usuarios, 30 s hasta 25, 30 s hasta 50,
60 s manteniendo 50 y 15 s hasta 0: **2 min 35 s**, más el cierre
de iteraciones pendientes. Se conserva la pausa de 1 s por iteración.
La aplicación debe seguir activa en otra terminal; puede iniciarse con
`npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`.

Ambos perfiles tienen parada automática si los errores HTTP alcanzan el 1 %
o el p95 alcanza 2000 ms, con evaluación de aborto diferida 30 s.
Se evalúan métricas acumuladas, no una ventana de degradación sostenida.
Las comprobaciones de estructura siguen siendo obligatorias al finalizar.
Esta protección no sustituye observar cuotas y recursos: localhost puede
consultar una base productiva.

El usuario aportó una captura del perfil de 50 contra su backend local
conectado al Supabase productivo: **4044 peticiones, 0 % de errores HTTP,
8088/8088 comprobaciones, p95 de 424,06 ms y 577 MB recibidos**, en 2 min 35,6 s.
Los umbrales se aprobaron en esa ejecución. No se repitió desde el agente;
falta asociar el JSON original, fecha y SHA exacto para una reproducción completa.
No demuestra capacidad de producción de Vercel ni descarga visual de imágenes.

## Recomendaciones de PageSpeed: semántica y descubrimiento

Se corrigieron grupos de listas descriptivas en experiencias, valores y pie:
los bloques decorativos pertenecen al término (`dt`) y el enlace de ubicación
al contenido descriptivo (`dd`), sin cambiar el diseño ni las funciones.

`public/llms.txt` contiene un H1, resumen y enlaces al contenido público.
No publica datos privados ni concede permisos de entrenamiento. Las rutas
`/.well-known/ard.json` y `/.well-known/ai-catalog.json` no contienen recursos:
ahora responden 404 en desarrollo/vista previa y quedan fuera del fallback
SPA en Vercel. No se crea un manifiesto ficticio para un sitio sin agentes
MCP/A2A/WebMCP. Según la
[documentación de Lighthouse](https://developer.chrome.com/docs/lighthouse/agentic-browsing/ard),
la ausencia de manifiesto no anunciado es **no aplicable**, no un fallo.

Verificación local dirigida con **Lighthouse 13.6.0**, sobre build de producción
y con conexiones HTTPS externas bloqueadas:

| Auditoría | Resultado |
|---|---|
| `definition-list` | Aprobada (1) |
| `dlitem` | Aprobada (1) |
| `llms-txt` | Aprobada (1) |
| `ard-schema` | No aplicable |

Se añadió también `public/robots.txt` y se excluyó esa ruta del fallback SPA.
Permite rastrear el contenido público y solicita no rastrear `/administracion`
ni `/api/`; estas directivas no son un control de acceso. No se anuncia un
sitemap inexistente. La categoría **SEO de Lighthouse 13.6.0 obtuvo 100/100**
en la vista previa local del build, con `robots-txt` aprobado y sin errores
en su tabla. Las conexiones HTTPS externas se bloquearon durante la medición;
no es un resultado de PageSpeed sobre producción ni garantía de posicionamiento.

También se ejecutaron las reglas `definition-list` y `dlitem` de axe-core
4.14.0 en 390 y 1440 px, sin infracciones. Los informes se conservaron solo
en temporales fuera del repositorio. `npm run check` aprobó 127 pruebas,
build y navegador; conserva advertencias de lint anteriores.

Esta revisión no es una auditoría completa de accesibilidad, rendimiento ni
Core Web Vitals. No promete un 100 o 4/4 de PageSpeed. Tras publicar, repetir
la medición en el dominio para verificar el comportamiento real del hosting.

## PageSpeed: carga inicial y redistribución forzada

- Inter latina se precarga desde el HTML con `as="font"` y CORS anónimo,
  conservando `font-display: swap`. Vite genera la misma URL con hash que usa
  el CSS. Se verificó en navegador el build: una sola descarga de la fuente,
  iniciada por el enlace de precarga, sin duplicarla ni copiar el archivo.
- La barra de navegación observa un marcador de 12 px con IntersectionObserver
  en lugar de consultar `window.scrollY` al montar. La traza local identificó
  esa lectura como origen de la redistribución forzada.
- Las entradas animadas de Home y vistas públicas usan la geometría proporcionada
  por IntersectionObserver, no mediciones síncronas durante el montaje.
- El carrusel mide el ancho de su copia con ResizeObserver y no mantiene el
  ciclo `requestAnimationFrame` activo fuera de pantalla, en pestaña oculta
  o con movimiento reducido.

Con Lighthouse 13.6.0, build local y perfil desktop, las auditorías
`forced-reflow-insight` y `font-display-insight` aprobaron tras estos cambios.
En la traza previa a corregir la barra se observó una redistribución de unos
136 ms; en la posterior no aparecieron fuentes de redistribución forzada.
No es una comparación controlada de LCP productivo ni una garantía por dispositivo.

**Pendiente intencional:** el CSS esencial sigue bloqueando el renderizado y
queda una cadena HTML → JS/CSS. La fuente ya no depende de descubrir primero
el CSS. No se utiliza carga asíncrona de estilos que muestre contenido sin
formato, ni se promete desaparecer todos los avisos. Cualquier extracción de
CSS crítico requiere medir primero el beneficio y validar todas las rutas.

`npm run check` aprobó **128 pruebas**, build y navegador, incluyendo la
transparencia de portada/fondo sólido al desplazarse y las interacciones del
carrusel. No se generó carga ni se cambiaron servicios de producción.

## Resultados y pendientes

En la revisión de `8fcccf1`, `npm run check` aprobó **118 pruebas Node** y los
flujos de navegador; se observaron checks aprobados de validación, Vercel,
Supabase y Workers. Es una evidencia fechada, no un resultado garantizado para
commits posteriores. La verificación de esta actualización se registra a continuación.

Verificación de esta actualización documental (22 de noviembre de 2026):
`npm run check` pasó con **120 pruebas Node** y los flujos de navegador.
Se comprobaron **158 enlaces relativos** y se renderizaron **20 diagramas
Mermaid** con Mermaid CLI. Los archivos renderizados se guardaron únicamente
en un directorio temporal, sin añadir dependencias ni artefactos al proyecto.
La ejecución local no equivale a una nueva ejecución de CI remoto.

Los avisos de lint no equivalen a errores. Los checks antiguos fallidos
permanecen como historial. Un preview de Vercel puede crearse en paralelo a CI;
`Ready` de un despliegue no prueba que los tests pasaron.

La ejecución k6 local reportada no acredita carga del despliegue productivo.
Las auditorías Lighthouse/axe dirigidas anteriores no acreditan evaluación
completa de accesibilidad o rendimiento. No hay SLA, cobertura porcentual completa,
entrega de correo ni aceptación institucional acreditados aquí. No se modifica
configuración o código productivo para convertir pendientes en resultados.
