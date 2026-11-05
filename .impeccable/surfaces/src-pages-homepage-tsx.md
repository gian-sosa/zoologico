---
version: 1
slug: "src-pages-homepage-tsx"
primary_target: "src/pages/HomePage.tsx"
related_targets: ["src/pages/HomePage.css","src/components/Navbar.tsx","src/components/Navbar.css","src/styles/fonts.css"]
---

# Inicio — bienvenida ilustrada y guía de visita

Target: `src/pages/HomePage.tsx`. Related: `src/pages/HomePage.css`, `src/components/Navbar.tsx`, `src/components/Navbar.css`, `src/styles/fonts.css`. Mode: Persuade.

El usuario confirma: mantener una portada general con la imagen que tenía inicialmente y poner el resto de la información debajo. El historial de la ruta identifica esa imagen como `public/banner.png`, la llama en los Andes. Tarifas de visitantes y parqueo juntas. Otra tipografía y otros colores. Conservar fuentes de datos, logo, destinos y contenido institucional provisional.

## Direction contract

**THESIS:** Una bienvenida ilustrada abre el paseo; una guía única debajo permite prepararlo. Rechaza el antiguo directorio verde que reemplazaba la imagen de portada y separaba ingreso de parqueo.

**OWN-WORLD:** Guía de paseo familiar: blanco, verde bosque y acentos girasol. La petición vigente sustituye el crema y los fondos salvia de Inicio por blanco, y las familias previas por una única sans de sistema al estilo Apple, mediante `--site-font-sans`: San Francisco en Apple, sans nativa en otras plataformas, sin descarga de fuentes. `src/styles/palette.css` alimenta las tres superficies. La navegación conserva verde/blanco; el pie repite el mismo bosque y una CTA girasol. Regiones amplias, curvas suaves y precios en filas, sin tarjetas repetitivas. Clickables sin subrayados, con énfasis de peso, hover de superficie y foco visible.

**STORY:** Reconocer el parque y su paisaje; consultar horario y todas las tarifas en un mismo bloque; ubicar el ingreso, preparar el recorrido y conocer fauna e historia. Sin compras ni reservas online.

**FIRST VIEWPORT:** Bajo la barra fija, ilustración original de llama y Andes a todo el ancho. Nombre del parque sobre el claro natural de la izquierda, llama visible a la derecha, acceso al tarifario y mapa. Ninguna tabla ni dato práctico invade la portada. En móvil la ilustración ocupa primero el ancho y el texto continúa inmediatamente debajo, sin ocultar la llama. La siguiente región contiene horario y el tarifario unificado.

**FORM:** Tercera dirección de siete: guía de paseo; alternativas consideradas: programa cultural, álbum familiar, guía de paseo, folleto universitario, lámina educativa, cartel de excursión y guía turística. `seed:6062ba09dc9af384`. Composición de portada fijada por el usuario, por encima del sorteo. Code-led, sin herramienta de generación de imágenes. Interacción: accesos reales a tarifas, ubicación y mapa; desplegables nativos para historia. Los challengers de película, pliegue, tinta, mesa de montaje, pliego y city-pop se declinan por menor identificación y claridad. Se retiene su disciplina: imagen protagonista, continuidad, separación del soporte y contenido, precisión de estados, jerarquía y compromiso cromático, respectivamente; no se trasladan sus motivos.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Cierre

Revisión inline `ship`, no independiente: el reviewer no pudo lanzarse por el límite de profundidad del harness. Informe en `.impeccable/review/home-redesign-finish.md`. Capturas de siete anchos y pruebas de comportamiento en `.impeccable/review/redesign-*` y `home-redesign-results.json`. Compilación válida; lint solo con advertencias preexistentes. Documentación reconciliada con la implementación en `DESIGN.md` y `.impeccable/design.json`; navegación verde/blanco concurrente preservada y no atribuida a este rediseño.

Actualización cromática: revisión inline en `.impeccable/review/palette-finish.md`, capturas `palette-*` y mediciones `palette-results.json`. Anchos 320, 390, 768, 1024, 1440 y 1600px; tarifas, anclas, menú, foco y acceso a entradas comprobados. La dirección se infiere del encargo delegado de armonizar las tres regiones, sin entrevista adicional. No se refresca el sidecar obsoleto como efecto secundario.

Refinamiento posterior de tipografía, blanco y enlaces: `.impeccable/review/type-system-finish.md`. La instrucción delegada fija la dirección, sin segunda entrevista. No se sustituyen composición, imágenes ni contenido.

## Ajuste de la guía de visita y acciones de Inicio — noviembre 2026

El usuario solicita coherencia visual para «Tu visita empieza aquí» y confirma ampliar la mejora de clickables a los demás enlaces de Inicio. Se conservan paleta, fuentes, datos, imágenes, destinos y el resto de la composición.

### Direction contract — alcance local

**THESIS:** Una guía de visita legible en tres momentos: introducción, datos prácticos y tarifas, y solicitud escolar. La descripción deja de flotar lejos del título y las acciones dejan de parecer texto de lectura.

**OWN-WORLD:** Se heredan blanco, bosque, girasol y sans nativa. Acciones con radio 12px y altura mínima 52px: sólidas para énfasis, contorno bosque sobre blanco y contorno claro sobre el tarifario. Sin subrayados, flechas decorativas, sombras ni nuevas tarjetas.

**STORY:** Leer el horario y la dirección, consultar ingreso y parqueo juntos, acceder a ubicación y recomendaciones; la visita escolar conserva su acceso a Mesa de Partes en una franja abierta propia.

**FIRST VIEWPORT:** La portada ilustrada se conserva. Debajo, título y descripción alineados en una sola columna; datos prácticos a la izquierda y tarifario unificado a la derecha. La solicitud escolar ocupa una fila completa al pie, con texto a la izquierda y acción a la derecha. Todo apila en móvil sin truncar etiquetas. El mapa y las demás acciones de Inicio comparten botones reconocibles y estados de teclado, hover y pulsación.

**FORM:** Extensión local de la guía de paseo confirmada; no sustituye la identidad ni requiere nuevo sorteo. Referencia heredada `seed:6062ba09dc9af384`. Code-led. Interacción característica: enlaces reales con límites visibles en reposo y respuesta cromática sin desplazamientos.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

### Cierre del ajuste local

Dictamen `ship` en `.impeccable/review/visit-actions-finish.md`; comparación documental inline y evidencia comprobada en `.impeccable/review/visit-actions-documentation.md`. Código, mediciones de nueve tamaños y muestra directa de capturas confirman la introducción conectada, tarifas unificadas, fila escolar y ocho enlaces con mínimo 52px; los estados de tarifas se probaron con respuestas HTTP controladas, no con el backend de producción. Build, 95 tests, lint sin errores y detector `[]` constan como comprobaciones comunicadas, no repetidas por el documenter. Las variantes locales heredan paleta, sans nativa, radios y estados; no requieren reescritura del sistema. `DESIGN.md` y `.impeccable/design.json` se preservan: el sidecar obsoleto y la discrepancia previa sobre el fondo del cierre quedan registrados sin reparación. Sin cambios de rasters de distribución ni sidecars de procedencia; navbar/footer y demás composición fuera del ajuste se conservan.
