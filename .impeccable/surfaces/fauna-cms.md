---
version: 1
slug: fauna-cms
primary_target: src/pages/MapaPage.tsx
related_targets: [src/features/catalog/FaunaManager.tsx, src/features/catalog/SpeciesEditor.tsx, src/features/catalog/EnclosureEditor.tsx, src/features/catalog/catalog.css, src/pages/AnimalPage.tsx, src/pages/AdminDashboardPage.tsx]
---

# Fauna administrable y mapa esquemático

Mode: Operate. Dirección fijada por el usuario: sin fotos dentro del mapa, solo senderos y números, conservando exactamente las coordenadas. Las imágenes siguen en el directorio y las fichas. La identidad global permanece intacta.

## Direction contract

**THESIS:** orientar sin ruido visual y actualizar contenido sin editar código. Los números son datos, no píxeles impresos.

**OWN-WORLD:** bosque, crema y salvia existentes; verde, ámbar y rojo para disponibilidad y mantenimiento, con etiquetas. Formularios nativos, listas y divisores, fuentes existentes.

**STORY:** mapa → especie → ficha; administrador → ficha o recinto → edición → guardado confirmado. Recintos compartidos conservados. Estado inicial disponible por confirmación explícita.

**FIRST VIEWPORT:** encabezado y accesos existentes, esquema desplazable con zoom y números. Leyenda bajo el esquema. Administración conserva navbar y tabs; editor agrupado por identificación, recursos, contenido y quiz.

**FORM:** extensión code-led fijada por la tarea y el usuario; sin sorteo de identidad. Senderos SVG trazados manualmente desde el croquis, coordenadas originales de 1920 × 1080; el recinto 60 sigue sin punto. Firma: el mismo número editable conecta recinto y ficha. Sin nuevos rasters.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
