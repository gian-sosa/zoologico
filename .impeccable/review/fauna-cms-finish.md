# Fauna administrable y mapa esquemático

## Veredicto: implementación verificada; base remota activada, conexión del servidor y despliegue pendientes

**Actualización posterior:** el usuario autorizó la activación por MCP. Se aplicaron `20261027200802_fauna_cms` y `20261027200815_fauna_initial_catalog` al proyecto `tmghqycqicfzsxlercae`. Se verificaron importación, coordenadas, RLS, permisos, Data API público y escritura/actualización/eliminación persistentes de un borrador técnico por RPC. El borrador ya no existe y sus tres operaciones quedan auditadas. No se ha desplegado la aplicación; al entorno local le faltan `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` privadas de servidor. Informe: `docs/activacion-fauna-supabase.md`. Las referencias posteriores a migraciones pendientes describen el cierre local anterior.

### Corrección de cierre del panel

Se corrigieron pendientes reales del flujo, no solo se repitieron las pruebas del cierre anterior:

- Previsualización antes de publicar, con el mismo contenido de `AnimalProfileContent.tsx` que usa la ficha pública; incluye cambios sin guardar, galería, estado, audio y quiz. No escribe al cerrar ni al abrir. Escape conserva los campos y devuelve el foco.
- Confirmación de borrado en diálogo nativo, visible desde cualquier fila de la lista, con confirmación escrita y foco restaurado al cancelar.
- Barra de acciones sticky en los editores largos; foco inicial en su título, foco en errores y en la confirmación de guardado. Acciones visibles comprobadas a 320, 390, 768 y 1440px.
- Estados de carga/configuración/permisos/conexión separados: solo `CATALOG_NOT_READY` explícito permite mostrar datos originales como referencia. No se anuncia una migración pendiente ante un 403 o respuesta HTML de un preview estático.
- Coordenadas vacías sin conversión silenciosa a cero; rangos y decimales validados. Etiquetas de campos separadas de sus controles para que el valor escrito no contamine el nombre accesible.
- Subida con fallo/reintento conserva el recurso anterior; protección de cargas concurrentes y actualizaciones funcionales de galería para no pisar referencias recién subidas.

**Verificación de esta corrección:** 70 pruebas Node, build (147 módulos) y lint afectado correctos; SQL PGlite en verde; E2E ampliada en verde con 12 intentos de mutación SQL (incluido un conflicto deliberado), sin errores JS ni escrituras remotas. Regresiones de fauna (126 combinaciones + 57 cuestionarios) y autenticación (10 escenarios) reejecutadas en verde. Capturas de editor a 320/390/768/1440px, previsualización a 390/1440px y diálogo de eliminación inspeccionadas. Revisión inline, no independiente. Detector mecánico ejecutado: solo avisos de escala, color y radios intencionales, ahora documentados en `DESIGN.md`; sin hallazgos bloqueantes. No se introdujeron rasters nuevos ni cambios en esquema/permisos.

Los resultados de la sección siguiente registran el cierre anterior; no sustituyen los de esta corrección.

Implementación completa y verificada en local del gestor de fichas y recintos (Panel → Fauna) y del mapa esquemático sin fotos. La dirección fijada por el usuario se cumple: solo senderos y números, conservando exactamente las coordenadas originales; las imágenes siguen en el directorio y en las fichas. No se modificó la identidad global ni el navbar compartido.

## Comprobaciones

- Build de producción correcto (Vite 8.2.4, 144 módulos). Lint sin hallazgos en los archivos afectados.
- 69 pruebas Node en verde, incluidas las nuevas: validación del catálogo (importación 57/57, estados, cuestionarios, recursos), API CMS (autorización, versiones, sin credenciales en respuesta), media (recodificación real con Sharp, firmas de audio, rechazos antes de almacenar) y almacén del catálogo (fallback solo antes de migrar, lecturas compartidas, sin resucitar eliminados tras perder conexión).
- SQL con PostgreSQL embebido (PGlite): PASS. Importación 57 fichas y 57 recintos con coordenadas exactas, CRUD completo, bloqueo de versiones, rollback de relaciones, RLS y grants (escrituras y RPC privilegiados rechazados para `anon`/`authenticated`), auditoría privada y `supabase/tests/fauna_security.sql` incluido.
- E2E en navegador (React real + API real + PGlite local, sin servicios remotos): mapa con 56 puntos en posición exacta y recinto 60 sin punto inventado, descarga SVG, pantalla ampliada; CRUD de ficha (estado ámbar con aviso, imagen recodificada y servida, quiz ampliado, doble guardado bloqueado); CRUD de recinto (mantenimiento compartido con borde rojo, creación con posición, renumeración sin mover coordenadas, eliminación); publicación con imagen/quiz/recinto, borrador no público, conflicto de versión conserva los campos y eliminación confirmada por texto. 10 mutaciones SQL registradas; sin escrituras remotas.
- Inspección visual de capturas a 1440 y 390 px: mapa y croquis (verde/ámbar/rojo correctos: 2 ámbar, 20 y 112 rojo tras las operaciones de prueba), editor de ficha a dos columnas en escritorio y una en móvil, navbar y tabs intactos. Evidencia en `C:/Users/gian/AppData/Local/Temp/opencode/fauna-*.png`.
- Regresión completa de fauna: 126 combinaciones ruta/ancho + 57 cuestionarios, directorio, recintos compartidos, hechos, audio y 404; sin errores de navegador.
- Regresión de primera etapa: 7 comprobaciones (tarifas, solicitudes, fotos, mapa a cuatro anchos con zoom y objetivos táctiles, metadatos, ErrorBoundary).
- Cabeceras de seguridad: 8 rutas del build servidas con cabeceras, fuentes, imágenes, formulario y audio.
- Autenticación (AuthProvider real): 10 escenarios en verde, ahora con URLs de dependencias derivadas del código servido para soportar reoptimización de la caché de Vite.

## Diseño

Contrato de dirección cumplido (`.impeccable/surfaces/fauna-cms.md`): modo Operate; verde, ámbar y rojo reservados a disponibilidad y mantenimiento con etiqueta textual siempre; borde neutro y aviso cuando el catálogo no se pudo verificar, nunca verde asumido. Formularios nativos, campos a dos columnas en escritorio y una en móvil, acciones de 44 px, confirmación escrita para eliminar, bloqueo de tabs con edición activa y aviso de cambios sin guardar. El número del recinto conecta mapa, ficha y editor; el recinto 60 permanece sin punto por no tener coordenadas confirmadas. No se generaron rasters nuevos: los senderos son SVG en código y `public/maps.png` se conserva como referencia sin renderizarse.

## Límites

- Las dos migraciones nuevas (`fauna_cms`, `fauna_initial_catalog`) no se han aplicado al proyecto remoto y no hay despliegue. Hasta entonces, la plataforma funciona con el catálogo original como respaldo y el panel bloquea escrituras.
- PGlite no es un stack Supabase completo: no acredita Auth, Storage ni Data API de producción. La activación requiere aplicar las migraciones con autorización, verificar `fauna_security.sql` en el entorno real y probar con un administrador institucional real.
- Los recursos provisionales (fotos y audios reutilizados) siguen pendientes de sustitución manual, autorizada por el usuario.
- No se probaron dispositivos físicos ni otros motores de navegador.
