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
