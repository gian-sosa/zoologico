# Fichas e infografías de fauna

## Cobertura

El catálogo contiene **57 fichas**: las tres originales (vizcacha, alpaca y vicuña) y 54 nuevas. Cubre todos los nombres de los 57 recintos registrados en `src/features/zoo/map.data.ts`, incluidos los grupos tortugas y lagartos, ahora con fichas separadas.

Cada ficha tiene URL pública estable `/fauna/<slug>`, descripción, cuatro datos clave, hábitat, alimentación, tres curiosidades y un cuestionario de tres preguntas. La ruta dinámica existente crea la página de cada registro, sin duplicar componentes. Puede usarse como destino de un QR; esta entrega no genera ni instala códigos físicos.

- Los nombres equivalentes confirmados, como Margay y Tigrillo margay, comparten ficha.
- Los recintos con varios animales abren `/explora?recinto=<n>#fauna` para elegir la ficha correcta.
- El recinto 60 conserva su ficha y su presencia en el directorio, pero no se inventa una coordenada que no aparece en el croquis.
- El catálogo y las páginas obtienen imágenes del mismo registro.

## Dónde editar

| Archivo | Contenido |
| --- | --- |
| `src/features/animals/animals.data.ts` | Tipos y tres fichas originales |
| `src/features/animals/profiles/mammals.ts` | Mamíferos nuevos |
| `src/features/animals/profiles/birds.ts` | Aves nuevas |
| `src/features/animals/profiles/other.ts` | Tortugas, lagartos y Siwa |
| `src/features/animals/profiles/profile.ts` | Valores comunes, recursos prestados y generación de preguntas |
| `src/features/animals/additional-animals.data.ts` | Composición de las fichas nuevas |

`aliases` permite que nombres plurales o alternativos del croquis resuelvan a la misma ficha. Cada entrada de `learning` contiene título, explicación, pregunta, respuesta correcta y dos distractores; se utiliza tanto para la curiosidad como para el cuestionario. La posición de la respuesta correcta se alterna automáticamente.

## Sustituir fotos y audios

El nuevo gestor de `Panel → Fauna` permite actualizar estos recursos sin editar código una vez aplicadas las migraciones del CMS. Consulta `docs/fauna-administrable.md`. Las instrucciones de archivos que siguen corresponden al catálogo inicial y al modo de respaldo previo a la activación; después de activarlo, Supabase es la fuente de las fichas publicadas.

Por autorización del usuario, las fichas nuevas reutilizan inicialmente `/vizcacha.png` y `/vizcacha.mp3`. No se duplican archivos ni se presentan como recursos auténticos de otras especies. La página muestra avisos explícitos y el texto alternativo también identifica la imagen como provisional.

Para sustituirlos, coloca tus archivos en `public/` y añade estas propiedades **a la entrada concreta**:

```ts
heroImage: '/fauna/puma.webp',
soundFile: '/fauna/puma.mp3',
imageIsPlaceholder: false,
soundIsPlaceholder: false,
soundLabel: 'Sonido de puma',
```

Los avisos de imagen y audio son independientes: retira cada marca solo al sustituir el recurso correspondiente. Las rutas se escriben sin el prefijo `public`. El directorio actualizará la imagen automáticamente. Los PNG originales de vizcacha, alpaca y vicuña se conservan, pero ahora se sirven derivados WebP desde `public/animals/`: hasta 1280px en la ficha y miniaturas de 320px en el directorio. Si sustituyes alguno de esos tres PNG, ejecuta `npm run optimize:animals` para regenerar los derivados y su registro de procedencia. Las rutas personalizadas de otras especies se utilizan sin transformaciones implícitas.

## Revisión científica pendiente

El croquis proporciona nombres comunes, no un inventario taxonómico validado. Las fichas nuevas son contenido educativo inicial; no acreditan una identificación del ejemplar, una dieta veterinaria ni una evaluación institucional. No dar comida a los animales basándose en ellas.

- Los nombres ambiguos se mantienen al nivel de género, familia o grupo con un aviso, sin asignar una especie por suposición. Esto incluye varios primates, venado gris, gato de pajonal, cernícalo y nombres genéricos de loros, pavas y aguiluchos.
- Siwa necesita identificación institucional antes de completar datos biológicos. La página explica esta limitación, sin inventar su taxonomía.
- El nombre Pavo real albino del croquis se conserva, pero el plumaje blanco no permite distinguir albinismo de leucismo por sí solo.
- No se fusionan aguilucho común, aguilucho variable y aguilucho, ni loro andino y loro mercenario, hasta confirmar si los registros representan taxones equivalentes.
- La conservación de las fichas nuevas figura como pendiente de revisión. Tras verificar el taxón y una evaluación vigente, se pueden establecer `conservationStatus` y `statusLevel` en la entrada. No se han consultado evaluaciones UICN en tiempo real para esta entrega.

Validar la identidad contra el registro del parque y la taxonomía con referencias como [Catalogue of Life](https://www.catalogueoflife.org/), [Mammal Diversity Database](https://www.mammaldiversity.org/), [IOC World Bird List](https://www.worldbirdnames.org/) y [Reptile Database](https://reptile-database.reptarium.cz/). Para conservación consultar la evaluación y fecha de la especie correcta en [UICN](https://www.iucnredlist.org/). Estos enlaces son recursos de revisión, no certificación del contenido ni prueba de consulta individual.

## Comprobación local

```sh
npm test
npm run test:animals
npm run test:photos
npm run build
```

Las pruebas del catálogo comprueban cobertura completa del croquis, enlaces y recintos compartidos, alias, separación de grupos, preguntas, recursos existentes y sustitución manual independiente. No contactan servicios de producción.

Comprobación realizada sobre el build local: 10 pruebas de fauna y 11 de fotos satisfactorias, compilación correcta y lint sin hallazgos en los archivos de esta entrega. En Chrome se comprobaron las 57 páginas a 390 y 1440px y cuatro páginas representativas a 320, 768 y 1024px: 126 combinaciones sin desbordamientos. Se completaron los 57 cuestionarios con reinicio, se abrieron curiosidades, se probaron todos los recintos compartidos, búsqueda por alias, navegación desde un hotspot, reproducción/pausa del audio provisional y ruta inexistente. No se observaron errores de ejecución del navegador. No es una validación científica ni una prueba de producción.
