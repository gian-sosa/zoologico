# Home — validación del rediseño

Fecha: 2026-11-05. Entorno local Chrome headless; aplicación Vite en `127.0.0.1:5173`. No despliegue ni escrituras remotas.

## Comprobaciones

- `npm run build`: correcto tras la última edición de UI.
- `npm test`: 95 pruebas correctas, 0 fallos.
- `npm run lint`: sin errores; advertencias previas en otros módulos y herramientas de skills.
- `git diff --check`: sin errores de espacios; Git avisa de conversión LF/CRLF en Windows.
- Detector Impeccable ejecutado una vez sobre `HomePage.tsx` y `HomePage.css`: solo advisories por tamaños nuevos respecto a la documentación anterior; sin hallazgos mecánicos. Los tamaños se remiten a la revisión documental, no se cambian para silenciar el detector.
- Procedencia: `embed-prompt --scan public/home`: 3 rasters, 0 registros ausentes. Ninguna imagen de distribución creada o modificada.

## Navegador

Script: `home-coherence-checks.cjs`. Resultados finales: `home-coherence-final-results.json`.

Anchos y altos: 320×900, 390×844, 639×1000, 768×1024, 1024×900, 1280×900, 1440×1000, 1600×1000 y 844×390.

En todos: un h1, imágenes decodificadas, precios base conservados, botones de al menos 52px, sin desbordamiento horizontal, sin etiquetas de botón recortadas ni errores de ejecución registrados. Tarifario después de la portada.

En 390/1440: cuatro anclas visibles bajo navbar; hover y foco de cuatro variantes de botón; tres disclosures operables con Enter; destinos Mesa de Partes, mapa y fauna; enlace Google Maps externo con `noopener`. Menú móvil comprobado con cierre Escape.

Carga, fallo y reintento del tarifario verificados en 390/1440 mediante respuestas HTTP interceptadas. Estas pruebas no acreditan precios vigentes ni conectividad/funcionamiento de producción.

## Contraste de parejas planas

Datos: `home-coherence-contrast.json`. Secundario/blanco 6.35:1; tinta/girasol 8.82:1; bosque/blanco 10.31:1; texto claro/bosque 8.32:1; girasol/bosque 7.20:1. No representa un examen de todos los píxeles sobre fotografías ni una certificación global de accesibilidad.

## Revisión

Revisor independiente: sin defectos visuales materiales en las capturas. Los dos puntos documentales posteriores —actualizar DESIGN.md y corroborar el seed— quedaron resueltos en el pase de veredicto de `.impeccable/review/home-coherence-finish.md`, con disposición `ship` limitada a esos dos fixes. La documentación está en `home-coherence-documentation.md` y la evidencia del seed en `home-coherence-seed.txt`. No hubo cambios TSX/CSS después de las capturas finales ni se repitieron pruebas al reanudar tras el reinicio.
