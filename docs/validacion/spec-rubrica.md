# Especificación de validación aislada para La Totorilla

## Alcance

Validar los criterios 4, 6, 8 y 9 y reforzar evidencia automatizada, sin cambiar contratos HTTP, datos, políticas, despliegue ni comportamiento del sitio. Los criterios 13 (k6) y 15 (informe final) quedan excluidos.

| ID | Criterio | Aceptación observable |
| --- | --- | --- |
| RV-04 | SDD | Registrar esta especificación antes del cambio. Una implementación posterior enlaza requisito, prueba y resultado y permite reconstruir ese orden en Git. |
| RV-06 | E2E | Un navegador abre una ficha pública en la interfaz real. La petición cruza el backend real y lee un catálogo sembrado en PostgreSQL local aislado; los borradores no se muestran en la consulta pública. Documentar qué integraciones no se ejercitan. |
| RV-08 | Escalabilidad frontend/backend | Verificar presupuesto de JavaScript de la entrada y separación del código de rutas en el build; registrar resultados reproducibles y sus límites. No traducir esos resultados en concurrencia demostrada. |
| RV-09 | Escalabilidad de datos | Sembrar dos volúmenes sintéticos distintos en PostgreSQL local, registrar planes de consulta y obtener tiempos observados. Confirmar que una búsqueda crítica puede usar el índice existente, sin ejecutar migraciones remotas ni afirmar capacidad productiva. |

## Condiciones

No usar credenciales, datos ni conexiones de producción. No desplegar. Las mediciones de laboratorio no garantizan latencia ni capacidad en producción. Cualquier hallazgo que requiera cambios operativos se documenta sin aplicarlos.

## Incremento SDD: RF20 y autorización del personal

**Línea base:** `0d18958` (main). **Motivo:** RF20 aún remite a una prueba
SQL manual cuyo fixture de personal antecede a la jerarquía vigente.
El incremento aporta una prueba repetible, no una nueva función de negocio.

| Criterio | Dado / cuando / entonces |
|---|---|
| RF20-CA1 | Dada una hoja sintética, el rol público sin sesión no tiene permiso de lectura y una sesión sin membresía administrativa no recibe esa fila. Un colaborador tampoco la recibe. |
| RF20-CA2 | Dada la misma hoja, el Administrador General y el Administrador del Zoológico pueden leerla. El acceso se comprueba contra PostgreSQL, no solo con la visibilidad de la bandeja. |
| RF20-CA3 | El rol de servicio de la aplicación conserva la hoja original: no puede modificarla ni borrarla. Se conserva la comprobación de idempotencia existente. |
| RF20-CA4 | El contrato SQL de `manage_staff` reserva la ejecución al rol del servidor; los roles de cliente no tienen ese permiso. La autorización de negocio conserva los niveles definidos en RF27–RF30. |

**Diseño.** HU14 → RF20 → AC01 (seguridad) y AC06 (integridad).
Se mantiene ADR-004: React presenta la bandeja, las políticas de fila y los
permisos en Supabase PostgreSQL controlan el acceso; el backend Node sigue
gestionando personal mediante el RPC existente. Se adapta la suite SQL
existente: una cuenta de cada perfil con datos sintéticos; el General se
prepara antes de la migración jerárquica y los dos roles inferiores se
preparan con invitaciones e identidades de prueba. Se ejecutan las migraciones
reales necesarias en PGlite, que el proyecto ya usa. El arnés solo provee los
objetos mínimos de plataforma, no sustituye las políticas ni las funciones
del repositorio. No llama a una instancia remota, no usa datos reales y no
verifica OAuth, PostgREST ni el despliegue de producción.

**Tareas y orden.**
1. Registrar especificación, aceptación y diseño en este commit.
2. Automatizar la suite SQL y comprobar RF20-CA1–CA4; conservar los demás
   controles de regresión de la suite.
3. Cambiar código de aplicación o esquema solo si la prueba demuestra un
   incumplimiento del comportamiento especificado.
4. Ejecutar pruebas unitarias, integración, arquitectura, SQL, build y lint;
   enlazar aceptación, código, prueba y resultado en la matriz existente.
5. Abrir el PR con el orden de commits y comprobar la integración continua.
   Verificar la vista previa si el flujo existente la genera; no fusionar ni
   desplegar a producción.

## Incremento SDD: criterio 5, pruebas unitarias e integración

**Base:** `5384946`, incluyendo RF20. El workflow ejecuta Node y navegador;
Jest mide solo dos suites de dominio y no cubre el conjunto Node. Ya existen
pruebas unitarias de reglas y casos de uso, integración HTTP y SQL, controles
de arquitectura y recorridos E2E; no se eliminarán ni se contarán dos veces.

| Aceptación | Evidencia exigida |
|---|---|
| C5-CA1 | Ampliar reglas críticas y límites reales de fauna/recintos, documentos, reclamaciones, tarifas, personal/auth y Nosotros. Reusar los casos existentes; documentar cuáles ya estaban cubiertos. |
| C5-CA2 | Ejercitar el router, controladores y casos de uso de las siete rutas con dobles en los límites externos. Afirmar estado y contrato y, donde proceda, efectos, errores y permisos. Distinguir estos tests de un despliegue real. |
| C5-CA3 | Conservar RF20 y añadir evidencia SQL de catálogo/recintos y su visibilidad en PGlite, con migraciones reales e identidades/datos sintéticos; sin escrituras ni credenciales remotas. |
| C5-CA4 | Medir por separado Node y Jest, con inventario explícito y ficheros no ejecutados incluidos en el alcance medible. Publicar JSON/HTML/LCOV y resumen terminal. No sumar ni promediar porcentajes. |
| C5-CA5 | Mantener el job `validate`, ejecutar ambas suites y publicar artefactos. Metas: 80/80/80/75 (sentencias/funciones/líneas/ramas). Si la evidencia no permite alcanzarlas, fijar un piso antirregresión por instrumento y explicar la diferencia. |
| C5-CA6 | Registrar base y resultado con el mismo alcance; enlazar HU, RF, atributos de calidad, aceptación, código y pruebas. Abrir PR, verificar CI y no fusionar. |

**Diseño.** Mantener la tarea en los límites existentes: dominio y aplicación
en pruebas aisladas; router real, adaptadores externos simulados en integración
HTTP; PostgreSQL embebido para migraciones reales. Jest conserva su alcance
actual comparable de servidor y shared. Node se medirá independientemente con
cobertura V8 y un inventario de código explícito, distinguiendo los módulos
frontend cargados desde URL sintética y el navegador sin instrumentar. Ningún
objetivo de cobertura se traduce en excluir módulos con baja cobertura.

**Orden de trabajo.** (1) Registrar este plan; (2) extender suites específicas
y verificar cambios de aplicación solo ante un defecto probado; (3) añadir
reportes y umbrales; (4) integrar CI conservando nombre de job; (5) documentar
los resultados y trazabilidad; (6) publicar y revisar los checks.

## Incremento SDD: criterio 6, pruebas End to End

**Alcance.** Presentar resultados individuales reproducibles desde la interfaz real. No se autoriza ejecutar escrituras, pruebas de permisos ni formularios en producción. El smoke de producción existente tiene otro alcance y no es evidencia de estas operaciones.

| ID | Criterio de aceptación |
| --- | --- |
| C6-CA1 | Un visitante navega desde el inicio, busca, usa el croquis y sus controles de zoom, abre una ficha publicada y no encuentra borradores. Tarifas y equipo reflejan los datos de prueba. |
| C6-CA2 | Mesa de Partes confirma y guarda solicitudes con y sin PDF. Libro de Reclamaciones emite constancia, valida entradas y conserva un solo registro frente a una repetición del mismo envío. Un fallo simulado de red permite recuperar los datos. |
| C6-CA3 | El panel distingue cuatro contextos de acceso. Los actores permitidos gestionan catálogo, tarifas y equipo; los datos modificados sobreviven a una recarga y, si son públicos, se reflejan en la vista pública. |
| C6-CA4 | La bandeja autorizada muestra los registros sintéticos ingresados en los formularios públicos; se comprueban invitación, revocación y fin de la sesión local. Las reglas de autorización SQL de RF20 siguen pasando en su propia suite. |
| C6-CA5 | Chromium en escritorio y móvil. Informes HTML/JSON/JUnit, capturas de los recorridos y trazas en fallo. Los escenarios obligatorios bloquean `validate` al fallar; se conservan las suites y umbrales del criterio 5. |

**Diseño.** Playwright Test es el orquestador para aislar casos, producir informes verificables y evitar que un fallo esconda los siguientes. Reutilizar Vite, la API Node y migraciones SQL con PGlite. El adaptador de protocolo hacia PostgreSQL, el proveedor de identidad y el almacenamiento de prueba no equivalen a Supabase Auth, PostgREST o Storage desplegados; mantener una clasificación independiente para cada caso con sustituciones. Si el motor de base de datos se usa, comprobar las filas además de la pantalla. Si la ruta remota es sustituida, no calificarla como comprobación de la API productiva. No habilitar correo real ni OAuth de Google. Bloquear red no local y evitar .env, credenciales productivas y archivos reales. Chromium es la puerta inicial; otros motores son complementarios y se informan solo si se ejecutan. No confundir viewport móvil con un dispositivo físico.

**Tareas.**

1. Inventariar scripts y evidencia previa; correr las suites de la revisión de partida.
2. Crear el entorno aislado y parametrizar Playwright con perfiles de escritorio y móvil; acotar los datos y conexiones por prueba.
3. Implementar y verificar recorridos públicos y administrativos según las capacidades que sí existan; documentar las verificaciones restantes.
4. Publicar artefactos en el job existente y revisar el PR sin fusionar.
5. Actualizar la matriz y registrar resultados observados, incluyendo fallos, omisiones y límites de la evidencia.

## Incremento SDD: criterio 7, Interfaz y experiencia de usuario

**Base y alcance.** Revisar AC04/EQ-04 sobre la rama principal con la suite E2E de criterio 6 ya integrada. Conservar la identidad de La Totorilla, todo su contenido y la arquitectura. No probar escrituras en producción, usar datos/credenciales de prueba y corregir solo defectos respaldados por la línea base. No equiparar navegador emulado con personas ni auditoría automatizada con conformidad WCAG 2.2 AA.

| ID | Aceptación observable |
| --- | --- |
| C7-CA1 | Las rutas de visita, croquis, ficha, formularios y estados clave del panel no producen scroll horizontal de página ni controles inaccesibles en 320, 390, 430, 768, 1024, 1280, 1440 y 1920 px. El scroll interno deliberado del croquis permanece. |
| C7-CA2 | En los estados auditados, axe evalúa WCAG hasta 2.2 AA y el navegador verifica teclado, salto a contenido, foco, nombres y estados textuales, al menos en recorridos representativos; las correcciones tienen pruebas antes/después. Los criterios manuales conservan alcance explícito. |
| C7-CA3 | Lighthouse medido tres veces por página/perfil comparable, publica medianas de accesibilidad, rendimiento, buenas prácticas y SEO. Meta inicial 90; resultados inferiores se explican. No bloquear por la variabilidad de laboratorio, ni identificar TBT como INP de campo. |
| C7-CA4 | La evaluación exploratoria de 10 personas tiene guion, tareas, plantilla anónima, SUS validado en español y cálculo reproducible. Éxito sin ayuda ≥90%, 0 bloqueantes y SUS promedio ≥80 son metas, no resultados. Participantes y registro reales pendientes hasta reclutamiento consentido. |
| C7-CA5 | `validate` mantiene las suites y umbrales previos; añade regresión de UI/UX, informes y evidencias reproducibles, sin fusionar ni promover cambios a producción. |

**Diseño y tareas.** (1) Medir la revisión base con navegador local y perfiles definidos, reutilizando datos y sesión sintéticos del criterio 6; (2) priorizar hallazgos reproducibles de accesibilidad, reflujo y legibilidad; (3) hacer cambios acotados de presentación y verificar que no hayan roto los recorridos; (4) repetir medición comparable y recopilar capturas e informes; (5) versionar el protocolo y automatizar las regresiones estables; (6) actualizar trazabilidad y documentar limitaciones sin declarar prueba humana o certificación.

## Criterio 8: escalabilidad del frontend y backend

**Objetivo.** Verificar AC02/EQ-02 y AC05/EQ-05 en la revisión posterior al criterio 7, sin confundir rendimiento del navegador con capacidad de producción. Mantener arquitectura, identidad visual, funcionalidades y servicios actuales.

| Aceptación | Contrato verificable |
| --- | --- |
| C8-CA1 | Conservar los límites de JS gzip (entrada 110 KiB, Inicio 125 KiB), medir también CSS y Explorar, comprobar carga diferida y ausencia del panel en la navegación pública. |
| C8-CA2 | Comparar Lighthouse de laboratorio en condiciones iguales y registrar el costo de medios iniciales. Separar LCP/CLS/TBT de INP real. Solo cambiar recursos con costo demostrado y preservar controles, rotación y diseño. |
| C8-CA3 | Probar 50, 250, 500 y 1000 registros sintéticos en Chromium móvil, midiendo búsqueda, filtro de recintos, ficha, nodos, peticiones y latencias. Si el DOM crece sin límite y penaliza la interacción, acotar tarjetas visibles sin recortar la búsqueda ni modificar datos productivos. |
| C8-CA4 | Medir el router y controladores reales con dependencias inyectadas, consultas simultáneas, distintos permisos y fallos externos acotados. Distinguir directas al origen de elegibilidad de caché, sin equiparar un doble con Supabase desplegado. |
| C8-CA5 | Diseñar etapas de 50/100/250/500/1000/1500/2000 VU, p95 <2000 ms, errores técnicos <1 % y checks >99 %. Ejecutar aquí solo concurrencia controlada local. EQ-05 en staging y campaña k6 corresponden al criterio 13; 2000 es exploratorio. |
| C8-CA6 | Mantener `validate`, suites/regresiones previas, evidencias JSON/HTML y trazabilidad; observar Vercel solo con autorización de lectura. No cambiar configuración ni desplegar a producción. |

**Diseño y tareas, en orden:** (1) guardar línea base con build Vite, navegador y fixture local; (2) probar si la segunda imagen del carrusel se descarga incluso con movimiento reducido y revisar CSS/JS estáticos; (3) instrumentar el directorio y verificar que se mantengan acceso a todos los resultados, filtro y navegación; (4) aislar el backend HTTP en loopback y preparar la matriz de perfiles k6 sin ejecutarlos fuera del laboratorio; (5) añadir controles rápidos al CI, contrastar antes/después y registrar telemetría y límites disponibles. Los umbrales de campo permanecen en AC02 y AC05. Si una métrica local se degrada, se reporta aunque no bloquee CI.

## Criterio 9: escalabilidad de base de datos

**Objetivo.** Validar crecimiento de PostgreSQL con las migraciones y roles reales, sin modificar Supabase alojado ni exponer contenido privado. Relaciona AC01/EQ-01 (RLS), AC02/EQ-02 (coste de lectura, no métricas del navegador), AC05/EQ-05 (crecimiento SQL, no VU), AC06/EQ-06 (integridad y concurrencia).

| Aceptación | Contrato verificable |
| --- | --- |
| C9-CA1 | Reconciliar historial y catálogo efectivo de Supabase, Advisor y métricas agregadas de solo lectura; no recuperar filas privadas, texto SQL, credenciales ni usuarios reales. Documentar lo no accesible. |
| C9-CA2 | Reutilizar todas las migraciones versionadas y el fixture jerárquico. Medir 1k/5k/10k/25k/50k/100k cuando lo permita la entidad; conservar límite de 999 recintos y cuotas/triggers/políticas. Separar tiempo de semilla, tamaños, proyecciones, planes y recursos. |
| C9-CA3 | Comparar primera/intermedia/profunda, OFFSET y cursor equivalente, conteo y proyecciones; comprobar integridad del recorrido con fechas repetidas en snapshot fijo. No cambiar contratos UI/API por una comparación teórica. |
| C9-CA4 | Calentar y medir planes reales sin forzar tipo de escaneo. Capturar bytes, bloques, filas, índices, p50 y p95 donde haya suficientes muestras. Referencias iniciales en laboratorio: p95 ≤100 ms paginadas, ≤200 ms consultas críticas; no un SLA ni bloqueo CI. |
| C9-CA5 | Validar roles y preservación de restricciones. Si el entorno permite PostgreSQL nativo, usar sesiones independientes para observar bloqueos y resultados de cuota, idempotencia, catálogo y personal. Si no, declarar el alcance de instancia única. |
| C9-CA6 | Aceptar cambios efectivos solo si el plan a volumen razonable y sus costes sustentan el beneficio; no suprimir índices, ni aplicar DDL remoto. CI mantiene `validate` y suites previas, publica JSON/CSV/planes de muestra. |

**Diseño y tareas.** Registrar la línea base legada y revisar repositorios. Crear fixture reproducible con estados y fechas repetidos y scopes explícitos; usar semillas internas de prueba, no datos remotos. Ejecutar pares comparables de SQL bajo los roles correspondientes y medir la alternativa de índice para una consulta existente solo si el plan lo justifica. Evaluar por separado la cola de correo, bandejas, RPC de catálogo y auditoría. Integrar controles deterministas, registrar límites de staging/producción, justificar decisiones y entregar PR sin fusionar.

## Criterio 10: configuración de dominio, DNS y CDN

**Objetivo.** Acreditar con lecturas verificables el dominio y alojamiento realmente utilizados, sin modificar DNS, seguridad, despliegues, contratos ni proveedores. Separar el plano DNS (Cloudflare) del plano de entrega HTTP (Vercel) si la evidencia lo confirma.

| Aceptación | Contrato verificable |
| --- | --- |
| C10-CA1 | Inventariar dominios/configuración autorizada y contrastar la delegación, registros web y TTL con al menos tres resolutores públicos cuando estén disponibles. Registrar DNSSEC/CAA y distinguir ausencia de error. |
| C10-CA2 | Las cuatro variantes raíz/www y HTTP/HTTPS convergen en HTTPS del host principal; conservar ruta y consulta de prueba, sin bucles. Verificar rutas internas, ficha pública conocida y un destino QR acreditado según su alcance. |
| C10-CA3 | Validar cadena y nombre TLS de ambos hosts mediante conexión real, registrar vigencias y cabeceras sin activar políticas nuevas. Hacer verificación de navegador público por separado, sin credenciales ni escrituras. |
| C10-CA4 | Obtener un JS, un CSS y una imagen referenciados por el HTML publicado. Corroborar identidad de CDN, estados, tipos, encabezados y tamaños sin forzar aciertos o invalidaciones. No inferir cobertura multirregional a partir de nombres del borde. |
| C10-CA5 | Automatizar solo GET/lecturas acotadas, con plazos, destinos fijos, pruebas unitarias sin red y resultados JSON/Markdown. Extender smoke posterior al despliegue preservando `validate` y el smoke existente; resolver transitorios como evidencia parcial. |

**Diseño y tareas:** (1) baseline y configuración de solo lectura; (2) rutas HTTPS y DNS públicos; (3) certificado y entrega en un solo punto de observación; (4) pruebas de navegación/canónicas sin inicio de sesión; (5) controles deterministas, artefacto y documentación. La evidencia HTTP no reemplaza auditoría de caché del criterio 11. No publicar identificadores de sesión, cookies, credenciales, ni hacer pruebas de carga.

## Criterio 11: implementación de caché

**Objetivo.** Medir y preservar la caché pública del catálogo sin servir respuestas privadas o deshacer actualizaciones recientes. Separar memoria de pestaña, navegador, Vercel CDN, origen y Storage. Cloudflare sigue siendo DNS-only; no se introduce infraestructura.

| Aceptación | Contrato verificable |
| --- | --- |
| C11-CA1 | TTL de memoria de 60 s; deduplicación simultánea, foco/intervalo, actualización explícita y error/recuperación con reloj controlado. Una lectura anterior no reemplaza un resultado confirmado más nuevo. |
| C11-CA2 | Guardado exitoso publica solo registros publicados en la pestaña. Una lectura automática no puede volver inmediatamente al snapshot antiguo de la CDN; una actualización pedida por el usuario no debe quedar absorbida por una lectura normal en curso. Conserva errores y fallback diferenciados. |
| C11-CA3 | GET de fauna público y elegible como única API compartida; `no-store` para administración, cookies/autorización, refresh, escrituras, entradas fallidas y resto del router. Comprobar claves, aislamiento y contratos sin cambiar RLS. |
| C11-CA4 | Verificar recursos realmente publicados (HTML, JS/CSS/fuente versionados, imágenes y Storage). Medios de fauna usan rutas únicas, no reescritura; descargas privadas no pasan a caché compartida de la aplicación. |
| C11-CA5 | Medir 10/50/100 lecturas normales, frescas, tras expiración y actualización en bucle local, con p50/p95/p99, origen, repositorio y HIT. Meta ≥80 % solo para clave repetida controlada. |
| C11-CA6 | Diagnóstico real de CDN exclusivamente con GET públicos limitados y una variante refresh fija. Sin purga ni escritura de producción. Publicar JSON/CSV/Markdown, pruebas deterministas y evidencia; conservar `validate`. |

**Orden de trabajo:** inspeccionar y capturar línea de base; ensayar carreras y contrato HTTP; corregir únicamente los comportamientos demostrados; medir capas y explicar presupuesto de frescura para un cliente activo. Priorizar coherencia sin invalidaciones remotas ni cambios de proveedor. Los destinos versionados son la política para recursos de un año; no se promueve HTML ni rutas públicas estables a ese TTL.

## Criterio 13: pruebas de carga con k6

**Objetivo:** contrastar AC05/EQ-05 con p95 <2000 ms, error técnico <1 % y checks >99 % en 500 VU sostenidos, en laboratorio. Perfiles hasta 2000 VU son exploratorios y solo se ejecutan tras aprobar el nivel anterior y verificar recursos. No se prueba capacidad de Vercel, Cloudflare ni Supabase alojados.

| Aceptación | Contrato verificable |
| --- | --- |
| C13-CA1 | Destino exclusivo: servidor efímero del repositorio en 127.0.0.1 y handshake sintético. Sin destino configurable externo ni redirects, credenciales, proxy externo ni servicios productivos; fijar presupuestos de tiempo, solicitudes y bytes. |
| C13-CA2 | Reutilizar build React y backend real con datos sintéticos/migraciones; distinguir HTML HTTP de renderizado y caché modelada de CDN. Los caminos canónico y refresh se miden por separado; las escrituras, si se prueban, van en una campaña aislada y acotada. |
| C13-CA3 | Smoke, baseline, load, stress, spike y soak; rampas y mesetas con fase etiquetada. Conservar planes del C8 e indicar perfiles cortos de exploración separados. Umbrales por fase y controles de aborto después del calentamiento. |
| C13-CA4 | Ejecutar k6 real y escalar solo tras comprobar las métricas y recursos del nivel anterior. Conservar fallos, recuperación, consumo y máximo VU observado vs. aprobado/sostenido. No sustituir una ausencia de medición por estimación. |
| C13-CA5 | Reportar percentiles directos por grupo, errores, VU/tiempo, invocaciones al origen y uso de recursos; salida JSON/CSV/MD/HTML y tablas. CI solo smoke y `validate` intacto. |

Línea base de comparación: C8 HTTP Node local con dependencias inyectadas, C9 pruebas SQL de escala en PGlite y concurrencia nativa, C11 medida de caché aislada y HIT público puntual. No son mediciones k6 equivalentes. Metodología: iniciar el laboratorio y verificar conectividad/aislamiento por corrida, medir con rutas fijas, y cerrar el entorno al terminar. El driver, origen y generador pueden compartir la misma máquina: reportar ese límite y cualquier falta de telemetría por componente.
