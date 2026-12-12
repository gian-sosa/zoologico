# Distribución geográfica de fauna

## Editar una ficha

En **Fauna → Editar ficha → Distribución geográfica**, elige países o departamentos
desde el mapa o el buscador. Al elegir un departamento se incluye Perú. La selección
territorial es obligatoria solo si hay un mapa. Añade la fuente HTTPS y, si están
documentadas, las altitudes en metros. Revisa **Previsualizar ficha** y pulsa
**Guardar ficha**. Para retirar el mapa utiliza **Quitar mapa** y guarda.

El atlas se precarga por nombre científico o taxón de referencia. Las modificaciones
se guardan en `profile.distribution` con el mismo control de versión y permisos del
catálogo. Un valor `null` oculta el mapa; si falta el campo se consulta el atlas.
No se duplican geometrías en los perfiles ni se requiere cambiar el esquema.

## Datos y límites

- Corte de consulta: 11 de diciembre de 2026. Las 57 fichas corresponden a 53 taxones
  distintos, contando las referencias educativas. Si el ejemplar no está identificado,
  el mapa describe la especie de referencia. El pavo blanco comparte la distribución
  de *Pavo cristatus*. La alpaca representa crianza, no distribución silvestre.
- [GBIF](https://www.gbif.org/): selección de países con observaciones humanas de
  presencia georreferenciadas sin incidencias geográficas declaradas. Se excluyen
  territorios fuera de las zonas de interés al preparar cada ficha. Para el halcón
  peregrino se muestran todos los territorios de la consulta disponibles en el mapa.
  Los registros pueden incluir migraciones, introducciones o animales cautivos.
  No son polígonos de distribución natural, ni un censo ni una prueba de ausencia.
- En Perú se incluyen divisiones administrativas de primer nivel con al menos tres
  registros por unidad GADM en la consulta y Perú seleccionado. Lima y Lima Provincia
  se representan juntas. Callao se incluye como provincia constitucional. El umbral
  es editorial, no una medida de abundancia o de independencia de las observaciones.
- Altitudes: intervalos completos en metros de [Animal Diversity Web](https://animaldiversity.org/).
  Para el [loro andino](https://parrots.org/encyclopedia/andean-parakeet/) se indica
  la franja habitual del World Parrot Trust, no los avistamientos extremos.
- Límites simplificados de [Natural Earth](https://www.naturalearthdata.com/),
  versión 5.1.2, dominio público. Países a 1:50 millones y Perú a 1:10 millones.
  La Guayana Francesa se muestra aparte. La cartografía es ilustrativa.

## Actualizar las fuentes

1. `node scripts/collect-distribution.mjs --refresh` consulta GBIF y Animal Diversity
   Web. Sin `--refresh` se reutilizan las consultas completas en `artifacts/distribution`.
2. Revisar los resultados, los nombres científicos y la selección editorial en
   `scripts/build-distribution-data.mjs`. Ejecutar `node scripts/build-distribution-data.mjs`
   y revisar el cambio en `src/features/animals/distribution.json`.
3. Solo para renovar límites: `node scripts/build-distribution-maps.mjs`. Genera
   la cartografía local y los nombres que usan el editor y el validador.
4. `node --test tests/distribution.test.mjs` y `npm run test:e2e -- tests/e2e/distribution.spec.mjs`.
