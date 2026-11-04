---
version: 1
slug: internal-routes
primary_target: src/styles/internal-pages.css
related_targets: [src/pages/TicketsPage.tsx, src/pages/MapaPage.tsx, src/pages/AnimalPage.tsx, src/pages/CommunityPage.tsx, src/pages/MesaDePartesPage.tsx, src/pages/ClaimsPage.tsx, src/pages/AdminLoginPage.tsx, src/pages/AdminDashboardPage.tsx, src/pages/NotFoundPage.tsx]
---

# Rutas internas — la misma guía de paseo

Modes: Operate (mapa, formularios, acceso y administración), Read (tarifas y fichas), Experience (comunidad). Extensión de la identidad fijada por Inicio, no una nueva identidad. Como encargo delegado se infiere la dirección del brief explícito, sin segunda entrevista al usuario principal. HomePage.tsx y HomePage.css quedan intactos.

## Direction contract

**THESIS:** Una visita continua: pasar de la bienvenida a consultar, explorar o presentar un documento sin cambiar de sitio visual. Rechaza los títulos centrados, píldoras y tarjetas anidadas del sistema anterior.

**OWN-WORLD:** Hereda blanco, bosque, salvia funcional y girasol de Inicio. Comparte su sans nativa mediante `--site-font-sans`, sin descargar fuentes; la unificación posterior sustituye Figtree sin revertir la jerarquía refinada: lectura 17px/1.65, títulos 38–56px/600, secciones 28–36px/600, controles 16px y ayudas 15px. Inicio, navbar y footer mantienen exactamente sus familias y diseño vigentes. Clickables sin subrayados; énfasis semibold, hover de superficie y foco visible. Contenedores de 1200px, acciones de 12px, paneles de 16–20px, campos de 8px y divisores en lugar de cajas por dato. Colores semánticos de error y estados conservados. Uso habitual en móvil al aire libre y escritorio: fondo claro, controles legibles.

**STORY:** Tarifas de ingreso y parqueo juntas; mapa antes del directorio; especie antes del aprendizaje; formulario y ayuda lateral claramente separados. Ningún cambio de datos, permisos, destinos, validación o contratos de red.

**FIRST VIEWPORT:** Título e introducción en dos columnas de escritorio, con una regla que separa cabecera y tarea; se apilan antes de 1024px. Tarifas: panel bosque unificado a la derecha de horario y ubicación. Explora: accesos y mapa inmediatamente disponibles; directorio de dos columnas, una en móvil, con estado textual visible. Comunidad: formulario salvia seguido del muro real, sin poblar estados vacíos con fotos inventadas. Formularios: documento abierto sobre blanco y ayuda sobre salvia, sin caja exterior anidada. Ficha: texto sobre blanco separado de ilustración, sin texto superpuesto ilegible; datos abiertos y quiz de ancho de lectura. Administración: herramientas y estados por encima del adorno.

**FORM:** Extensión de superficies existentes con composición derivada de la tarea, dirección fijada por el encargo; no ronda de identidad ni sorteo. Code-led. Firma: filas de datos abiertas, acciones bosque y orientación salvia. Sin nuevos rasters.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Cierre

Revisión local inline `ship` en `.impeccable/review/internal-finish.md`, tras fallo del reviewer por límite de profundidad. Dos rondas visuales, 40 combinaciones ruta/ancho, tabs administrativos con fixture y pruebas de interacción en `internal-checks.cjs` / `internal-results.json`. Build y 11 pruebas de fotos pasan. Documentación de adopción reconciliada en DESIGN.md; sidecar preexistente obsoleto preservado, sin reparación de drift no solicitada. No se generaron rasters ni se tocaron Inicio, APIs, datos o permisos.

Refinamiento posterior de tipografía, blanco y enlaces, también aplicado a Inicio: `.impeccable/review/type-system-finish.md`. Solo presentación; sin cambios de datos, validaciones ni permisos.

Nuevo refinamiento de plataforma delegado, con navbar, footer y portada preservados: `.impeccable/review/platform-refinement-finish.md`. Figtree local y ajustes de jerarquía y composición solo en cuerpos internos; conserva Inicio completo. Se verifican comparaciones de píxeles de las tres regiones protegidas, 45 combinaciones de ruta/ancho y tareas de mapa, formularios y ficha. No se modifican APIs, datos, validaciones ni permisos.

Unificación final autorizada por el usuario al resolver la discrepancia entre encargos: `.impeccable/review/font-unification-finish.md`. Sustituye únicamente la familia Figtree del refinamiento anterior por la sans nativa compartida; mantiene su jerarquía, composición y formularios. Se eliminan sus declaraciones `@font-face`, no los activos existentes. Verificación local: 45 combinaciones públicas, 14 vistas administrativas con fixture, lectura al 200% en tres rutas, foco, menú y errores; sin peticiones de fuentes ni desbordamiento en esas comprobaciones. DESIGN.md refleja esta decisión final; los informes anteriores quedan como historial.
