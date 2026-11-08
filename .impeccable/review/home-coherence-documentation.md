# Home — cierre documental de coherencia

## Resultado y alcance

Documentación posterior a la última corrección visual, realizada como subagente documenter independiente; no es una sustitución inline del agente principal. Se leyó completo `reference/degraded/documenter.md` y `reference/document.md`, con la autorización explícita de combinar el documento existente sin entrevista adicional. No se creó un mundo visual nuevo.

Rutas escritas por esta tarea:
- `DESIGN.md`: combinación acotada de tokens y reglas relativos a Home.
- `.impeccable/review/home-coherence-documentation.md`: este informe.

Se mantienen íntegros los apartados `Navigation and migration boundary` e `Internal routes`, los tokens internos/navbar, y los compromisos previos. No se escribió en `src`, `PRODUCT.md`, otros documentos, imágenes, sidecars ni resultados de revisión ajenos. No se ejecutaron tests, detector ni capturas en este pase documental.

## Evidencia utilizada

- Artefactos implementados: `src/pages/HomePage.tsx` y `src/pages/HomePage.css`; identidad compartida en `src/styles/palette.css` y `src/styles/fonts.css`.
- Verdad de producto: `PRODUCT.md`; dirección y restricciones aprobadas en `.impeccable/home-coherence-contract.md` y el brief de Home. Se conservan blanco, verde, sans de sistema, banner de llama, contenido y funciones; navbar y footer quedan fuera del rediseño.
- Evidencia final existente: `.impeccable/review/home-coherence-final-results.json`, `home-coherence-final-1440.png` y `home-coherence-final-390.png`. El JSON registra nueve tamaños/orientaciones sin overflow, imágenes ausentes, botones recortados ni errores; un h1 por tamaño; anclas, tres disclosures, rutas y estados de tarifas comprobados a 390 y 1440px. No se amplía esto a certificación de accesibilidad o pruebas de producción.
- Build y 95 tests correctos: resultado comunicado por el agente principal, no ejecutado de nuevo por este documenter. El cierre independiente comunicado por el principal no detectó defectos visuales materiales ni requirió cambios TSX/CSS; pidió documentación y evidencia del seed.
- `.impeccable/review/home-coherence-seed.txt`: evidencia aportada separadamente, con ejecución exitosa el 2026-11-05, referencia `seed:943c02e0fd67c6c4`, siete candidatos e índices reproducidos `4, 7, 6` (lidera 4). Es reproducción de la exploración original, no selección de otra dirección ni autorización para cambiar la identidad. No se ejecutó de nuevo.
- Procedencia leída y preservada: `public/home/bienvenida.webp.json`, `entrada.webp.json` y `monochoro.webp.json`. Registran activos anteriores y derivados; no prueban licencias o autoría desconocidas.

## Verificación de roles tipográficos

| Advisory / valor observado | Evidencia y decisión documental |
| --- | --- |
| `clamp(3.75rem, 6vw, 5.5rem)` | CSS del span «La Totorilla» dentro del único h1; peso 650, interlínea 1.05, tracking -.04em. Actualiza `display`, no el tamaño del h1 completo. |
| `clamp(3rem, 6.4vw, 4.5rem)` | Variante del mismo nombre hasta 1023px; actualiza `display-tablet`. |
| `clamp(2.75rem, 12vw, 4.5rem)` | Variante móvil hasta 639px; actualiza `display-mobile`. El prefijo «Parque Zoológico» mantiene una escala menor documentada por separado. |
| `clamp(2rem, 3vw, 2.75rem)` | Regla de h2 reutilizada en visita, recomendaciones, fauna e historia; actualiza `headline`. Se registran las excepciones de fauna compacta y del cierre, sin modificar las escalas internas. |
| `.8125rem` | Figcaption secundario de la imagen ilustrativa de fauna, visible en las capturas finales, sobre bosque con texto claro (contraste plano registrado 8.32:1) e interlínea 1.6. Se documenta como `home-fauna-caption`, no como tamaño de controles, datos de visita o advertencias. |

Estos valores no se aceptaron por el mero advisory: se contrastaron con semántica TSX, cascada CSS y capturas. La familia display de sistema es una decisión explícita del usuario y prima sobre la preferencia genérica del skill. No se canoniza como defecto. Se reconciliaron también los tamaños Home de tarifario, precios, visita educativa, introducciones y cierre, y el padding real de botones/panel.

## Reglas documentadas

Home conserva el mismo bosque de `palette.css`, ahora también como capítulo de fauna; no añade colores de marca. La franja abierta de horario/ubicación/boletería sigue a la bienvenida; la imagen de ingreso y las tarifas forman una región integrada. Ingreso y parqueo no se separan. Las recomendaciones son listas abiertas; historia usa tres acordeones nativos y mantiene visible la advertencia de validación pendiente. Se documentan los cambios de columnas y recortes móviles, sin convertir esta secuencia de Home en obligación para otras rutas.

Se mantienen `The Surface Contrast Rule` y `The Heading Rule`, numerales tabulares, foco según superficie, movimiento reducido y ausencia de sombras decorativas. Los nuevos patrones de contorno y el foco girasol de fauna describen el código existente, no modificaciones nuevas. No hay compra ni reserva online, cambios de fuentes de datos ni validación institucional nueva.

## Contrato de salida

**Rutas escritas:** `DESIGN.md`; `.impeccable/review/home-coherence-documentation.md`.

**Resumen del sistema — cinco líneas:**
1. Paleta heredada: blanco, bosque y girasol; fauna reutiliza el mismo verde, con salvia funcional.
2. Sans de sistema exigida; h1 en dos escalas, display fluido por pantalla y títulos de sección compartidos.
3. Llegada y tarifas integradas; ingreso/parqueo juntos, franja práctica y recomendaciones abiertas.
4. Superficies planas, curvas de 12/20px y 16px móvil, contraste contextual y `The Heading Rule`.
5. Historia con disclosures nativos; foco visible, cifras tabulares, movimiento reducido e imágenes con procedencia conservada.

**Deriva no reparada/no canonizada:** `.impeccable/design.json` ya estaba obsoleto antes (azul, Bricolage/Source Sans/Barlow, muestras y narrativa antiguas); permanece intacto por límite explícito y no se considera autoridad para Home. No se normalizan otras discrepancias ajenas a Home ni se validan derechos de imágenes o afirmaciones históricas provisionales. No quedan defectos visuales materiales señalados por el revisor en el cierre comunicado.
