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

**OWN-WORLD:** Hereda bosque, crema, salvia y girasol, Bricolage Grotesque y Source Sans 3 de Inicio. Contenedores de 1200px, acciones de 12px, paneles de 20px, divisores en lugar de cajas por dato. Colores semánticos de error y estados conservados. Uso habitual en móvil al aire libre y escritorio: fondo claro, controles legibles.

**STORY:** Tarifas de ingreso y parqueo juntas; mapa antes del directorio; especie antes del aprendizaje; formulario y ayuda lateral claramente separados. Ningún cambio de datos, permisos, destinos, validación o contratos de red.

**FIRST VIEWPORT:** Títulos alineados a la izquierda con descripción legible y margen generoso. Tarifas: panel bosque unificado a la derecha de horario y ubicación. Explora: accesos y mapa inmediatamente disponibles. Comunidad: formulario salvia seguido del muro real. Formularios: documento blanco y ayuda sobre crema. Ficha: texto crema separado de ilustración, sin texto superpuesto ilegible. Administración: herramientas y estados por encima del adorno.

**FORM:** Extensión de superficies existentes con composición derivada de la tarea, dirección fijada por el encargo; no ronda de identidad ni sorteo. Code-led. Firma: filas de datos abiertas, acciones bosque y orientación salvia. Sin nuevos rasters.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Cierre

Revisión local inline `ship` en `.impeccable/review/internal-finish.md`, tras fallo del reviewer por límite de profundidad. Dos rondas visuales, 40 combinaciones ruta/ancho, tabs administrativos con fixture y pruebas de interacción en `internal-checks.cjs` / `internal-results.json`. Build y 11 pruebas de fotos pasan. Documentación de adopción reconciliada en DESIGN.md; sidecar preexistente obsoleto preservado, sin reparación de drift no solicitada. No se generaron rasters ni se tocaron Inicio, APIs, datos o permisos.
