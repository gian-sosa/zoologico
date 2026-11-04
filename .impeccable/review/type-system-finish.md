# Tipografía de sistema, blanco y enlaces

## Resultado

Refinamiento delegado sobre la identidad existente, no rediseño: sans de sistema al estilo Apple en todas las superficies; fondo blanco en sustitución del crema y las regiones salvia de Inicio; clickables sin subrayados incluso en hover y selección. Conserva imágenes, copy, verde bosque, tarifas, foco, destinos, validaciones y permisos.

La instrucción explícita sustituye la entrevista de dirección en este encargo de subagente. Evaluación tipográfica y revisión de acabado realizadas inline; no se delegó otra vez.

## Sistema

- Una familia por dispositivo, centralizada en `--site-font-sans`: `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`. San Francisco en Apple; sans nativa en otros dispositivos. No se redistribuye San Francisco ni se cargan fuentes web.
- Roles existentes conservados: display y títulos 650; controles 600–650; lectura 400, base 17px, campos 16px y textos secundarios según tarea. Medida existente 65–70ch, alturas de línea y numerales tabulares preservados.
- Se retiraron las declaraciones `@font-face` inactivas; se conservaron todos los archivos y licencias. Recursos Inter aparecidos concurrentemente no se modificaron ni eliminaron.
- `--site-paper`, `--color-background` y el alias `--color-cream` resuelven a blanco. El SVG descargable del mapa también cambia a blanco y sans de sistema.
- Enlaces de texto semibold y hover de superficie; navbar activo con fondo verde y `aria-current`; foco visible conservado, incluyendo enlaces de error. Sin override global con `!important`.

## Evidencia

Chrome local, 22 combinaciones de ruta/ancho: Inicio a 320, 390, 768, 1024, 1440 y 1600px; Inicio y ocho rutas internas a 390/1440px. Sin overflow, fondos crema, fuentes descargadas, errores de ejecución ni subrayados visibles. Comprobados ancla de tarifas, foco 3px, hover, navbar activo, menú móvil, Escape y enlaces del resumen de errores de Mesa de Partes.

Capturas examinadas: Inicio completo/escritorio, 320/390px, Mesa de Partes y menú móvil. Evidencia de esta sesión en `C:/Users/gian/AppData/Local/Temp/opencode/type-home-*.png`, `type-menu-390.png`, `type-mesadepartes-1440.png` y `type-results.json`; script `type-refresh-check.cjs` en el mismo directorio. La captura inicial verificó Bricolage y fondo `rgb(250, 248, 241)` contra los estilos actuales, no contra goldens antiguos.

`npm run build`: pasa. `npm test`: 95/95. `npm run lint`: sin errores, con advertencias preexistentes en compatibilidad, hooks y herramientas.

Detector mecánico final ejecutado una vez sobre todos los archivos de interfaz cambiados: siete avisos de documentación, sin bloqueantes. Se explicitan en DESIGN.md los radios intencionados de 4px (hover inline), 8px (filas de navegación) y 1px (trazo de disclosure), y el tamaño interno 4.25rem y rojo de error preexistentes. No se modifica el sidecar ni se altera la UI para ocultar los avisos.

**Veredicto: ship** para el alcance visual solicitado.

## Límites

Verificación renderizada en Chrome/Windows; San Francisco depende del dispositivo Apple y no se certifica mediante esta revisión. No se probaron operaciones administrativas autenticadas ni envíos reales. Los cambios de esas vistas son clases y tokens de presentación, sin modificaciones de lógica.

El sidecar de diseño preexistente continúa sin regenerarse, según la instrucción de no reparar drift como efecto secundario.
