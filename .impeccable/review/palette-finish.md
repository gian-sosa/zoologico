# Armonía cromática — cierre

Veredicto: **ship**. Revisión inline del agente de implementación, no independiente. Se infirió la dirección del encargo delegado de armonizar navbar, cuerpo y footer, sin entrevista adicional. Se conservan imágenes, estructura, contenido, rutas, tarifas, interacciones y permisos.

## Decisión

La combinación anterior era válida como conjunto de colores, pero el navbar verde, el cuerpo azul y el cierre amarillo dominaban regiones sin un papel común. La corrección usa bosque `#0d4a2e` para navbar, tarifario y pie; crema `#faf8f1` y salvia `#edf1e7` para lectura; amarillo `#ffd264` en CTA y título de tarifas. El azul permanece en la imagen original y fotografías. El pie comparte las fuentes de inicio y el radio de acción de 12px.

## Evidencia

- Baseline fresco: `palette-before-1440.png` y `palette-before-390.png`.
- Capturas posteriores y mediciones: `palette-{320,390,768,1024,1440,1600}.png`, `palette-results.json` y `palette-checks.cjs`.
- Revisadas visualmente las capturas 320, 390, 768 y 1440px, foco en el pie y menú móvil. Sin cortes, cambios de contenido ni nuevas estructuras.
- Seis anchos: sin overflow, imágenes rotas ni errores de ejecución; seis precios presentes, ingreso y parqueo juntos.
- 390 y 1440px: ancla de tarifas, disclosure por teclado, foco visible y hover del pie, navegación compartida en acceso directo a `/entradas`. En 390px, apertura y Escape del menú comprobados.
- Texto plano: contraste mínimo medido 5.54:1; texto secundario sobre bosque 8.32:1; CTA girasol 8.82:1. Separadores y borde de menú 3.13:1. No acredita contraste en cada píxel de las imágenes ni una certificación global.
- Simulaciones de deuteranopía, protanopía y tritanopía revisadas a 1440px (`palette-{deuteranopia,protanopia,tritanopia}.png`): la jerarquía, las acciones etiquetadas y el enlace activo subrayado siguen distinguiéndose sin depender solo del matiz.
- `npm run build`: correcto. `npm run lint`: sin errores, con advertencias preexistentes en auth, componentes y scripts de herramientas.
- Detector mecánico ejecutado una vez sobre los seis archivos UI cambiados: `[]`. El borde compartido se aclaró posteriormente al detectar 2.73:1 en la prueba del navegador; resultado final 3.13:1.

## Límite

El cuerpo de las páginas internas y su sistema de estados no se modifican. No se crean ni transforman imágenes. La documentación de paleta en `DESIGN.md` y los briefs refleja el ajuste; el sidecar `.impeccable/design.json` ya estaba desactualizado y no se repara sin petición de `document`.
