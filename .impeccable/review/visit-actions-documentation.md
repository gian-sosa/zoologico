# Documentación — guía de visita y acciones de Inicio

Fecha: 4 de noviembre de 2026. Veredicto documental: **extensión local coherente; no necesita reescritura independiente del sistema**. Se conserva el dictamen `ship` de `.impeccable/review/visit-actions-finish.md`, limitado a este ajuste.

Pase de documenter realizado inline, sin delegación adicional: comparación de código, sistema vigente y evidencia guardada; sin ejecutar navegador ni modificar la aplicación.

## Alcance y autoridad

La solicitud mejora «Tu visita empieza aquí» y, por confirmación del usuario, extiende el lenguaje reconocible de acciones a los ocho enlaces del contenido de Inicio. No es una nueva identidad ni una migración global. Se contrastaron `PRODUCT.md` (cargado por el contexto), `DESIGN.md`, `.impeccable/design.json` y el contrato final «Ajuste de la guía de visita y acciones de Inicio — noviembre 2026» de `.impeccable/surfaces/src-pages-homepage-tsx.md`.

`DESIGN.md` y `.impeccable/design.json` se preservan sin cambios, al igual que producto, aplicación, navbar/footer, imágenes de distribución y sidecars de procedencia. La composición local y sus variantes se registran aquí, no como nuevas obligaciones para las demás superficies.

## Herencia del sistema comprobada

| Regla o material vigente | Evidencia en la implementación terminada |
|---|---|
| Paleta blanco/bosque/girasol | Los alias de Inicio en `src/pages/HomePage.css:1–12` siguen resolviendo a `src/styles/palette.css`: bosque `#0d4a2e`, hover `#2c5c42`, girasol `#ffd264`, hover `#ffe298`, blanco `#ffffff`, salvia `#edf1e7`, tinta `#20382b`, secundario `#516456` y reglas existentes. Las variantes de contorno no introducen colores. |
| Una sans nativa y jerarquía heredada | `src/styles/fonts.css` mantiene `--site-font-sans`; Inicio lo usa para cuerpo y títulos. Se conservan cuerpo de 1.0625rem/1.6, títulos de sección `clamp(2rem, 3.4vw, 3rem)` con peso 650, título de tarifario 1.875rem y precios tabulares de 1.375rem. Los botones locales explicitan 1rem/1.4 y peso 650; no cambian la familia ni la escala global. |
| Formas suaves y superficies planas | Acciones de radio 12px, padding 13px 23px y altura mínima 52px; panel de radio 20px, 16px en móvil. Son medidas ya establecidas en `DESIGN.md` y CSS, no una nueva escala. No se añaden sombras, flechas ni tarjetas para cada dato. |
| The Surface Contrast Rule | Texto bosque sobre blanco y texto blanco sobre bosque; foco de 3px con separación de 5px, bosque sobre claro y girasol dentro del tarifario. Hover/active cambian color y borde sin desplazar controles. Transiciones de 180ms ease-out, anuladas con movimiento reducido. |
| The Heading Rule y tarifas unificadas | La introducción permanece como título y párrafo, sin etiqueta ornamental. Horario y dirección son datos abiertos; ingreso y parqueo siguen juntos, con numerales tabulares, seis importes en la evidencia y advertencia de efectivo/boletería, sin compra ni reserva online. |

Los colores y la familia se heredan mediante variables CSS vivas. Radio, padding y altura repiten las medidas existentes del sistema, aunque su implementación local use valores literales. Las variantes de contorno son aplicaciones de esos materiales a dos fondos, no tokens primitivos nuevos ni un sistema paralelo.

## Registro de la extensión local

- **Introducción conectada:** solo el encabezado de visita pasa a una columna, con 16px entre título y descripción y párrafo de hasta 65ch. El patrón de encabezados de otras secciones no se reemplaza.
- **Datos y tarifas:** en escritorio, columnas `minmax(0, 1fr)` y `minmax(0, 1.8fr)`, separadas por 48px (32px hasta 1100px). Bajo 1024px el directorio apila; los datos comparten dos columnas hasta apilar también bajo 640px. Las dos listas de precios apilan bajo 640px dentro del mismo panel.
- **Fila escolar:** franja abierta con divisor, debajo de ambas columnas; explicación a la izquierda y acceso a Mesa de Partes a la derecha, apilados en móvil. No se presenta como otro panel.
- **Familia de acciones:** los ocho enlaces usan la misma base de botón: girasol en «Consulta las tarifas»; bosque sólido en «Cómo llegar», fauna y cierre; contorno bosque en mapa, solicitud escolar y Google Maps; contorno claro sobre bosque en recomendaciones. Los textos pueden envolver y aumentar la altura, sin truncamiento ni alturas fijas.
- **Recuperación de tarifas:** el reintento recibe borde, radio 12px y contraste claro solo dentro del pie del tarifario de Inicio. `src/components/TariffStatus.tsx` permanece intacto; conserva `role="status"`, mensajes reales y botón con mínimo 44px. No se confunde este control condicional con los ocho enlaces de mínimo 52px.
- **Diferencia local frente al registro global:** el padding base del panel pasa de `30px 32px 24px` a `32px`; mantiene `26px` hasta 1100px y `24px` en móvil. Es un ajuste autorizado de este panel, no una actualización del token global `tariff-panel`. Tampoco se promueven las dos variantes de contorno a componentes normativos globales.

La lectura completa de `src/pages/HomePage.tsx`, `src/pages/HomePage.css` y su diff confirma que se mantienen `SITE`, `useTariffs`, `formatTariff`, `TariffStatus`, reglas e historia existentes; no se cambia contenido factual ni destinos. Permanecen `#tarifas`, `#como-llegar`, `#antes-de-venir`, `#visita`, `/explorar`, `/explorar#fauna`, `/mesadepartes` y la URL de Google Maps derivada de los datos existentes, con aviso de nueva pestaña y atributos de seguridad. Las imágenes y la composición restante se conservan, salvo el tratamiento autorizado de acciones. Navbar y footer quedan fuera de la intervención.

## Evidencia revisada y límites

- **Código y sistema:** archivos completos de Inicio, `DESIGN.md`, `.impeccable/design.json`, paleta, fuentes, `src/index.css` y `TariffStatus.tsx`; diff de Inicio y estado de Git. No hay diff de los dos archivos globales de diseño. `git show HEAD:src/pages/HomePage.css` permite distinguir el fondo preexistente del cierre del ajuste actual.
- **Mediciones:** lectura completa de `.impeccable/review/visit-actions-results.json`. Registra 320, 375, 390, 768, 936, 1024, 1440 y 1600px, más 844×390 horizontal: ocho enlaces de al menos 52px, sin subrayado, dos grupos/seis precios, imágenes presentes, listas de recortes vacías y sin errores registrados. Contrastes planos registrados para acciones: tinta/girasol 8.82:1 y bosque/blanco 10.31:1; no es certificación de accesibilidad global.
- **Inspección visual directa de este pase:** `visit-actions-section-1440.png`, `visit-actions-section-320.png`, `visit-actions-section-844-landscape.png`, `visit-actions-home-390.png`, `visit-actions-focus-1440.png`, `visit-actions-loading-390.png` y `visit-actions-fallback-390.png`, todos bajo `.impeccable/review/`. Muestran la jerarquía conectada, los tres modos de retícula, el cierre escolar, la continuidad de la página, el anillo girasol y los estados legibles de tarifa.
- **Acabado:** lectura completa de `visit-actions-finish.md`, con disposición `ship` y sin reparaciones materiales pendientes. Ese pase registra inspección de las nueve capturas completas, nueve detalles y estados de foco/carga/fallback a 390/1440px; no se atribuye toda esa inspección visual a este documenter.
- **Comportamiento registrado:** a 390/1440px, el JSON acredita cuatro anclas, cuatro variantes, foco de teclado, rutas de mapa/Mesa de Partes, atributos de Google Maps y disclosure. También registra etiqueta escolar larga a 320px y carga/fallo/reintento mediante respuestas HTTP controladas. Se conservan las fuentes de datos; estas pruebas no verifican el servicio remoto ni producción y no realizaron escrituras remotas.
- **Comprobaciones comunicadas en el paquete, no repetidas aquí:** build correcto, 95 tests aprobados, lint sin errores y con advertencias preexistentes, detector mecánico `[]` para ambos archivos de Inicio. No se amplía la cobertura a otros navegadores, otras rutas, envíos reales ni backend de producción.

## Deriva preexistente, no canonizada ni reparada

1. **Sidecar desactualizado:** `.impeccable/design.json` sigue fechado el 25 de octubre y contiene azul/cielo, Bricolage Grotesque/Source Sans 3/Barlow, enlaces subrayados, flecha decorativa y rutas de ejemplo `/explora`. Contradice la paleta bosque, la sans nativa, la ausencia de subrayado/flechas y `/explorar` del código y del `DESIGN.md` vigente. Ya se señalaba como obsoleto en el cierre cromático del brief. No se usa para legitimar esos valores ni se regenera como efecto secundario.
2. **Prosa global del cierre:** `DESIGN.md`, en Colors/Secondary, describe un cierre salvia; el CSS ya comprometido usa `var(--home-paper)` y el diff actual no cambia ese fondo. Se registra como discrepancia anterior, sin alterar la aplicación ni el documento global.

No se encontró un defecto material nuevo dentro del alcance que requiera otra intervención documental o visual. La sans de sistema es una decisión heredada expresamente fijada, no un defecto que este pase deba corregir. Las diferencias locales de botones/padding quedan documentadas sin convertirlas en migración global. No hay rasters de distribución nuevos o modificados que exijan actualizar procedencia.
