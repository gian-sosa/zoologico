---
name: Parque Zoológico La Totorilla
description: Bienvenida ilustrada y guía de paseo; blanco, verde bosque, tipografía de sistema y acentos girasol.
colors:
  home-primary: "#0d4a2e"
  home-primary-hover: "#2c5c42"
  home-sun: "#ffd264"
  home-sun-hover: "#ffe298"
  home-paper: "#ffffff"
  home-soft: "#edf1e7"
  home-ink: "#20382b"
  home-secondary: "#516456"
  home-line: "#ccd7c7"
  home-on-primary: "#e0e9e3"
  home-line-on-primary: "#789485"
  nav-green: "#0d4a2e"
  nav-green-hover: "#2c5c42"
  nav-accent: "#ffffff"
  nav-accent-hover: "#edf1e7"
  nav-text: "#e0e9e3"
  nav-line: "#789485"
  error: "#b91c1c"
typography:
  display:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "clamp(3rem, 4.8vw, 4.75rem)"
    fontWeight: 650
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  display-tablet:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "clamp(2.5rem, 5.5vw, 3.5rem)"
    fontWeight: 650
    lineHeight: 1.02
  display-mobile:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "clamp(2.625rem, 10vw, 3.5rem)"
    fontWeight: 650
    lineHeight: 1.02
  internal-display:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "clamp(2.375rem, 4vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  internal-section:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "clamp(1.75rem, 2.5vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.2
  internal-body:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
  internal-group:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.2
  internal-status:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  headline:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "clamp(2rem, 3.4vw, 3rem)"
    fontWeight: 650
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  close-headline:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "clamp(1.875rem, 3vw, 2.625rem)"
    fontWeight: 650
    lineHeight: 1.12
  title:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.625rem"
    fontWeight: 650
    lineHeight: 1.12
  tariff-title:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.875rem"
    fontWeight: 650
    lineHeight: 1.12
  tariff-title-mobile:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.75rem"
    fontWeight: 650
    lineHeight: 1.12
  school-title:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.3125rem"
    fontWeight: 650
    lineHeight: 1.12
  price:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.375rem"
    fontWeight: 650
    lineHeight: 1.4
  body:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  lead:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.1875rem"
    lineHeight: 1.55
  section-lead:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1.125rem"
    lineHeight: 1.6
  detail:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "1rem"
    lineHeight: 1.5
  small:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "0.9375rem"
    lineHeight: 1.6
  legacy-nav-brand:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.05
  legacy-nav-body:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  inline-action: "4px"
  nav-item: "8px"
  disclosure-stroke: "1px"
  action: "12px"
  surface: "20px"
  surface-mobile: "16px"
  legacy-sign: "6px"
spacing:
  3: "12px"
  4: "16px"
  5: "20px"
  6: "24px"
  8: "32px"
  10: "40px"
  12: "48px"
  14: "56px"
  16: "64px"
  18: "72px"
  section: "76px"
  20: "80px"
  history: "88px"
components:
  button-sun:
    backgroundColor: "{colors.home-sun}"
    textColor: "{colors.home-ink}"
    rounded: "{rounded.action}"
    padding: "13px 23px"
  button-sun-hover:
    backgroundColor: "{colors.home-sun-hover}"
    textColor: "{colors.home-ink}"
  button-ink:
    backgroundColor: "{colors.home-primary}"
    textColor: "{colors.home-paper}"
    rounded: "{rounded.action}"
    padding: "13px 23px"
  button-ink-hover:
    backgroundColor: "{colors.home-primary-hover}"
    textColor: "{colors.home-paper}"
  tariff-panel:
    backgroundColor: "{colors.home-primary}"
    textColor: "{colors.home-paper}"
    rounded: "{rounded.surface}"
    padding: "30px 32px 24px"
  disclosure:
    textColor: "{colors.home-ink}"
    padding: "18px 8px"
---

# Design System: Parque Zoológico La Totorilla

## Overview

**Creative North Star: "Un día en La Totorilla"**

La portada combina una bienvenida ilustrada con información de visita clara. La petición vigente sustituye el crema por blanco y las familias anteriores por una sans de sistema, al estilo de Apple. Verde bosque para navegación, tarifas y pie; amarillo girasol como acento de orientación. La salvia queda en estados, hover y superficies funcionales puntuales, no como fondo de las secciones de Inicio. El azul se conserva en las imágenes originales. Composición, contenido, imágenes, rutas y comportamiento se preservan.

**Alcance de adopción:** Inicio, navegación y pie conservan su diseño vigente. Los cuerpos internos mantienen el refinamiento de encabezados de dos columnas, formularios abiertos y una jerarquía más contenida. La reconciliación posterior unifica su familia con la sans de sistema del resto del sitio, sin revertir esos cambios de composición. `src/styles/palette.css` centraliza la paleta. `src/styles/internal-pages.css`, aplicado solo al contenido interno desde `RootLayout.tsx`, mantiene la frontera con Inicio y el marco compartido. Logo, tarifas, rutas, fuentes de datos, validaciones y permisos se conservan. El navbar mantiene verde/blanco y un único estilo global; el pie conserva CTA girasol de radio 12px.

**Key Characteristics:**
- Blanco para lectura y verde bosque para orientación y marco; girasol para acentos.
- Una sans de sistema compartida en Inicio, navbar, footer y cuerpos internos, incluidos controles y precios.
- Regiones amplias, esquinas suaves y listas abiertas; sin tarjetas repetidas para cada dato.
- Imagen original preservada, acciones reales, foco visible y contenido disponible sin animaciones.

## Colors

### Primary

Verde bosque `#0d4a2e`: navegación, tarifario, acciones sobre claro y pie. Hover `#2c5c42`. Los títulos usan tinta verde `#20382b`, con el nombre La Totorilla en bosque. El navbar mantiene su CTA blanca y su estructura existente; no hay variantes visuales por ruta.

### Secondary

Girasol `#ffd264`: CTA de bienvenida, título del tarifario y CTA del pie. El cierre usa salvia en lugar de una franja amarilla completa, para reservar la fuerza del acento. No significa disponibilidad, éxito de pago ni reserva.

### Neutral

Blanco `#ffffff` en el fondo general, las rutas internas y las secciones de Inicio. Salvia `#edf1e7` para hover, quiz y estados puntuales; tinta verde y secundario `#516456` establecen jerarquía. Sobre bosque, texto secundario `#e0e9e3` y reglas `#789485`. El pie comparte el fondo de navegación, no introduce otro verde profundo. La navegación conserva CTA, selección y foco blancos; el pie usa selección girasol y foco blanco. El alias de compatibilidad `--color-cream` también resuelve a blanco.

**The Surface Contrast Rule.** Elegir texto y foco según el fondo. El blanco aumenta el contraste frente al soporte crema anterior. Parejas planas medidas en la revisión cromática previa: secundario/salvia 5.54:1; texto claro/bosque 8.32:1; girasol/bosque 7.20:1; tinta/girasol 8.82:1; reglas sobre bosque 3.13:1. No constituye certificación global ni medición de cada píxel de las fotografías.

## Typography

**Display Font:** todas las superficies comparten la sans nativa del dispositivo. Stack `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`, centralizado en `--site-font-sans` en `src/styles/fonts.css`: permite usar San Francisco en sistemas Apple y la fuente nativa correspondiente en otras plataformas, sin distribuir esas fuentes. Inicio y marco compartido mantienen peso 650; los títulos internos conservan peso 600 y su escala más contenida. Se conserva el logo.

**Body Font:** una única familia nativa para todo el sitio. Lectura 400, datos destacados 500 y énfasis 600. Los precios usan numerales tabulares. Párrafos de hasta 65–70ch. La jerarquía depende de tamaño, peso y espacio, no de mezclar familias entre páginas.

`--font-heading` y `--font-body` resuelven a `--site-font-sans`, también bajo `.internal-routes`. No hay declaraciones `@font-face` activas ni descargas tipográficas para renderizar estas superficies: la lectura no depende de cargar una fuente de red. Los archivos tipográficos anteriores, incluidos Figtree, su licencia y procedencia, se conservan sin cargarse. El SVG descargable del mapa mantiene `system-ui, sans-serif` por portabilidad.

### Hierarchy

Display hasta 4.75rem, títulos de sección hasta 3rem y subtítulos entre 1.3125 y 1.875rem; la lectura base es 1.0625rem. El nombre del parque puede quebrar naturalmente en pantallas estrechas. Los encabezados equilibran líneas y usan tracking contenido; los controles no se convierten en rótulos decorativos.

**The Heading Rule.** El encabezado explica su sección; no necesita una etiqueta ornamental encima.

En rutas internas, el título usa `clamp(2.375rem, 4vw, 3.5rem)`, peso 600, interlínea 1.08 y tracking -0.035em; los títulos de sección llegan a 2.25rem. La introducción usa 1.125rem (1.0625rem en móvil), hasta 56ch en la columna de escritorio y 65ch al apilar. El cuerpo usa 1.0625rem / 1.65. Etiquetas de formulario y campos editables: 1rem; ayudas: .9375rem; leyendas: 1.25rem (1.125rem móvil). Los rótulos cartográficos y herramientas densas mantienen sus tamaños funcionales.

## Layout

Contenedor de hasta 1200px. Márgenes laterales de 40px en escritorio, 24px hasta 1023px y 20px hasta 639px. Ritmo de sección de 70–88px, reducido a 40–48px en móvil. La barra fija reserva 80px en escritorio y 72px por debajo de 1024px; destinos internos con scroll-margin de 108px.

Retículas de dos columnas para datos relacionados, texto e imagen. El directorio práctico pasa a una columna hasta 1023px; las dos listas del tarifario permanecen en el mismo panel y apilan hasta 639px. No separar el parqueo del ingreso al reutilizar este patrón. La bienvenida móvil sitúa la imagen sobre el texto para preservar el motivo visual y su lectura.

La revisión cromática se verificó en Chrome a 320, 390, 768, 1024, 1440 y 1600px, con ancla de tarifas, teclado, foco, hover, menú y acceso directo a `/entradas` en 390 y 1440px. Sin desbordamientos, imágenes rotas ni errores de ejecución en esas pruebas. No acredita otros navegadores ni flujos de producción.

Las rutas internas adoptan el mismo ancho máximo de 1200px y márgenes 40/24/20px. Ritmo vertical de 64px arriba y 88px al cierre, reducido a 36/48px en móvil. Encabezados a dos columnas en escritorio (título e introducción), separados del contenido por una regla; se apilan por debajo de 1024px. El acceso interno conserva su composición de dos columnas propia. Formularios abiertos, sin caja anidada, con ayuda lateral a partir de 1024px y apilada debajo en pantallas menores. Revisión de composición en `.impeccable/review/platform-refinement-finish.md`; unificación tipográfica posterior en `.impeccable/review/font-unification-finish.md` y `font-unification-results.json`. No acredita envíos reales ni OAuth de producción.

## Elevation & Depth

Superficies planas, sin sombras ni velos decorativos: el cambio de color, el espacio y los divisores separan regiones. La imagen de bienvenida aporta profundidad real a la composición. Solo transiciones locales de color de 180ms ease-out, eliminadas con movimiento reducido; no hay contenido oculto tras animaciones de entrada.

## Shapes

Curvas suaves en acciones y fotografías; radios definidos en frontmatter, con una escala menor para móvil. Las filas y disclosures no llevan contenedores individuales. Los enlaces no llevan flechas decorativas.

Las acciones de texto inline usan radio 4px para el hover; los enlaces de sección conservan 6px; las filas activas de navegación usan 8px, también presente en campos del CMS. El radio 1px corresponde únicamente al trazo del indicador «+», no a una superficie.

## Components

### Buttons and links

Girasol sobre claro en la bienvenida; bosque con texto blanco para acciones secundarias de sección. Altura mínima de 52px, no fija; padding y radios según tokens. Ningún clickable usa subrayado, tampoco en hover o selección. Los enlaces de texto usan peso 600 y fondo sutil al pasar el cursor; `text-action` comparte este patrón en reintentos, errores y herramientas. Las acciones independientes mantienen su área mínima de 44px. El estado activo del navbar usa fondo verde `#2c5c42`, color blanco y `aria-current`, sin desplazamiento. Foco de 3px con separación de 5px, bosque sobre claro y girasol dentro del tarifario. En el pie, CTA girasol de al menos 44px y foco blanco.

### Unified tariffs

Un solo panel bosque contiene ingreso y parqueo con títulos explícitos, listas de descripción y precios alineados a la derecha. Filas con numerales tabulares y reglas finas; no píldoras para cada importe. Conserva `useTariffs` y `formatTariff`, sin inventar venta online. La condición de boletería/efectivo permanece visible bajo ambas listas.

### Disclosures

`details`/`summary` nativos, divisores y cabeceras de al menos 76px. Se pueden abrir varios a la vez y operar con teclado. Un indicador «+» cambia a «−» al abrir, sin esconder contenido mediante animaciones. Las curiosidades de fauna comparten estos indicadores.

### Photography and illustration

Dimensiones reservadas, recortes explícitos por pantalla y carga diferida salvo la bienvenida. La imagen original `public/banner.png` se sirve como derivado optimizado `public/home/bienvenida.webp`; no es una nueva fotografía documental. La imagen del mono continúa identificada como ilustrativa. Los sidecars registran origen y transformaciones, sin acreditar derechos desconocidos.

### Navigation and migration boundary

Un único estilo `.site-navbar` se aplica en todas las páginas, sin clases visuales por ruta. Conserva el verde bosque `#0d4a2e`, hover verde `#2c5c42` y blanco en lugar de lima, con la sans de sistema compartida, marca de 22px y CTA de radio 12px. La ruta solo determina el enlace activo; el rol sigue determinando Panel y salida. Estructura fija a ancho completo, alturas, destinos, aria-current, cierre al navegar, Escape con retorno de foco y scroll del menú permanecen. La compensación de espacio en `RootLayout.tsx` y el contenido de las páginas no cambian.

El pie comparte paleta, fuentes y radio de acción con inicio y navegación, conservando sus columnas, enlaces y contenido. Los cuerpos internos también adoptan la guía: acciones rectangulares de curvas suaves, foco bosque, selección girasol, listas abiertas y paneles planos. La migración visual no cambia validaciones, estados ni permisos. El contenedor scoped queda ausente en `/`.

### Internal routes

El mapa usa un esquema SVG de senderos sin fotos y números dinámicos en las coordenadas originales de 1920 × 1080, por solicitud explícita del usuario. Conserva zoom, búsqueda, ubicación y diálogo nativo de ampliación; el recinto 60 permanece sin punto porque no hay coordenadas confirmadas. El PNG original se conserva como referencia. El directorio mantiene fotos fuera del plano; cada ficha de su retícula incorpora el borde verde/ámbar/rojo solicitado y etiqueta textual de disponibilidad, con borde neutro cuando no se pudo verificar. La leyenda acompaña el esquema. La ficha educativa presenta texto sobre blanco junto a la imagen, nunca texto superpuesto; datos y listas abiertos, curiosidades desplegables y quiz sobre salvia. Las imágenes provisionales conservan aviso explícito.

La extensión de fauna añade 54 fichas a las tres originales sin introducir una variante visual. Las 57 páginas nominales del croquis comparten `AnimalPage.tsx` y URLs `/fauna/:slug`. Las fotos y audios prestados llevan avisos independientes; el texto alternativo no identifica la imagen provisional como si fuera la especie de la ficha. La identificación pendiente se explica junto al nombre y la descripción. Tortugas y lagartos tienen páginas separadas; los hotspots de recintos compartidos filtran el directorio por número para elegir el animal correcto. Guía editorial y sustitución manual en `docs/infografias-fauna.md`.

La primera etapa de correcciones de auditoría conserva esta identidad: avisos de tarifario de referencia con reintento, estados de carga/error reales y paginación de documentos de 50 en 50, con totales separados. Los lotes operan solo sobre los IDs confirmados y bloquean acciones simultáneas. El mapa conserva su imagen y coordenadas, con lienzo mínimo de 1600px para evitar solapamientos entre objetivos de 24px; el zoom amplía ese lienzo y el directorio ofrece «Ver ficha» y «Ubicar en mapa». Se mantiene el desplazamiento nativo. Los PNG de las tres fichas originales se conservan; el catálogo y las fichas sirven derivados WebP con procedencia registrada en `public/animals/provenance.json`. No se introduce una nueva composición ni se cambian colores o permisos.

Mesa de Partes y Reclamaciones comparten un formulario abierto sobre blanco, agrupado mediante fieldsets sin numeración ornamental, con ayuda lateral sobre salvia y un panel bosque para el siguiente paso o plazo. Se elimina la caja exterior, no la semántica de formulario. Los errores mantienen semántica roja, resumen, enlaces y foco existentes, sin subrayado y con énfasis semibold. Los controles usan radio 8px y altura mínima 52px, y el borde reutiliza el verde de regla sobre bosque. Las hojas imprimibles conservan sus reglas de impresión.

Comunidad usa salvia para el área de carga y un estado vacío blanco con contorno discontinuo, sin inventar fotos; autores debajo de cada foto en lugar de sobre gradiente. Administración conserva tareas y tabs, con la misma tipografía nativa en cuerpo y campos; el resumen usa columnas de datos abiertas, no tarjetas. Acceso interno y 404 ofrecen salida clara sin nueva ornamentación. El directorio de especies usa dos columnas amplias, una en móvil, y muestra el estado de visita en texto además del borde semántico existente. Los datos de fauna forman una franja de lectura abierta; el cuestionario limita su ancho a 860px para no alargar las respuestas.

Fauna y recintos se administran dentro de los tabs existentes: lista buscable y editor con grupos nativos de identificación, publicación, disponibilidad, recursos, contenido y quiz. Campos a dos columnas en escritorio y una en móvil; acciones de al menos 44px, errores textuales y confirmación escrita para eliminar. El editor de recintos controla número, estado y coordenadas; seleccionar en el esquema tiene alternativa numérica operable con teclado. No cambia la identidad global ni introduce otra variante del navbar. La disponibilidad de visita es independiente de la categoría de conservación.

El editor de fauna mantiene las acciones de guardar, previsualizar y cancelar en una barra sticky bajo el navbar. La previsualización abre un diálogo nativo y reutiliza el contenido de la ficha pública, sin guardar ni publicar; al cerrarlo se restaura el foco y se conservan los campos. El borrado también usa diálogo nativo con confirmación escrita, sin mandar al usuario a una confirmación fuera de pantalla. Los controles de formulario tienen radio de 8px, deliberadamente menor que el de los botones; los subtítulos de elementos repetidos usan 20px. Los rótulos cartográficos de 12px conservan la separación de los puntos originales y las etiquetas de estado usan 14px como texto secundario. Verde `#15803d`, ámbar `#b45309` y rojo `#b91c1c` son colores semánticos de visita/error, no nuevas variantes de marca. El backdrop negro al 55% se reserva para aislar estos diálogos, no como ornamento.

## Do's and Don'ts

### Do:
- **Do** mantener ingreso y parqueo en el mismo bloque de tarifas.
- **Do** conservar la imagen original solicitada y sus recortes legibles por pantalla.
- **Do** reutilizar `--site-font-sans` en todas las superficies, manteniendo la jerarquía propia de cada una; preservar los recursos tipográficos anteriores sin cargarlos.
- **Do** mantener foco visible, numerales tabulares, selección de texto y movimiento reducido.
- **Do** mantener los estilos internos acotados para no alterar la portada al evolucionar herramientas y formularios.

### Don't:
- **Don't** convertir consultar tarifas en comprar o reservar entradas.
- **Don't** introducir variantes cromáticas por ruta: la extensión autorizada comparte la paleta de Inicio sin cambiar colores de estados semánticos.
- **Don't** añadir etiquetas decorativas, cifras sin fuente ni animaciones que oculten contenido.
- **Don't** presentar contenido histórico provisional como validado por la institución.
