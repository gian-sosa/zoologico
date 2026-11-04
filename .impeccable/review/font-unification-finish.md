# Unificación final de tipografía

Fecha: 2026-11-03. Dictamen: **ship**, para este ajuste de presentación local.

## Decisión y alcance

El usuario autoriza resolver la diferencia entre los dos refinamientos. Se mantiene la dirección de sans nativa tipo Apple en todo el sitio, no una segunda familia en el contenido interno. Se conserva el refinamiento de composición, jerarquía, formularios abiertos, tarifas y directorio.

- `src/styles/internal-pages.css`: `--font-heading` y `--font-body` reutilizan `--site-font-sans`. Se retiran las dos declaraciones `@font-face` de Figtree; sus archivos, licencia y procedencia permanecen intactos.
- La pila compartida sigue siendo `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`, centralizada en `src/styles/fonts.css`. Usa la fuente nativa disponible, sin distribuir San Francisco ni descargar tipografías.
- Se conservan títulos internos de 38–56px/600, secciones de 28–36px/600, lectura de 17px/1.65, campos de 16px, ayudas de 15px y estados móviles de 14px. Introducciones de hasta 56/65ch y prosa de fauna de hasta 65ch. La jerarquía depende de tamaño, peso y espacio, no del cambio de familia entre rutas.
- Blanco, bosque, girasol, salvia funcional, controles sin subrayado, foco y colores semánticos no cambian. Tampoco se editan Inicio, navbar, footer, contenido factual, permisos, datos, API o validaciones en esta unificación.
- `DESIGN.md` y el brief interno documentan la decisión vigente. Los informes anteriores se conservan como historial; no certifican por sí solos el estado final.

## Verificación del resultado

Script reproducible: `font-unification-checks.cjs`. Evidencia: `font-unification-results.json` y capturas `font-unification-*.png`, tomadas del navegador local; son evidencia de revisión, no nuevos recursos publicados por la aplicación.

- **45 combinaciones públicas:** nueve rutas a 320, 390, 768, 1024 y 1440px. Familias computadas iguales en cuerpo, títulos, texto, campos, acciones y marco compartido; fondo principal blanco; campos de al menos 16px; sin subrayados en reposo, peticiones de fuentes, imágenes rotas cargadas, desbordamiento del documento ni excepciones JavaScript.
- **14 vistas administrativas:** los siete tabs a 390 y 1440px, con fixture exclusivamente de navegador, sin sesión real ni guardados. Misma familia y controles legibles, sin desbordamiento ni excepciones JavaScript.
- **Texto al 200%:** entradas, Mesa de Partes y ficha de vizcacha a 390px, aumentando la raíz tipográfica; no aparece desbordamiento. No equivale a una prueba completa de zoom en todos los navegadores.
- **Teclado y errores:** foco de 3px, hover sin subrayado, menú móvil con estado expandido correcto y Escape que devuelve el foco. El envío vacío de Mesa de Partes mantiene errores reales, `aria-invalid` y enlaces del resumen que enfocan el campo. Se prueba un nombre largo con tildes sin envío real.
- **Frontera visual:** portada de Inicio idéntica en píxeles a la captura previa a 390 y 1440px, excluyendo la barra. Cabecera idéntica fuera de la caja del logo, cuyo raster reducido difiere entre capturas. La comparación histórica del pie no produjo igualdad exacta de píxeles y no se presenta como prueba de invariancia; se comprueban su familia y render, sin cambios a sus archivos en esta tarea.
- Se inspeccionan en una ronda tarifas de escritorio, formulario móvil, ficha de fauna, directorio móvil, administración móvil, Comunidad, Reclamaciones e Inicio. Se mantienen jerarquía, legibilidad, espacios y controles; sin recortes nuevos observados atribuibles al cambio tipográfico.

## Comprobaciones técnicas

- `npm run build`: pasa.
- `npm test`: 95/95 pasan.
- `npm run lint`: sin errores; conserva advertencias existentes en reexports, hooks y herramientas ajenas a este ajuste.
- Detector Impeccable ejecutado una vez sobre `src/styles/internal-pages.css`: `[]`, sin hallazgos.
- `git diff --check`: pasa, con avisos de conversión LF/CRLF de Git.

## Límites

Revisión realizada en esta sesión, no independiente. Chrome local en Windows: la igualdad de la pila CSS no certifica el render real de San Francisco en Safari/iOS. No se prueban OAuth, envíos, correo, escrituras administrativas ni comportamiento en producción. No se generan imágenes documentales nuevas ni se reparan sidecars históricos fuera del alcance solicitado.
