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
