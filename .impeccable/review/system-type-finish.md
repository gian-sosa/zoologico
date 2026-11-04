# Tipografía de sistema, blanco y acciones sin subrayado

## Alcance y procedimiento

Encargo delegado: «cambiar la tipografía a uno parecido al que usa Apple en su sistema, uno moderno como Inter o San Francisco. El fondo que ya no sea crema. Que sea blanco. Quitar los underline de los clickables». La dirección se infiere de ese encargo explícito, sin segunda entrevista. Se ejecutó `impeccable context` una sola vez y se leyeron DESIGN.md, los briefs de Inicio, navegación y rutas internas, typeset y craft-floor.

Durante la inspección aparecieron cambios de UI simultáneos que implementaban el encargo. Se preservaron: esta revisión no los sobrescribió ni atribuye su autoría. Se descartó la descarga auxiliar de Inter al comprobar que la implementación concurrente eligió la pila nativa sin descargas.

## Resultado observado

- Pila compartida `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` en títulos y texto. Usa la tipografía nativa; no incorpora Inter ni distribuye San Francisco.
- Fondos principales de Inicio y rutas internas blancos; imágenes, bosque, girasol, salvia de controles y estados semánticos conservados.
- Enlaces y botones sin subrayado en las páginas visitadas; estado activo de navegación mediante fondo, `aria-current` preservado.
- Foco de 3px en enlace de portada; menú móvil abre, tiene estado activo sin subrayado y cierra con Escape.

## Evidencia

`system-type-checks.cjs` y `system-type-results.json`: 45 combinaciones, nueve rutas (`/`, `/entradas`, `/explorar`, `/fauna/vizcacha`, `/blog`, `/mesadepartes`, `/libro-de-reclamaciones`, `/administracion`, `/404`) × cinco anchos (320, 390, 768, 1024, 1440px), en Chrome local. Sin overflow de documento, imágenes rotas ni errores JavaScript. Fuentes de cuerpo/título iguales y fondo blanco comprobados por estilos computados. Ningún enlace o botón visible con subrayado en reposo.

Se abrieron e inspeccionaron las nueve capturas `system-type-{home,entradas,mesa,claims}-{390,1440}.png` y `system-type-mobile-menu.png`. No hay regiones vacías, solapamientos de texto ni recortes de contenido atribuibles al ajuste. La captura del menú refleja un desplegable fijo sobre una página desplazada, no un documento desde arriba.

`npm run build` pasa. `npm run lint` termina sin errores y con advertencias en componentes y herramientas existentes.

## Detector y límites

El detector final de los archivos afectados solo devuelve avisos: radios 4px/8px de interacción nuevos, radio 1px de indicador existente, rojo semántico existente y extremo tipográfico 4.25rem existente. No justifican alterar colores de error ni rediseñar controles. Registrar los nuevos radios al reconciliar DESIGN.md es apropiado; la documentación aún describe las fuentes anteriores, crema y enlaces subrayados. El sidecar preexistente también está desactualizado; no se reparó como efecto secundario.

No se comprobaron envíos reales, autorización administrativa, Safari, iOS ni renderizado real de San Francisco. La igualdad de familia computada comprueba la pila CSS, no acredita una fuente concreta fuera de Chrome/Windows.

## Dictamen

**ship al alcance visual inspeccionado.** El encargo está reflejado en el código concurrente y el render local; queda al responsable de implementación reconciliar las decisiones duraderas en DESIGN.md y sus briefs, sin ampliar el ajuste a funcionalidades o contenido.
