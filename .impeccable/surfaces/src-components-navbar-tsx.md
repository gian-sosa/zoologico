---
version: 1
slug: "src-components-navbar-tsx"
primary_target: "src/components/Navbar.tsx"
related_targets: ["src/components/Navbar.css","src/app/RootLayout.tsx","src/styles/fonts.css"]
---

# Navegación global

Modo: Operate. Componente compartido para visitantes y personal autorizado.
Alcance confirmado: mantener enlaces, logo, CTA y permisos; barra fija al borde superior y de ancho completo, con menú móvil.

## Direction contract

THESIS: una franja de orientación continua, no una pastilla flotante. Los destinos existentes siguen disponibles en todas las rutas.

OWN-WORLD: conservar el verde bosque (#0d4a2e), hover verde #2c5c42 y acentos blancos, sin lima ni variante azul/dorada. Por indicación posterior del usuario, el navbar debe ser idéntico en todas las páginas: comparte la sans de sistema de Inicio, mediante `--site-font-sans`, marca de 22px y CTA con radio de 12px. No hay variantes visuales por ruta; solo cambia el enlace activo. El refinamiento vigente también autoriza blanco y fuente de sistema en el contenido de las páginas.

Actualización de armonía cromática: esos colores ahora se resuelven desde `src/styles/palette.css`, compartida con inicio y pie. El separador y borde de menú usan `#789485` (3.13:1 sobre bosque). La CTA sigue blanca; hover salvia `#edf1e7`. El nuevo encargo autoriza recolorear el cuerpo de inicio y el pie, no los cuerpos de las rutas internas.

STORY: reconocer el parque, identificar la sección actual y abrir la información de visita. Panel y salida aparecen solo para administradores.

FIRST VIEWPORT: barra de 80px en escritorio y 72px en móvil, pegada a los tres bordes superiores del viewport; marca a la izquierda, destinos al centro y CTA blanca con texto verde a la derecha. En móvil, botón de menú y desplegable continuo de ancho completo, con desplazamiento propio si hace falta.

FORM: extensión local del sistema confirmado, no una nueva superficie ni identidad; concept-seed no aplica a esta extensión y no se ejecutó. Interacción distintiva: sección actual con fondo verde hover y texto blanco, sin subrayados; menú móvil con filas abiertas. Escape cierra y devuelve el foco al disparador.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Verificar anchos 320–1600px, navegación, CTA, teclado, foco, cierre, scroll y acceso directo a páginas internas. No se crean ni alteran imágenes.
