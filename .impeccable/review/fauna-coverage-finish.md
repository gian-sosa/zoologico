# Cobertura de infografías de fauna

## Veredicto local: ship con contenido pendiente explícito

Se extiende la ficha existente, sin sustituir el diseño de rutas internas ni tocar Inicio, navegación, APIs o permisos. Se añaden 54 páginas de datos a las tres originales: cobertura nominal de los 57 animales o grupos del croquis, no 57 especies científicamente confirmadas.

## Comprobaciones

- Build de producción local correcto.
- 10 pruebas de catálogo y 11 pruebas de fotos superadas.
- Lint de los archivos afectados sin hallazgos; detector mecánico sin hallazgos.
- 126 comprobaciones de ruta/ancho en Chrome: todas las páginas a 390 y 1440px, más Puma, Guacamayo escarlata, Tortugas y Siwa a 320, 768 y 1024px.
- Las 57 páginas muestran datos, listas, tres curiosidades y tres preguntas. Los 57 cuestionarios se completan y reinician.
- Recursos presentes, imágenes cargadas, avisos independientes de imagen/audio y avisos de identidad ambigua visibles.
- Directorio completo, búsqueda por alias, deduplicación de nombres equivalentes y selección de todas las fichas de cada recinto compartido.
- Reproducción y pausa real del audio provisional; ruta desconocida con 404; sin errores JS observados.
- Inspección visual de capturas de Puma, Guacamayo escarlata, Tortugas y Siwa: tipografía y paleta compartidas, lectura móvil, avisos legibles y sin texto sobre imágenes. Evidencia temporal en `C:/Users/gian/AppData/Local/Temp/opencode/animal-*.png` y `animal-profile-results.json`.

## Límites

Revisión inline, no independiente. No se generaron imágenes nuevas: se reutiliza la foto y el audio de vizcacha por autorización del usuario. Su origen o licencia no se revalida aquí. Los nombres insuficientes para identificar una especie no reciben taxonomía inventada; Siwa sigue pendiente de identificación. La conservación de las fichas nuevas se marca pendiente de revisión. No se verifican dominio definitivo, QR físicos, envíos, OAuth ni producción.

Documentación de mantenimiento: `docs/infografias-fauna.md`. El sidecar de diseño preexistente no se repara como efecto secundario.
