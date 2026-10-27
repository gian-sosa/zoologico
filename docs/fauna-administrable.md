# Gestor de fauna y mapa minimalista

## Estado de la entrega

Implementación y pruebas locales completadas, incluidas las correcciones del panel interrumpido. **El 27 de octubre de 2026 se aplicaron las dos migraciones por MCP al proyecto Supabase `tmghqycqicfzsxlercae`, con autorización del usuario. La base de datos ya admite guardado real. No se ha desplegado la aplicación.**

La comprobación del entorno local encontró ausentes las variables privadas de servidor `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. Esto afecta solo a la API local. **El usuario confirmó que ambas ya están configuradas en Vercel.** En la web publicada, `/api/fauna` y `/api/fauna-media` responden 404: falta desplegar las nuevas API junto con esta versión de la aplicación, no duplicar las variables en Vercel. No se han solicitado ni impreso claves. Los errores de permisos, conexión o API se muestran por separado con una acción de reintento.

El mapa usa senderos SVG y números dinámicos, sin fotos en el plano. Conserva exactamente las coordenadas de los 56 puntos conocidos. Hay 57 recintos registrados; el número 60 aparece solo en el directorio porque el croquis original no aporta una posición. No se inventa esa ubicación. El archivo original `public/maps.png` se conserva como referencia.

## Qué administra el personal autorizado

En **Panel → Fauna**:

- Crear, editar, publicar, archivar o eliminar fichas con confirmación escrita.
- Nombre común/científico, nombres alternativos, descripción, identificación pendiente y conservación.
- Imagen principal, texto alternativo, galería ordenable, pies de imagen y audio opcional.
- Previsualización de la ficha con sus cambios sin guardar, galería, estado, audio y cuestionario. Usa el mismo componente que la página pública y nunca publica automáticamente. Escape o «Volver al editor» conservan los campos.
- Datos clave, hábitat, alimentación, curiosidades y cuestionario completo.
- Entre 2 y 6 opciones por pregunta, una respuesta correcta y explicación; añadir, quitar y reordenar preguntas.
- Estado de visita y aviso público.
- Asignar una especie a varios recintos y varias especies al mismo recinto.
- Crear/editar/eliminar recintos, cambiar número, nombre y mantenimiento. Ubicación editable con coordenadas o selección sobre el esquema.

Las URL de fichas existentes permanecen inmutables para evitar romper QR por cambiar un nombre. Archivar retira una ficha del catálogo público, pero permite recuperarla en el panel; eliminar la borra junto con sus asignaciones. En ambos casos su URL deja de mostrar el contenido educativo. Cambiar solamente su disponibilidad no la retira.

Las escrituras se confirman antes de anunciar éxito. Los conflictos de versión mantienen los campos del editor: cancelar, actualizar el catálogo y volver a editar la versión reciente. Mientras hay cambios se bloquean los otros tabs del panel; al cancelar o recargar se avisa sobre cambios sin guardar. No hay autoguardado ni recuperación de campos no guardados después de navegar a otra ruta.

Los editores enfocan su título al abrirse y mantienen las acciones accesibles en una barra durante el desplazamiento. Los errores de validación propios del editor reciben foco. La eliminación usa un diálogo nativo con confirmación escrita: no permite interactuar con la lista de fondo y devuelve el foco al botón que lo abrió al cancelar. Los mensajes de guardado/eliminación confirmados reciben foco al volver a la lista.

Las coordenadas vacías no se convierten en cero; se validan número, rango y valores decimales antes de guardar. Si falla una carga de archivo, permanece la referencia anterior y es posible reintentar; se bloquean el guardado y la edición mientras haya cargas pendientes. Las etiquetas de campos están separadas de sus controles para que el texto escrito no forme parte de su nombre accesible.

## Colores y disponibilidad

El usuario confirmó la importación inicial de **todas las especies como disponibles**.

| Estado | Apariencia y regla |
| --- | --- |
| Disponible | Borde verde si la especie está disponible y tiene al menos un recinto abierto. |
| Temporalmente no disponible | Borde ámbar si se marca no disponible, o no tiene recinto asignado. El aviso público no debe contener diagnósticos privados. |
| Mantenimiento | Borde rojo si todos sus recintos asignados están en mantenimiento. Si queda otro abierto y la especie está disponible, permanece verde y se señala el recinto cerrado. |
| Sin verificar | Borde neutro y aviso cuando no se puede comprobar el catálogo. No se anuncia verde ante una lectura fallida. |

Los números muestran el estado de su recinto; en un recinto compartido abierto basta una especie disponible para indicar verde. Las fichas muestran el estado de cada especie. La leyenda acompaña el mapa y cada indicador incluye texto.

La pestaña que guarda se actualiza inmediatamente. Otros visitantes consultan al abrir la ruta, recuperar el foco o cada 60 segundos mientras la página correspondiente está montada. No se implementa Realtime. Se descarga el esquema como SVG con números y estados actuales, no como copia del PNG anterior.

## Persistencia y seguridad

Tablas nuevas:

- `public.zoo_species`: ficha educativa JSONB, publicación, disponibilidad, aviso y versión.
- `public.zoo_enclosures`: número único, coordenadas, nombre, mantenimiento y versión.
- `public.zoo_species_enclosures`: relaciones con claves foráneas e índices.
- `private.zoo_catalog_audit`: actor y valores anteriores/posteriores, incluidas las asignaciones.

Todas tienen RLS y privilegios mínimos. `anon` y `authenticated` solo leen datos públicos; no tienen escrituras directas ni ejecución de RPC privilegiados, aunque un visitante tenga sesión anónima. Los borradores y archivados no se entregan al visitante. La auditoría es privada.

`api/fauna.mjs` verifica el token con Auth, rechaza sesiones anónimas, verifica dominio institucional y membresía explícita en `photo_admins`. Solo después usa el RPC restringido a `service_role`. Las funciones son `SECURITY INVOKER`, con `search_path` vacío. Cada cambio de ficha, asignaciones y auditoría se ejecuta en una transacción con versión optimista. Un recinto con especies asignadas no puede eliminarse por accidente.

`api/fauna-media.mjs` procesa imágenes con Sharp y nombres UUID. El cliente acepta originales raster de hasta 10 MB y los convierte a WebP de hasta 300 KB; el servidor vuelve a decodificar/recodificar. Audio MP3/OGG/WAV de hasta 3 MB, comprobado por firma: no es un servicio de análisis antimalware ni transcodificación de audio.

El bucket nuevo `species-media` es **público para recursos educativos**, incluidos archivos subidos antes de publicar una ficha. No debe contener documentos, fotos privadas, datos personales o veterinarios. No modifica los buckets privados existentes. Al quitar una imagen o eliminar una ficha se elimina su referencia, no se borran automáticamente objetos compartidos o históricos. La limpieza de recursos huérfanos queda fuera de esta entrega.

## Activación remota realizada y conexión de la aplicación

Migraciones aplicadas por MCP. Los nombres locales se alinearon con las versiones que registró Supabase (sin cambiar su contenido):

1. `supabase/migrations/20261027200802_fauna_cms.sql`: tablas, permisos, RPC y bucket.
2. `supabase/migrations/20261027200815_fauna_initial_catalog.sql`: importación de las 57 fichas y 57 recintos originales, relaciones y coordenadas.

**No volver a aplicarlas al proyecto activado.** El historial remoto ya incluye ambas. Las versiones previas de los archivos preparados (`20261027145527` y `20261027150234`) no son migraciones adicionales.

Comprobaciones remotas completadas:

- 57 fichas publicadas/disponibles, 57 recintos y 71 asignaciones. Coordenadas y relaciones comparadas con el catálogo local; el recinto 60 continúa sin punto.
- `supabase/tests/fauna_security.sql` ejecutado contra el proyecto, con rollback de sus fixtures: público y autenticados no tienen escrituras directas ni RPC privilegiados; los borradores y la auditoría son privados.
- Guardado real por RPC bajo `service_role`: creación de un borrador técnico, actualización de versión 1 a 2, lectura en llamadas separadas y eliminación del borrador. Se conservaron sus tres entradas de auditoría. No se publicó ni se dejó una ficha de prueba.
- RLS activo en las cuatro tablas nuevas, funciones `SECURITY INVOKER` y permisos de ejecución solo para servidor.
- Data API público comprobado por HTTP: tablas legibles con conteos 57/57/71 y RPC privilegiado rechazado con `42501`. La clave pública usada para la comprobación no se imprimió ni se guardó en el repositorio.
- Conteos de tarifas, fotos, documentos, reclamaciones y administradores existentes sin cambios; los dos buckets previos siguen privados.

Para usarlo desde el panel:

1. En Vercel, ambas variables ya están configuradas según confirmación del usuario. Solo para pruebas locales contra la base remota: configurar en `.env.local` no versionado `SUPABASE_URL=https://tmghqycqicfzsxlercae.supabase.co` y `SUPABASE_SERVICE_ROLE_KEY` mediante un canal privado. No pegar la clave en conversaciones ni añadirla a una variable `VITE_*`.
2. Reiniciar `npm run dev` después de configurar las variables privadas y entrar con el administrador institucional ya autorizado.
3. Para la web publicada, desplegar aplicación y nuevas API juntas cuando se autorice. El MCP de Supabase no despliega las API Node de Vercel. La prueba de escritura realizada fue por RPC/MCP, no una sesión real del panel con OAuth.

No se necesita otro proyecto o base de datos: se amplía el Supabase existente. El dominio institucional usa `VITE_ADMIN_EMAIL_DOMAIN` en servidor y cliente, con `unsch.edu.pe` por defecto. Revisar también la exposición del Data API al activar las tablas nuevas.

El generador `scripts/seed-fauna.mjs` solo produce SQL local; nunca ejecuta escrituras remotas. `--regenerate` es exclusivamente para regenerar una importación producida por ese script y aún no aplicada; no se debe reescribir una migración ya publicada.

## Resultado de la verificación local

- 70 pruebas Node en verde; build y lint de los archivos afectados sin hallazgos.
- SQL (PGlite): PASS — importación 57/57 con coordenadas exactas, CRUD, versiones, RLS/grants y auditoría; incluye `supabase/tests/fauna_security.sql`.
- E2E de navegador: mapa (56 puntos exactos, recinto 60 sin punto, descarga SVG, ampliación), CRUD de ficha y recinto, publicación, borrador privado, archivado y recuperación, conflicto de versión y eliminación confirmada; 12 intentos de mutación SQL, incluido el conflicto deliberado, sin escrituras remotas. También previsualización sin publicar, subida con fallo/reintento y galería, coordenadas vacías/decimales, foco y acciones visibles a 320/390/768/1440 px. Comprueba los estados de API estática, falta de migración y permisos denegados por separado.
- Regresiones reejecutadas tras esta corrección: fauna (126 combinaciones + 57 cuestionarios) y autenticación (10 escenarios con AuthProvider real). Las verificaciones de primera etapa (7 comprobaciones) y cabeceras (8 rutas del build) corresponden al cierre anterior, no a esta última pasada.
- Revisión de acabado: `.impeccable/review/fauna-cms-finish.md`.

## Pruebas y límites

```powershell
npm test
npm run build

# Instalaciones de herramientas de prueba aparte del proyecto:
$env:PGLITE_MODULE = 'file:///C:/ruta/a/@electric-sql/pglite/dist/index.js'
$env:PLAYWRIGHT_MODULE = 'file:///C:/ruta/a/playwright/index.mjs'
node scripts/verify-fauna-db.mjs

# Con un servidor Vite iniciado y Chrome disponible:
$env:TEST_BASE_URL = 'http://127.0.0.1:5192'
node scripts/verify-fauna-browser.mjs
```

Las pruebas SQL usan PostgreSQL embebido (PGlite), no un stack Supabase completo. Las de navegador conectan React y las API reales al SQL local y simulan Auth/Storage. Comprueban importación, coordenadas, permisos, CRUD, publicación, borradores, recursos, cuestionarios, estados, conflictos y errores. No escriben en la base remota. Playwright/PGlite no se añadieron a dependencias de producción.

La persistencia y los permisos de base de datos remota sí se comprobaron tras aplicar las migraciones. Aún no se acredita el flujo completo con OAuth del administrador y las API Node desplegadas, ni una subida real mediante Storage. No se probaron dispositivos físicos u otros motores. Informe remoto: `docs/activacion-fauna-supabase.md`.
