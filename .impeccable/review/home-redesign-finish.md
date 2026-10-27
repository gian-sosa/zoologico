disposition: ship

Revisión inline: el lanzamiento de un reviewer independiente falló con `Subagent depth limit reached (1)`. Sin comp aprobado ni QUALITY BAR externo: construcción code-led sobre una composición fijada por el usuario. Esta revisión no acredita una revisión independiente ni producción.

## persistence

PRODUCT.md y brief con los seis bloques presentes; `seed:6062ba09dc9af384` corroborado por la salida de concept-seed de esta sesión. DESIGN.md y sidecar reconciliados con la portada nueva y con la navegación verde/blanco modificada concurrentemente y preservada. Se conserva el alcance de las superficies no migradas. Las tres imágenes de public/home tienen provenance: `embed-prompt --scan public/home` devuelve 0 pendientes.

## fidelity

| Elemento | Veredicto | Evidencia |
| --- | --- | --- |
| Portada original | match | Imagen original de public/banner.png identificada en git HEAD; WebP derivado sin retoque, llama visible en los siete anchos. |
| Información bajo la portada | match | Ninguna tabla invade el hero; comprobado con posiciones DOM y capturas. |
| Ingreso y parqueo juntos | match | Dos listas de tres precios en el mismo panel azul, dos columnas en escritorio y una en móvil. |
| TYPE | match | Bricolage Grotesque en encabezados, Source Sans 3 en lectura; fuentes locales cargadas en los siete anchos. |
| MATERIAL | match | Ilustración de llama preservada; foto del ingreso y representación del mono visibles. Sin falsos materiales CSS. |
| GROUND | match | Azul cielo y blanco, panel azul tinta, cierre girasol; reemplazo del verde/lima anterior. |
| Móvil | adaptation | Imagen por encima del texto por debajo de 640px; evita tapar la llama con el nombre. |
| Navegación | adaptation | Ajuste concurrente verde/blanco preservado, variante tipográfica en inicio, destinos y permisos conservados. Menú abre, cierra con Escape y retorna foco. |
| Historia | match | Contenido y aviso de validación pendientes conservados; tres disclosures se abren con teclado. |
| Pie y rutas internas | adaptation | Se preservan sin migración, dentro del límite de alcance documentado. |

Capturas válidas: `redesign-{desktop,mobile,tablet,narrow,1024,1280,1600}.png`, sus vistas `-viewport`, desktop/mobile `-tariffs`, `-details`, `-focus` y mobile `-menu`, en esta carpeta. Las capturas completas comienzan en el inicio del documento; no hay regiones vacías ni imágenes sin cargar. Reporte de comportamiento: `home-redesign-results.json`.

## ceiling

La composición elegida mantiene la portada solicitada, no una reinvención del recurso visual. No se introducen simulaciones, animaciones de entrada ni interacciones que no ayuden a consultar la visita. La navegación del pie permanece en el sistema anterior por alcance, no se presenta como migrada.

## material_fixes

Ninguna corrección material pendiente en la portada revisada. El recorte de la llama en tablet se corrigió y se recapturaron los siete anchos. Las capturas de disclosures se recapturaron con scroll arriba para evitar colocar la barra fija a mitad de la captura completa. Esa recaptura incluye el ajuste concurrente verde/blanco de navegación, que se preserva sin atribuirlo a este trabajo. Contrastes de parejas planas medidos: tinta/cielo 11.98:1, secundario/cielo 5.65:1, secundario/blanco 6.39:1, texto claro/azul 8.85:1, girasol/azul 7.90:1. Esto no certifica contraste de cada píxel del hero ni accesibilidad global.

El detector se ejecutó una vez sobre los cinco archivos de interfaz: solo discrepancias intencionales de fuentes, tamaños, curvas y línea azul frente al DESIGN.md anterior. Se resuelven documentando el nuevo mundo, no devolviendo el código al diseño descartado. `npm run build` pasa. Lint finaliza con advertencias preexistentes en scripts y componentes no modificados funcionalmente.

## keep

Conservar la imagen original, la separación portada/información, las tarifas juntas y las fuentes de datos; no diluir el reemplazo cromático ni ampliar la migración a otras rutas.
