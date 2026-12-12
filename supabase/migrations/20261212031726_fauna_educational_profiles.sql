-- Contenido educativo basado en las especies de referencia ya documentadas.
-- Versión sincronizada con el historial remoto de Supabase.
-- Solo sustituye valores originales exactos: conserva ediciones del CMS y todos
-- los recursos multimedia, categorías, nombres, estados y recintos.
-- Generado con: node scripts/build-animal-education-migration.mjs <archivo.sql>
with patches as (
  select * from jsonb_to_recordset($education$
[
  {
    "slug": "buho-americano",
    "scientific_name": "Bubo sp.",
    "field": "identificationNote",
    "previous": "Se debe confirmar la especie: el nombre común y las clasificaciones regionales no identifican por sí solos al ejemplar.",
    "replacement": "Referencia educativa: Bubo virginianus."
  },
  {
    "slug": "cernicalo",
    "scientific_name": "Falco sp.",
    "field": "identificationNote",
    "previous": "El croquis no indica la especie de cernícalo. Se presentan rasgos generales de estos pequeños halcones.",
    "replacement": "Referencia educativa: Falco sparverius."
  },
  {
    "slug": "cernicalo",
    "scientific_name": "Falco sp.",
    "field": "description",
    "previous": "Los cernícalos son pequeños halcones de alas puntiagudas. Buscan insectos y pequeños vertebrados desde perchas o durante el vuelo. Ocupan distintos ambientes abiertos; la especie del parque debe confirmarse antes de precisar su distribución.",
    "replacement": "El cernícalo americano es un pequeño halcón de alas puntiagudas y cola larga. Observa el suelo desde postes y ramas para localizar insectos, lagartijas y pequeños mamíferos. También puede mantenerse brevemente en el aire batiendo las alas mientras busca una presa."
  },
  {
    "slug": "loro-cabeza-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "identificationNote",
    "previous": "El nombre cabeza roja se aplica a distintas aves. No se asigna un nombre binomial sin verificar al ejemplar.",
    "replacement": "Referencia educativa: Psittacara erythrogenys."
  },
  {
    "slug": "loro-cabeza-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "tagline",
    "previous": "Conocerlo empieza por identificarlo",
    "replacement": "Rojo y verde en los bosques secos"
  },
  {
    "slug": "loro-cabeza-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "description",
    "previous": "El croquis identifica a esta ave como loro cabeza roja. Los loros tienen pico curvo y patas que ayudan a sujetarse y manipular alimentos. Es necesario confirmar la especie para detallar su distribución, dieta particular y estado de conservación.",
    "replacement": "El loro cabeza roja es un ave de cuerpo verde, cola alargada y una llamativa zona roja en la cabeza del adulto. Es originario del oeste de Ecuador y el noroeste de Perú. Se desplaza en bandadas y utiliza su pico curvo para abrir semillas y comer frutos."
  },
  {
    "slug": "loro-cabeza-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Loros"
      },
      {
        "label": "Actividad",
        "value": "Generalmente diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Pico",
        "value": "Curvo"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Loros"
      },
      {
        "label": "Actividad",
        "value": "Diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Plumaje adulto",
        "value": "Cabeza roja y cuerpo verde"
      }
    ]
  },
  {
    "slug": "loro-cabeza-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "habitat",
    "previous": [
      "Ambiente natural pendiente de precisar según la especie"
    ],
    "replacement": [
      "Bosques secos de Ecuador y Perú",
      "Matorrales y zonas arboladas"
    ]
  },
  {
    "slug": "loro-cabeza-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "diet",
    "previous": [
      "Frutos y semillas en muchas especies de loros",
      "Dieta específica pendiente de identificación"
    ],
    "replacement": [
      "Frutos",
      "Semillas",
      "Flores"
    ]
  },
  {
    "slug": "loro-cabeza-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Pico curvo",
        "detail": "El pico curvo es una característica de los loros y ayuda a manipular alimentos."
      },
      {
        "title": "Patas hábiles",
        "detail": "Muchos loros utilizan una pata para sujetar alimentos mientras comen."
      },
      {
        "title": "Identificación necesaria",
        "detail": "El nombre común por sí solo no permite establecer una categoría de conservación."
      }
    ],
    "replacement": [
      {
        "title": "Pico curvo",
        "detail": "El pico curvo es una característica de los loros y ayuda a manipular alimentos."
      },
      {
        "title": "Patas hábiles",
        "detail": "Muchos loros utilizan una pata para sujetar alimentos mientras comen."
      },
      {
        "title": "Vida en bandada",
        "detail": "Las llamadas ayudan a mantener el contacto entre los miembros de la bandada."
      }
    ]
  },
  {
    "slug": "loro-cabeza-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Qué forma tiene el pico de los loros?",
        "options": [
          "Curva",
          "Una trompa larga",
          "Un tubo sin mandíbula"
        ],
        "correctIndex": 0,
        "explanation": "El pico curvo es una característica de los loros y ayuda a manipular alimentos."
      },
      {
        "question": "¿Qué pueden hacer con las patas?",
        "options": [
          "Respirar con branquias",
          "Sujetar alimentos",
          "Producir plumas"
        ],
        "correctIndex": 1,
        "explanation": "Muchos loros utilizan una pata para sujetar alimentos mientras comen."
      },
      {
        "question": "¿Qué falta para precisar su conservación?",
        "options": [
          "Elegir una foto cualquiera",
          "Contar los colores del sitio",
          "Confirmar la especie"
        ],
        "correctIndex": 2,
        "explanation": "El nombre común por sí solo no permite establecer una categoría de conservación."
      }
    ],
    "replacement": [
      {
        "question": "¿Qué forma tiene el pico de los loros?",
        "options": [
          "Curva",
          "Una trompa larga",
          "Un tubo sin mandíbula"
        ],
        "correctIndex": 0,
        "explanation": "El pico curvo es una característica de los loros y ayuda a manipular alimentos."
      },
      {
        "question": "¿Qué pueden hacer con las patas?",
        "options": [
          "Respirar con branquias",
          "Sujetar alimentos",
          "Producir plumas"
        ],
        "correctIndex": 1,
        "explanation": "Muchos loros utilizan una pata para sujetar alimentos mientras comen."
      },
      {
        "question": "¿Para qué utiliza sus llamadas?",
        "options": [
          "Para respirar bajo el agua",
          "Para producir semillas",
          "Para comunicarse con la bandada"
        ],
        "correctIndex": 2,
        "explanation": "Las llamadas ayudan a mantener el contacto entre los miembros de la bandada."
      }
    ]
  },
  {
    "slug": "guaman",
    "scientific_name": "Ave rapaz · especie por confirmar",
    "field": "identificationNote",
    "previous": "Guamán es un nombre local que no permite identificar con certeza una especie. La ficha se limita a rasgos generales de aves rapaces.",
    "replacement": "Referencia educativa: Buteo albigula."
  },
  {
    "slug": "guaman",
    "scientific_name": "Ave rapaz · especie por confirmar",
    "field": "tagline",
    "previous": "Un nombre local por reconocer",
    "replacement": "Una mirada atenta sobre el bosque andino"
  },
  {
    "slug": "guaman",
    "scientific_name": "Ave rapaz · especie por confirmar",
    "field": "description",
    "previous": "El croquis utiliza el nombre Guamán para una de sus aves rapaces. Las rapaces presentan pico curvo y patas adaptadas a sujetar alimento. La confirmación de su identidad permitirá completar una descripción específica sin confundirla con otros aguiluchos del parque.",
    "replacement": "Esta rapaz de garganta clara recorre bosques y laderas montañosas de Sudamérica. Sus alas le permiten planear mientras busca pequeños animales, y sus garras curvas le ayudan a sujetar las presas. Algunas poblaciones realizan viajes estacionales entre zonas de reproducción y alimentación."
  },
  {
    "slug": "guaman",
    "scientific_name": "Ave rapaz · especie por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Aves rapaces"
      },
      {
        "label": "Actividad",
        "value": "Pendiente de identificación"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Identificación",
        "value": "Pendiente"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Aves rapaces"
      },
      {
        "label": "Actividad",
        "value": "Diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Garganta",
        "value": "Clara"
      }
    ]
  },
  {
    "slug": "guaman",
    "scientific_name": "Ave rapaz · especie por confirmar",
    "field": "habitat",
    "previous": [
      "Pendiente de precisar según la especie"
    ],
    "replacement": [
      "Bosques montanos",
      "Laderas y bordes de bosque"
    ]
  },
  {
    "slug": "guaman",
    "scientific_name": "Ave rapaz · especie por confirmar",
    "field": "diet",
    "previous": [
      "Alimentos de origen animal",
      "Presas específicas pendientes de identificación"
    ],
    "replacement": [
      "Pequeños mamíferos",
      "Aves",
      "Otros pequeños vertebrados"
    ]
  },
  {
    "slug": "guaman",
    "scientific_name": "Ave rapaz · especie por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Nombre local",
        "detail": "Un mismo nombre local puede aplicarse a más de una especie."
      },
      {
        "title": "Pico de rapaz",
        "detail": "El pico curvo ayuda a las rapaces a desgarrar su alimento."
      },
      {
        "title": "Datos responsables",
        "detail": "Es necesario confirmar la especie antes de atribuirle una distribución o amenaza concreta."
      }
    ],
    "replacement": [
      {
        "title": "Vista de cazador",
        "detail": "La vista le ayuda a detectar pequeños animales entre la vegetación."
      },
      {
        "title": "Pico de rapaz",
        "detail": "El pico curvo ayuda a las rapaces a desgarrar su alimento."
      },
      {
        "title": "Viajes estacionales",
        "detail": "Algunas poblaciones se desplazan entre regiones durante el año."
      }
    ]
  },
  {
    "slug": "guaman",
    "scientific_name": "Ave rapaz · especie por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Un nombre local siempre identifica una sola especie?",
        "options": [
          "No necesariamente",
          "Sí, sin excepciones",
          "Solo si tiene cinco letras"
        ],
        "correctIndex": 0,
        "explanation": "Un mismo nombre local puede aplicarse a más de una especie."
      },
      {
        "question": "¿Qué facilita el pico curvo?",
        "options": [
          "Respirar bajo el agua",
          "Desgarrar alimento",
          "Filtrar néctar como una flor"
        ],
        "correctIndex": 1,
        "explanation": "El pico curvo ayuda a las rapaces a desgarrar su alimento."
      },
      {
        "question": "¿Qué se debe hacer antes de asignar una categoría de amenaza?",
        "options": [
          "Usar la de cualquier otra ave",
          "Adivinarla por el recinto",
          "Confirmar la identificación"
        ],
        "correctIndex": 2,
        "explanation": "Es necesario confirmar la especie antes de atribuirle una distribución o amenaza concreta."
      }
    ],
    "replacement": [
      {
        "question": "¿Qué sentido utiliza para localizar presas?",
        "options": [
          "La vista",
          "El gusto de las plumas",
          "La ecolocalización submarina"
        ],
        "correctIndex": 0,
        "explanation": "La vista le ayuda a detectar pequeños animales entre la vegetación."
      },
      {
        "question": "¿Qué facilita el pico curvo?",
        "options": [
          "Respirar bajo el agua",
          "Desgarrar alimento",
          "Filtrar néctar como una flor"
        ],
        "correctIndex": 1,
        "explanation": "El pico curvo ayuda a las rapaces a desgarrar su alimento."
      },
      {
        "question": "¿Qué hacen algunas poblaciones al cambiar la estación?",
        "options": [
          "Cambian sus plumas por escamas",
          "Dejan de necesitar alimento",
          "Se desplazan entre regiones"
        ],
        "correctIndex": 2,
        "explanation": "Algunas poblaciones se desplazan entre regiones durante el año."
      }
    ]
  },
  {
    "slug": "aguilucho-comun",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "identificationNote",
    "previous": "El croquis distingue aguilucho común, variable y aguilucho. Se mantienen fichas separadas hasta verificar si son especies distintas o nombres equivalentes.",
    "replacement": "Referencia educativa: Geranoaetus polyosoma."
  },
  {
    "slug": "aguilucho-comun",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "tagline",
    "previous": "Observar antes de identificar",
    "replacement": "Un cazador de los paisajes abiertos"
  },
  {
    "slug": "aguilucho-comun",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "description",
    "previous": "Aguilucho común es el nombre que figura en el croquis. Las aves llamadas aguiluchos suelen ser rapaces de actividad diurna que buscan pequeños animales. Esta ficha mantiene abierta la identificación para no confundir a sus ejemplares con otras rapaces del parque.",
    "replacement": "El aguilucho común es una rapaz sudamericana que vigila el terreno desde el aire o desde una percha elevada. Su plumaje puede cambiar según la edad y el individuo. Caza pequeños mamíferos, reptiles y otras presas en pastizales, matorrales y laderas de montaña."
  },
  {
    "slug": "aguilucho-comun",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Aves rapaces"
      },
      {
        "label": "Actividad",
        "value": "Generalmente diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Identificación",
        "value": "Pendiente"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Aves rapaces"
      },
      {
        "label": "Actividad",
        "value": "Diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Plumaje",
        "value": "Variable entre individuos"
      }
    ]
  },
  {
    "slug": "aguilucho-comun",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "habitat",
    "previous": [
      "Pendiente de precisar según la especie"
    ],
    "replacement": [
      "Pastizales",
      "Matorrales",
      "Laderas de montaña"
    ]
  },
  {
    "slug": "aguilucho-comun",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "diet",
    "previous": [
      "Pequeños animales, según la especie"
    ],
    "replacement": [
      "Pequeños mamíferos",
      "Reptiles",
      "Otras presas pequeñas"
    ]
  },
  {
    "slug": "aguilucho-comun",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Una familia de rapaces",
        "detail": "Los aguiluchos se incluyen entre las rapaces de la familia Accipitridae."
      },
      {
        "title": "Observar con cuidado",
        "detail": "El plumaje, la forma y otros rasgos ayudan a los especialistas a identificar aves."
      },
      {
        "title": "Sin suposiciones",
        "detail": "La categoría de conservación debe corresponder a una especie identificada."
      }
    ],
    "replacement": [
      {
        "title": "Una familia de rapaces",
        "detail": "Los aguiluchos se incluyen entre las rapaces de la familia Accipitridae."
      },
      {
        "title": "Perchas de vigilancia",
        "detail": "Las ramas y postes elevados le ofrecen una buena vista del suelo."
      },
      {
        "title": "Distintos plumajes",
        "detail": "El plumaje varía entre individuos y también cambia con la edad."
      }
    ]
  },
  {
    "slug": "aguilucho-comun",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Qué tipo de ave es un aguilucho?",
        "options": [
          "Un ave rapaz",
          "Un loro",
          "Un pato"
        ],
        "correctIndex": 0,
        "explanation": "Los aguiluchos se incluyen entre las rapaces de la familia Accipitridae."
      },
      {
        "question": "¿Qué puede ayudar a identificar un ave?",
        "options": [
          "El tamaño de la página",
          "Su plumaje y forma",
          "El color del botón de audio"
        ],
        "correctIndex": 1,
        "explanation": "El plumaje, la forma y otros rasgos ayudan a los especialistas a identificar aves."
      },
      {
        "question": "¿Por qué se deja pendiente su conservación?",
        "options": [
          "Todas las rapaces tienen la misma categoría",
          "No existen aves silvestres",
          "Falta confirmar la especie"
        ],
        "correctIndex": 2,
        "explanation": "La categoría de conservación debe corresponder a una especie identificada."
      }
    ],
    "replacement": [
      {
        "question": "¿Qué tipo de ave es un aguilucho?",
        "options": [
          "Un ave rapaz",
          "Un loro",
          "Un pato"
        ],
        "correctIndex": 0,
        "explanation": "Los aguiluchos se incluyen entre las rapaces de la familia Accipitridae."
      },
      {
        "question": "¿Para qué utiliza una percha elevada?",
        "options": [
          "Para cultivar frutos",
          "Para localizar presas",
          "Para filtrar agua"
        ],
        "correctIndex": 1,
        "explanation": "Las ramas y postes elevados le ofrecen una buena vista del suelo."
      },
      {
        "question": "¿Qué rasgo puede variar entre individuos?",
        "options": [
          "El número de alas",
          "El número de picos",
          "El plumaje"
        ],
        "correctIndex": 2,
        "explanation": "El plumaje varía entre individuos y también cambia con la edad."
      }
    ]
  },
  {
    "slug": "pava-chillona",
    "scientific_name": "Cracidae · especie por confirmar",
    "field": "identificationNote",
    "previous": "Se mantiene el nombre del croquis sin atribuirlo a una especie de pava hasta verificar su identificación.",
    "replacement": "Referencia educativa: Penelope montagnii."
  },
  {
    "slug": "pava-chillona",
    "scientific_name": "Cracidae · especie por confirmar",
    "field": "description",
    "previous": "Las pavas americanas pertenecen a la familia de los crácidos. Muchas viven en ambientes boscosos y consumen frutos y otros alimentos vegetales. El nombre pava chillona del croquis requiere confirmación para describir su voz, distribución y conservación con precisión.",
    "replacement": "La pava chillona es un ave de los bosques montanos andinos, de plumaje pardo y una zona rojiza de piel en la garganta. Recorre las ramas en busca de frutos, hojas y brotes. Al consumir frutos y dispersar semillas, contribuye a la regeneración del bosque."
  },
  {
    "slug": "pava-chillona",
    "scientific_name": "Cracidae · especie por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Crácidos"
      },
      {
        "label": "Actividad",
        "value": "Generalmente diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Identificación",
        "value": "Pendiente"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Crácidos"
      },
      {
        "label": "Actividad",
        "value": "Diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Función ecológica",
        "value": "Dispersora de semillas"
      }
    ]
  },
  {
    "slug": "pava-chillona",
    "scientific_name": "Cracidae · especie por confirmar",
    "field": "habitat",
    "previous": [
      "Ambientes boscosos, por precisar según la especie"
    ],
    "replacement": [
      "Bosques montanos andinos",
      "Bosques nublados"
    ]
  },
  {
    "slug": "pava-chillona",
    "scientific_name": "Cracidae · especie por confirmar",
    "field": "diet",
    "previous": [
      "Frutos y otros vegetales en muchas pavas",
      "Dieta particular pendiente de identificación"
    ],
    "replacement": [
      "Frutos",
      "Hojas",
      "Brotes"
    ]
  },
  {
    "slug": "pava-chillona",
    "scientific_name": "Cracidae · especie por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Familia americana",
        "detail": "Las pavas americanas forman parte de la familia Cracidae."
      },
      {
        "title": "Frutos del bosque",
        "detail": "Muchas pavas consumen frutos y participan en las relaciones ecológicas del bosque."
      },
      {
        "title": "Nombre por verificar",
        "detail": "Confirmar la especie permite describir su voz y sus necesidades sin suposiciones."
      }
    ],
    "replacement": [
      {
        "title": "Familia americana",
        "detail": "Las pavas americanas forman parte de la familia Cracidae."
      },
      {
        "title": "Frutos del bosque",
        "detail": "Muchas pavas consumen frutos y participan en las relaciones ecológicas del bosque."
      },
      {
        "title": "Semillas viajeras",
        "detail": "Al comer frutos, puede transportar semillas y depositarlas lejos de la planta madre."
      }
    ]
  },
  {
    "slug": "pava-chillona",
    "scientific_name": "Cracidae · especie por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿A qué familia pertenecen las pavas americanas?",
        "options": [
          "Crácidos",
          "Felinos",
          "Roedores"
        ],
        "correctIndex": 0,
        "explanation": "Las pavas americanas forman parte de la familia Cracidae."
      },
      {
        "question": "¿Qué alimento consumen muchas pavas?",
        "options": [
          "Solo peces marinos",
          "Frutos",
          "Solo hielo"
        ],
        "correctIndex": 1,
        "explanation": "Muchas pavas consumen frutos y participan en las relaciones ecológicas del bosque."
      },
      {
        "question": "¿Qué falta para precisar esta ficha?",
        "options": [
          "Copiar datos de cualquier ave",
          "Cambiar el número de recinto",
          "Confirmar la especie"
        ],
        "correctIndex": 2,
        "explanation": "Confirmar la especie permite describir su voz y sus necesidades sin suposiciones."
      }
    ],
    "replacement": [
      {
        "question": "¿A qué familia pertenecen las pavas americanas?",
        "options": [
          "Crácidos",
          "Felinos",
          "Roedores"
        ],
        "correctIndex": 0,
        "explanation": "Las pavas americanas forman parte de la familia Cracidae."
      },
      {
        "question": "¿Qué alimento consumen muchas pavas?",
        "options": [
          "Solo peces marinos",
          "Frutos",
          "Solo hielo"
        ],
        "correctIndex": 1,
        "explanation": "Muchas pavas consumen frutos y participan en las relaciones ecológicas del bosque."
      },
      {
        "question": "¿Qué favorece al dispersar semillas?",
        "options": [
          "La formación de hielo",
          "El crecimiento de corales",
          "La regeneración del bosque"
        ],
        "correctIndex": 2,
        "explanation": "Al comer frutos, puede transportar semillas y depositarlas lejos de la planta madre."
      }
    ]
  },
  {
    "slug": "loro-frente-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "identificationNote",
    "previous": "Frente roja es un nombre usado para distintas especies. Se conserva separado de loro cabeza roja hasta confirmar ambos ejemplares.",
    "replacement": "Referencia educativa: Psittacara wagleri."
  },
  {
    "slug": "loro-frente-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "tagline",
    "previous": "Una frente de color por identificar",
    "replacement": "Una frente roja entre las ramas"
  },
  {
    "slug": "loro-frente-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "description",
    "previous": "El loro frente roja figura con ese nombre en el croquis del parque. El color de la frente puede ayudar a reconocer un loro, pero debe combinarse con otros rasgos para identificar la especie. Se presentan características generales del grupo mientras se verifica el registro institucional.",
    "replacement": "El loro frente roja combina un cuerpo verde con rojo en la frente y una cola larga y puntiaguda. Habita paisajes andinos con bosques y vegetación arbolada. Se reúne en bandadas ruidosas y busca frutos, semillas y otros alimentos vegetales."
  },
  {
    "slug": "loro-frente-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Loros"
      },
      {
        "label": "Actividad",
        "value": "Generalmente diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Identificación",
        "value": "Pendiente"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Loros"
      },
      {
        "label": "Actividad",
        "value": "Diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Cabeza",
        "value": "Frente roja"
      }
    ]
  },
  {
    "slug": "loro-frente-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "habitat",
    "previous": [
      "Pendiente de precisar según la especie"
    ],
    "replacement": [
      "Bosques andinos",
      "Laderas arboladas",
      "Bordes de bosque"
    ]
  },
  {
    "slug": "loro-frente-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "diet",
    "previous": [
      "Frutos y semillas en muchos loros",
      "Dieta específica pendiente de identificación"
    ],
    "replacement": [
      "Frutos",
      "Semillas",
      "Brotes"
    ]
  },
  {
    "slug": "loro-frente-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Más de un rasgo",
        "detail": "La identificación de un loro requiere observar varios rasgos, no solo un color."
      },
      {
        "title": "Pico curvo",
        "detail": "El pico curvo ayuda a los loros a manipular alimentos."
      },
      {
        "title": "No confundir nombres",
        "detail": "Loro frente roja y loro cabeza roja se mantienen separados hasta verificar su identidad."
      }
    ],
    "replacement": [
      {
        "title": "Contraste de colores",
        "detail": "El rojo de la frente destaca sobre el verde de su cuerpo."
      },
      {
        "title": "Pico curvo",
        "detail": "El pico curvo ayuda a los loros a manipular alimentos."
      },
      {
        "title": "Llamadas de contacto",
        "detail": "Sus vocalizaciones ayudan a mantener unidos a los miembros de la bandada."
      }
    ]
  },
  {
    "slug": "loro-frente-roja",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Qué conviene observar para identificarlo?",
        "options": [
          "Varios rasgos del ave",
          "Solo el color de la web",
          "Solo el audio prestado"
        ],
        "correctIndex": 0,
        "explanation": "La identificación de un loro requiere observar varios rasgos, no solo un color."
      },
      {
        "question": "¿Qué forma caracteriza al pico de los loros?",
        "options": [
          "Una aleta",
          "Curva",
          "Una trompa"
        ],
        "correctIndex": 1,
        "explanation": "El pico curvo ayuda a los loros a manipular alimentos."
      },
      {
        "question": "¿Por qué no se fusionan ambas fichas todavía?",
        "options": [
          "Todos los loros son iguales",
          "El mapa no tiene números",
          "Falta verificar la identidad"
        ],
        "correctIndex": 2,
        "explanation": "Loro frente roja y loro cabeza roja se mantienen separados hasta verificar su identidad."
      }
    ],
    "replacement": [
      {
        "question": "¿Qué color destaca en su frente?",
        "options": [
          "Rojo",
          "Azul",
          "Blanco"
        ],
        "correctIndex": 0,
        "explanation": "El rojo de la frente destaca sobre el verde de su cuerpo."
      },
      {
        "question": "¿Qué forma caracteriza al pico de los loros?",
        "options": [
          "Una aleta",
          "Curva",
          "Una trompa"
        ],
        "correctIndex": 1,
        "explanation": "El pico curvo ayuda a los loros a manipular alimentos."
      },
      {
        "question": "¿Para qué utiliza sus vocalizaciones?",
        "options": [
          "Para producir frutos",
          "Para respirar bajo el agua",
          "Para comunicarse con la bandada"
        ],
        "correctIndex": 2,
        "explanation": "Sus vocalizaciones ayudan a mantener unidos a los miembros de la bandada."
      }
    ]
  },
  {
    "slug": "pavo-real-albino",
    "scientific_name": "Pavo cristatus · variedad blanca por verificar",
    "field": "identificationNote",
    "previous": "Se conserva la denominación del croquis. El plumaje blanco no demuestra albinismo: debe verificarse si se trata de leucismo u otra condición de pigmentación.",
    "replacement": "Referencia educativa: Pavo cristatus, variedad blanca. El plumaje blanco no demuestra albinismo."
  },
  {
    "slug": "pavo-real-albino",
    "scientific_name": "Pavo cristatus · variedad blanca por verificar",
    "field": "tagline",
    "previous": "Plumas blancas, una identificación cuidadosa",
    "replacement": "Un abanico de plumas blancas"
  },
  {
    "slug": "pavo-real-albino",
    "scientific_name": "Pavo cristatus · variedad blanca por verificar",
    "field": "description",
    "previous": "El ejemplar llamado pavo real albino en el croquis corresponde a una forma blanca de pavo real. No es una especie diferente del pavo real de la India. El color blanco por sí solo no permite diagnosticar albinismo; esa condición debe distinguirse del leucismo y confirmarse con el registro del animal.",
    "replacement": "El pavo real blanco es una variedad del pavo real de la India que destaca por su plumaje claro. El macho despliega las largas plumas situadas sobre la cola para formar un gran abanico durante el cortejo. Camina por el suelo buscando semillas, frutos e insectos y suele descansar en lugares elevados."
  },
  {
    "slug": "aguilucho",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "identificationNote",
    "previous": "El recinto 59 solo indica Aguilucho. No se asume que sea la misma especie de los otros recintos de rapaces.",
    "replacement": "Referencia educativa: Geranoaetus melanoleucus."
  },
  {
    "slug": "aguilucho",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "tagline",
    "previous": "Una rapaz pendiente de identificar",
    "replacement": "Alas anchas para recorrer las montañas"
  },
  {
    "slug": "aguilucho",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "description",
    "previous": "El nombre aguilucho agrupa en el uso común a distintas aves rapaces. Su pico curvo y sus garras están relacionados con una alimentación de origen animal. La especie del recinto 59 debe confirmarse antes de precisar plumaje, distribución y conservación.",
    "replacement": "Este aguilucho de alas anchas y pecho oscuro aprovecha las corrientes de aire para planear sobre montañas y pastizales sudamericanos. Desde el aire localiza pequeños y medianos animales. Sus garras fuertes sujetan las presas y su pico curvo le permite desgarrar el alimento."
  },
  {
    "slug": "aguilucho",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Aves rapaces"
      },
      {
        "label": "Actividad",
        "value": "Pendiente de identificación"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Recinto del croquis",
        "value": "59"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Aves rapaces"
      },
      {
        "label": "Actividad",
        "value": "Diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Vuelo",
        "value": "Planeador"
      }
    ]
  },
  {
    "slug": "aguilucho",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "habitat",
    "previous": [
      "Pendiente de precisar según la especie"
    ],
    "replacement": [
      "Montañas",
      "Laderas rocosas",
      "Pastizales abiertos"
    ]
  },
  {
    "slug": "aguilucho",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "diet",
    "previous": [
      "Alimentos de origen animal, según la especie"
    ],
    "replacement": [
      "Pequeños y medianos mamíferos",
      "Aves",
      "Otras presas disponibles"
    ]
  },
  {
    "slug": "aguilucho",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Un nombre amplio",
        "detail": "Aguilucho es un nombre común que puede referirse a distintas especies."
      },
      {
        "title": "Garras útiles",
        "detail": "Las garras de las rapaces ayudan a sujetar alimento."
      },
      {
        "title": "Conocer para conservar",
        "detail": "La identificación correcta permite consultar la información de conservación correspondiente."
      }
    ],
    "replacement": [
      {
        "title": "Vuelo sin esfuerzo",
        "detail": "Las alas anchas aprovechan el aire ascendente para mantenerse en vuelo con poco aleteo."
      },
      {
        "title": "Garras útiles",
        "detail": "Las garras de las rapaces ayudan a sujetar alimento."
      },
      {
        "title": "Paisajes abiertos",
        "detail": "Los pastizales y laderas abiertas le permiten observar el terreno desde las alturas."
      }
    ]
  },
  {
    "slug": "aguilucho",
    "scientific_name": "Accipitridae · especie por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Qué indica por sí solo el nombre aguilucho?",
        "options": [
          "Un nombre común que requiere precisar la especie",
          "Una única especie en todo el mundo",
          "Un ave doméstica"
        ],
        "correctIndex": 0,
        "explanation": "Aguilucho es un nombre común que puede referirse a distintas especies."
      },
      {
        "question": "¿Para qué sirven sus garras?",
        "options": [
          "Para respirar en el agua",
          "Para sujetar alimento",
          "Para producir néctar"
        ],
        "correctIndex": 1,
        "explanation": "Las garras de las rapaces ayudan a sujetar alimento."
      },
      {
        "question": "¿Qué se necesita para consultar su categoría de amenaza?",
        "options": [
          "Una foto de cualquier animal",
          "El color de fondo del sitio",
          "La identificación correcta"
        ],
        "correctIndex": 2,
        "explanation": "La identificación correcta permite consultar la información de conservación correspondiente."
      }
    ],
    "replacement": [
      {
        "question": "¿Qué aprovecha para planear?",
        "options": [
          "Las corrientes de aire ascendentes",
          "Las corrientes marinas",
          "Las raíces de los árboles"
        ],
        "correctIndex": 0,
        "explanation": "Las alas anchas aprovechan el aire ascendente para mantenerse en vuelo con poco aleteo."
      },
      {
        "question": "¿Para qué sirven sus garras?",
        "options": [
          "Para respirar en el agua",
          "Para sujetar alimento",
          "Para producir néctar"
        ],
        "correctIndex": 1,
        "explanation": "Las garras de las rapaces ayudan a sujetar alimento."
      },
      {
        "question": "¿Dónde puede buscar alimento?",
        "options": [
          "En arrecifes submarinos",
          "Dentro de glaciares",
          "En pastizales y laderas abiertas"
        ],
        "correctIndex": 2,
        "explanation": "Los pastizales y laderas abiertas le permiten observar el terreno desde las alturas."
      }
    ]
  },
  {
    "slug": "loro-andino",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "identificationNote",
    "previous": "Loro andino no permite determinar una única especie. No se fusiona con loro mercenario ni se atribuye una categoría de amenaza sin confirmación.",
    "replacement": "Referencia educativa: Bolborhynchus orbygnesius."
  },
  {
    "slug": "loro-andino",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "tagline",
    "previous": "Un nombre de los Andes por precisar",
    "replacement": "Un pequeño loro de las alturas andinas"
  },
  {
    "slug": "loro-andino",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "description",
    "previous": "El croquis utiliza el nombre loro andino sin indicar una especie científica. Distintos loros viven en ambientes andinos y sus necesidades pueden ser diferentes. Esta ficha conserva el nombre del parque y ofrece información general de los loros mientras se confirma su identidad.",
    "replacement": "El loro andino es una pequeña ave de plumaje verde y cola corta que habita en las montañas de Perú y Bolivia. Se desplaza en bandadas entre matorrales, pastizales y laderas rocosas de altura. Su pico curvo le permite abrir semillas y alimentarse de frutos y brotes."
  },
  {
    "slug": "loro-andino",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Loros"
      },
      {
        "label": "Actividad",
        "value": "Generalmente diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Identificación",
        "value": "Pendiente"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Loros"
      },
      {
        "label": "Actividad",
        "value": "Diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Vida social",
        "value": "Bandadas"
      }
    ]
  },
  {
    "slug": "loro-andino",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "habitat",
    "previous": [
      "Ambiente andino por precisar según la especie"
    ],
    "replacement": [
      "Matorrales altoandinos",
      "Pastizales de montaña",
      "Laderas rocosas de Perú y Bolivia"
    ]
  },
  {
    "slug": "loro-andino",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "diet",
    "previous": [
      "Recursos vegetales en muchos loros",
      "Dieta específica pendiente de identificación"
    ],
    "replacement": [
      "Semillas",
      "Frutos",
      "Brotes"
    ]
  },
  {
    "slug": "loro-andino",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Andino no es una especie",
        "detail": "Un nombre geográfico no basta para determinar una especie científica."
      },
      {
        "title": "Características de loro",
        "detail": "Los loros presentan pico curvo y patas útiles para sujetarse."
      },
      {
        "title": "Datos por confirmar",
        "detail": "La distribución y la conservación precisas dependen de identificar la especie."
      }
    ],
    "replacement": [
      {
        "title": "Vida en altura",
        "detail": "Puede habitar ambientes andinos situados a más de 4 000 metros de altitud."
      },
      {
        "title": "Pico para semillas",
        "detail": "Su pico curvo le ayuda a abrir semillas y manipular alimentos vegetales."
      },
      {
        "title": "Compañeros de vuelo",
        "detail": "Se desplaza en bandadas y utiliza llamadas para mantener el contacto con otros loros."
      }
    ]
  },
  {
    "slug": "loro-andino",
    "scientific_name": "Psittacidae · especie por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Basta el nombre andino para identificar una especie?",
        "options": [
          "No",
          "Sí, siempre",
          "Solo si el ave es verde"
        ],
        "correctIndex": 0,
        "explanation": "Un nombre geográfico no basta para determinar una especie científica."
      },
      {
        "question": "¿Qué rasgo comparten los loros?",
        "options": [
          "Pelaje",
          "Pico curvo",
          "Branquias"
        ],
        "correctIndex": 1,
        "explanation": "Los loros presentan pico curvo y patas útiles para sujetarse."
      },
      {
        "question": "¿Qué permite completar sus datos específicos?",
        "options": [
          "Reutilizar una foto sin avisar",
          "Cambiar la tipografía",
          "Confirmar la identidad del ejemplar"
        ],
        "correctIndex": 2,
        "explanation": "La distribución y la conservación precisas dependen de identificar la especie."
      }
    ],
    "replacement": [
      {
        "question": "¿En qué ambiente puede vivir?",
        "options": [
          "En montañas de gran altitud",
          "En arrecifes de coral",
          "Bajo el hielo marino"
        ],
        "correctIndex": 0,
        "explanation": "Puede habitar ambientes andinos situados a más de 4 000 metros de altitud."
      },
      {
        "question": "¿Para qué utiliza su pico curvo?",
        "options": [
          "Para excavar con las alas",
          "Para abrir semillas",
          "Para respirar bajo el agua"
        ],
        "correctIndex": 1,
        "explanation": "Su pico curvo le ayuda a abrir semillas y manipular alimentos vegetales."
      },
      {
        "question": "¿Cómo suele desplazarse?",
        "options": [
          "En cardúmenes submarinos",
          "Siempre enterrado",
          "En bandadas"
        ],
        "correctIndex": 2,
        "explanation": "Se desplaza en bandadas y utiliza llamadas para mantener el contacto con otros loros."
      }
    ]
  },
  {
    "slug": "venado-gris",
    "scientific_name": "Cervidae · especie por confirmar",
    "field": "identificationNote",
    "previous": "El nombre del croquis no basta para confirmar la especie de venado. Esta ficha presenta características generales de los cérvidos.",
    "replacement": "Referencia educativa: Mazama gouazoubira."
  },
  {
    "slug": "venado-gris",
    "scientific_name": "Cervidae · especie por confirmar",
    "field": "description",
    "previous": "Los venados son mamíferos herbívoros de patas esbeltas, oído sensible y gran capacidad para detectar movimientos. Los distintos cérvidos ocupan ambientes muy variados. La identificación del venado gris del parque debe confirmarse antes de atribuirle una distribución o categoría de amenaza específica.",
    "replacement": "El venado gris es un cérvido sudamericano de pelaje pardo grisáceo y cuerpo ágil. Suele moverse solo o en parejas entre bosques y matorrales, donde encuentra hojas, brotes y frutos. Sus orejas móviles y su olfato sensible le ayudan a detectar peligros; los machos desarrollan astas cortas y sencillas."
  },
  {
    "slug": "venado-gris",
    "scientific_name": "Cervidae · especie por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Cérvidos"
      },
      {
        "label": "Actividad",
        "value": "Variable según la especie"
      },
      {
        "label": "Reproducción",
        "value": "Vivípara"
      },
      {
        "label": "Alimentación",
        "value": "Herbívora"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Cérvidos"
      },
      {
        "label": "Actividad",
        "value": "Principalmente crepuscular"
      },
      {
        "label": "Reproducción",
        "value": "Vivípara"
      },
      {
        "label": "Alimentación",
        "value": "Herbívora"
      }
    ]
  },
  {
    "slug": "venado-gris",
    "scientific_name": "Cervidae · especie por confirmar",
    "field": "habitat",
    "previous": [
      "Bosques, matorrales y espacios abiertos, según la especie"
    ],
    "replacement": [
      "Bosques sudamericanos",
      "Matorrales",
      "Bordes de bosque"
    ]
  },
  {
    "slug": "venado-gris",
    "scientific_name": "Cervidae · especie por confirmar",
    "field": "diet",
    "previous": [
      "Hojas",
      "Brotes",
      "Pastos y frutos, según disponibilidad"
    ],
    "replacement": [
      "Hojas",
      "Brotes",
      "Frutos"
    ]
  },
  {
    "slug": "venado-gris",
    "scientific_name": "Cervidae · especie por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Oído atento",
        "detail": "Sus orejas móviles les ayudan a localizar sonidos y advertir posibles peligros."
      },
      {
        "title": "Plantas como alimento",
        "detail": "Los venados consumen vegetales y forman parte de las redes alimentarias de sus ecosistemas."
      },
      {
        "title": "No todos son iguales",
        "detail": "Un nombre común puede referirse a especies diferentes; la identificación científica permite conocer sus necesidades."
      }
    ],
    "replacement": [
      {
        "title": "Oído atento",
        "detail": "Sus orejas móviles les ayudan a localizar sonidos y advertir posibles peligros."
      },
      {
        "title": "Plantas como alimento",
        "detail": "Los venados consumen vegetales y forman parte de las redes alimentarias de sus ecosistemas."
      },
      {
        "title": "Astas sencillas",
        "detail": "Los machos desarrollan astas cortas que, a diferencia de las de otros venados, no se ramifican."
      }
    ]
  },
  {
    "slug": "venado-gris",
    "scientific_name": "Cervidae · especie por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Para qué les sirven las orejas móviles?",
        "options": [
          "Para localizar sonidos",
          "Para respirar bajo el agua",
          "Para almacenar alimento"
        ],
        "correctIndex": 0,
        "explanation": "Sus orejas móviles les ayudan a localizar sonidos y advertir posibles peligros."
      },
      {
        "question": "¿Qué tipo de alimentación tienen los venados?",
        "options": [
          "Exclusivamente piscívora",
          "Herbívora",
          "Exclusivamente carnívora"
        ],
        "correctIndex": 1,
        "explanation": "Los venados consumen vegetales y forman parte de las redes alimentarias de sus ecosistemas."
      },
      {
        "question": "¿Qué permite precisar sus necesidades de conservación?",
        "options": [
          "El color de la foto provisional",
          "El número de visitantes",
          "La identificación de la especie"
        ],
        "correctIndex": 2,
        "explanation": "Un nombre común puede referirse a especies diferentes; la identificación científica permite conocer sus necesidades."
      }
    ],
    "replacement": [
      {
        "question": "¿Para qué les sirven las orejas móviles?",
        "options": [
          "Para localizar sonidos",
          "Para respirar bajo el agua",
          "Para almacenar alimento"
        ],
        "correctIndex": 0,
        "explanation": "Sus orejas móviles les ayudan a localizar sonidos y advertir posibles peligros."
      },
      {
        "question": "¿Qué tipo de alimentación tienen los venados?",
        "options": [
          "Exclusivamente piscívora",
          "Herbívora",
          "Exclusivamente carnívora"
        ],
        "correctIndex": 1,
        "explanation": "Los venados consumen vegetales y forman parte de las redes alimentarias de sus ecosistemas."
      },
      {
        "question": "¿Cómo son las astas de los machos?",
        "options": [
          "Un abanico de plumas",
          "Una concha en espiral",
          "Cortas y sin ramificaciones"
        ],
        "correctIndex": 2,
        "explanation": "Los machos desarrollan astas cortas que, a diferencia de las de otros venados, no se ramifican."
      }
    ]
  },
  {
    "slug": "mono-aullador",
    "scientific_name": "Alouatta sp.",
    "field": "identificationNote",
    "previous": "El croquis no especifica qué especie de Alouatta alberga el parque. Los datos se refieren al género.",
    "replacement": "Referencia educativa: Alouatta seniculus."
  },
  {
    "slug": "gato-de-pajonal",
    "scientific_name": "Leopardus sp. · complejo de gatos del pajonal",
    "field": "identificationNote",
    "previous": "Los gatos del pajonal comprenden varias especies según la clasificación empleada. Falta confirmar la identificación del ejemplar.",
    "replacement": "Referencia educativa: Leopardus colocolo."
  },
  {
    "slug": "gato-de-pajonal",
    "scientific_name": "Leopardus sp. · complejo de gatos del pajonal",
    "field": "description",
    "previous": "Los gatos del pajonal son pequeños felinos sudamericanos asociados a paisajes abiertos y otros ambientes terrestres. Su pelaje puede variar entre regiones. Son carnívoros discretos que capturan pequeños animales; la especie del parque debe confirmarse para precisar su distribución.",
    "replacement": "El gato de pajonal es un pequeño felino sudamericano que encuentra refugio entre pastizales y matorrales. Su pelaje de tonos pardos y grisáceos le ayuda a pasar desapercibido entre la vegetación. Se desplaza principalmente por el suelo y caza pequeños mamíferos y aves con movimientos sigilosos."
  },
  {
    "slug": "mono-pichico",
    "scientific_name": "Callitrichidae · especie por confirmar",
    "field": "identificationNote",
    "previous": "Pichico es un nombre común usado para distintos tamarinos. Se requiere confirmar género y especie.",
    "replacement": "Referencia educativa: Leontocebus weddelli."
  },
  {
    "slug": "mono-pichico",
    "scientific_name": "Callitrichidae · especie por confirmar",
    "field": "description",
    "previous": "Los pichicos o tamarinos son pequeños primates de los bosques americanos. Se desplazan con agilidad entre ramas y suelen vivir en grupos. Su alimentación combina frutos e invertebrados y varía entre especies y ambientes.",
    "replacement": "El mono pichico es un pequeño tamarino de los bosques amazónicos. Recorre ramas y lianas con agilidad en busca de frutos e insectos. Vive en grupos familiares en los que varios miembros colaboran en el cuidado y transporte de las crías."
  },
  {
    "slug": "mono-arana",
    "scientific_name": "Ateles sp.",
    "field": "identificationNote",
    "previous": "El croquis no precisa la especie de Ateles; no se asigna una categoría de amenaza a todo el género.",
    "replacement": "Referencia educativa: Ateles chamek."
  },
  {
    "slug": "machin-negro",
    "scientific_name": "Sapajus sp.",
    "field": "identificationNote",
    "previous": "Se usa el género de los capuchinos robustos como referencia; la especie del ejemplar debe confirmarse.",
    "replacement": "Referencia educativa: Sapajus apella."
  },
  {
    "slug": "machin-blanco",
    "scientific_name": "Cebus sp.",
    "field": "identificationNote",
    "previous": "El nombre común no determina una única especie de Cebus. La identificación institucional está pendiente.",
    "replacement": "Referencia educativa: Cebus capucinus."
  },
  {
    "slug": "mono-fraile",
    "scientific_name": "Saimiri sp.",
    "field": "identificationNote",
    "previous": "La ficha describe al género Saimiri; falta confirmar la especie del parque.",
    "replacement": "Referencia educativa: Saimiri boliviensis."
  },
  {
    "slug": "mono-choro",
    "scientific_name": "Lagothrix sp.",
    "field": "identificationNote",
    "previous": "El croquis no especifica la especie de mono choro. La ficha se limita a rasgos del género Lagothrix.",
    "replacement": "Referencia educativa: Lagothrix lagothricha."
  },
  {
    "slug": "tortugas",
    "scientific_name": "Testudines · especies por confirmar",
    "field": "identificationNote",
    "previous": "El croquis agrupa tortugas y lagartos. Se ofrece una ficha de grupo sin atribuir una especie ni un modo de vida único a todas las tortugas.",
    "replacement": "Referencia educativa: Chelonoidis denticulatus, tortuga de patas amarillas."
  },
  {
    "slug": "tortugas",
    "scientific_name": "Testudines · especies por confirmar",
    "field": "description",
    "previous": "Las tortugas son reptiles que se reconocen por su caparazón, integrado en su esqueleto. Existen especies terrestres, de agua dulce y marinas, con dietas diferentes. Las especies del parque deben identificarse para precisar sus necesidades de ambiente y alimentación.",
    "replacement": "La tortuga de patas amarillas es un reptil terrestre de los bosques húmedos sudamericanos. Se reconoce por las escamas amarillentas de sus patas y por su caparazón abombado, que forma parte del esqueleto. Recorre el suelo del bosque en busca de frutos caídos, hojas y otros alimentos."
  },
  {
    "slug": "tortugas",
    "scientific_name": "Testudines · especies por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Reptiles"
      },
      {
        "label": "Actividad",
        "value": "Variable según la especie"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Cubierta corporal",
        "value": "Caparazón"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Reptiles"
      },
      {
        "label": "Actividad",
        "value": "Diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Cubierta corporal",
        "value": "Caparazón"
      }
    ]
  },
  {
    "slug": "tortugas",
    "scientific_name": "Testudines · especies por confirmar",
    "field": "habitat",
    "previous": [
      "Tierra firme, agua dulce o mar, según la especie",
      "Ambiente del ejemplar pendiente de identificación"
    ],
    "replacement": [
      "Bosques húmedos sudamericanos",
      "Suelo del bosque y hojarasca"
    ]
  },
  {
    "slug": "tortugas",
    "scientific_name": "Testudines · especies por confirmar",
    "field": "diet",
    "previous": [
      "Herbívora, omnívora o carnívora según la especie",
      "No todas las tortugas tienen la misma dieta"
    ],
    "replacement": [
      "Frutos caídos",
      "Hojas y flores",
      "Hongos y pequeños invertebrados"
    ]
  },
  {
    "slug": "tortugas",
    "scientific_name": "Testudines · especies por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Parte del esqueleto",
        "detail": "El caparazón es parte del cuerpo de la tortuga; no es una casa que pueda abandonar."
      },
      {
        "title": "Dietas diferentes",
        "detail": "La alimentación varía entre especies de tortugas."
      },
      {
        "title": "Son reptiles",
        "detail": "Las tortugas son reptiles y se reproducen mediante huevos."
      }
    ],
    "replacement": [
      {
        "title": "Parte del esqueleto",
        "detail": "El caparazón es parte del cuerpo de la tortuga; no es una casa que pueda abandonar."
      },
      {
        "title": "Frutos del bosque",
        "detail": "Los frutos caídos forman parte de su alimentación en el suelo del bosque."
      },
      {
        "title": "Son reptiles",
        "detail": "Las tortugas son reptiles y se reproducen mediante huevos."
      }
    ]
  },
  {
    "slug": "tortugas",
    "scientific_name": "Testudines · especies por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Puede una tortuga salir de su caparazón?",
        "options": [
          "No, forma parte de su cuerpo",
          "Sí, como un cangrejo ermitaño",
          "Solo para dormir"
        ],
        "correctIndex": 0,
        "explanation": "El caparazón es parte del cuerpo de la tortuga; no es una casa que pueda abandonar."
      },
      {
        "question": "¿Todas las tortugas comen lo mismo?",
        "options": [
          "Sí, solo peces",
          "No, depende de la especie",
          "Sí, solo lechuga"
        ],
        "correctIndex": 1,
        "explanation": "La alimentación varía entre especies de tortugas."
      },
      {
        "question": "¿A qué grupo pertenecen?",
        "options": [
          "Anfibios",
          "Mamíferos",
          "Reptiles"
        ],
        "correctIndex": 2,
        "explanation": "Las tortugas son reptiles y se reproducen mediante huevos."
      }
    ],
    "replacement": [
      {
        "question": "¿Puede una tortuga salir de su caparazón?",
        "options": [
          "No, forma parte de su cuerpo",
          "Sí, como un cangrejo ermitaño",
          "Solo para dormir"
        ],
        "correctIndex": 0,
        "explanation": "El caparazón es parte del cuerpo de la tortuga; no es una casa que pueda abandonar."
      },
      {
        "question": "¿Qué alimento puede encontrar en el suelo?",
        "options": [
          "Solo hielo",
          "Frutos caídos",
          "Solo peces marinos"
        ],
        "correctIndex": 1,
        "explanation": "Los frutos caídos forman parte de su alimentación en el suelo del bosque."
      },
      {
        "question": "¿A qué grupo pertenecen?",
        "options": [
          "Anfibios",
          "Mamíferos",
          "Reptiles"
        ],
        "correctIndex": 2,
        "explanation": "Las tortugas son reptiles y se reproducen mediante huevos."
      }
    ]
  },
  {
    "slug": "lagartos",
    "scientific_name": "Squamata · especies por confirmar",
    "field": "identificationNote",
    "previous": "Lagartos es una denominación amplia del croquis. La ficha describe rasgos generales y no identifica a los ejemplares del herpetario.",
    "replacement": "Referencia educativa: Iguana iguana, iguana verde."
  },
  {
    "slug": "lagartos",
    "scientific_name": "Squamata · especies por confirmar",
    "field": "tagline",
    "previous": "Escamas y diversidad de formas",
    "replacement": "Una vida entre ramas y hojas"
  },
  {
    "slug": "lagartos",
    "scientific_name": "Squamata · especies por confirmar",
    "field": "description",
    "previous": "Los lagartos son reptiles escamosos con gran diversidad de tamaños, ambientes y dietas. Regulan su temperatura mediante el comportamiento, aprovechando el calor del entorno o buscando refugio. Es necesario identificar los ejemplares para completar sus datos particulares.",
    "replacement": "La iguana verde es un lagarto de cola larga, cresta dorsal y una papada que utiliza en sus exhibiciones. Es una excelente trepadora y pasa buena parte del día en árboles de ambientes tropicales. Aprovecha el sol para calentarse y se alimenta principalmente de hojas, flores y frutos."
  },
  {
    "slug": "lagartos",
    "scientific_name": "Squamata · especies por confirmar",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Reptiles escamosos"
      },
      {
        "label": "Actividad",
        "value": "Variable según la especie"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara o vivípara según la especie"
      },
      {
        "label": "Piel",
        "value": "Con escamas"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Reptiles escamosos"
      },
      {
        "label": "Actividad",
        "value": "Diurna"
      },
      {
        "label": "Reproducción",
        "value": "Ovípara"
      },
      {
        "label": "Habilidad",
        "value": "Trepar árboles"
      }
    ]
  },
  {
    "slug": "lagartos",
    "scientific_name": "Squamata · especies por confirmar",
    "field": "habitat",
    "previous": [
      "Ambientes terrestres o semiacuáticos, según la especie",
      "Hábitat particular pendiente de identificación"
    ],
    "replacement": [
      "Bosques tropicales americanos",
      "Árboles próximos a ríos"
    ]
  },
  {
    "slug": "lagartos",
    "scientific_name": "Squamata · especies por confirmar",
    "field": "diet",
    "previous": [
      "Insectos, otros animales o vegetales, según la especie",
      "No existe una dieta única para todos los lagartos"
    ],
    "replacement": [
      "Hojas",
      "Flores",
      "Frutos"
    ]
  },
  {
    "slug": "lagartos",
    "scientific_name": "Squamata · especies por confirmar",
    "field": "facts",
    "previous": [
      {
        "title": "Calor del ambiente",
        "detail": "Son ectotermos: el calor externo influye en su temperatura corporal."
      },
      {
        "title": "Piel con escamas",
        "detail": "Las escamas son parte de la cubierta corporal de los lagartos."
      },
      {
        "title": "Diversidad de dietas",
        "detail": "Algunos lagartos comen insectos, otros vegetales y otros una combinación de alimentos."
      }
    ],
    "replacement": [
      {
        "title": "Calor del ambiente",
        "detail": "Son ectotermos: el calor externo influye en su temperatura corporal."
      },
      {
        "title": "Piel con escamas",
        "detail": "Las escamas son parte de la cubierta corporal de los lagartos."
      },
      {
        "title": "Menú vegetal",
        "detail": "La iguana verde se alimenta principalmente de hojas, flores y frutos."
      }
    ]
  },
  {
    "slug": "lagartos",
    "scientific_name": "Squamata · especies por confirmar",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Qué significa que son ectotermos?",
        "options": [
          "Que dependen del calor del entorno para regular su temperatura",
          "Que siempre viven congelados",
          "Que producen luz"
        ],
        "correctIndex": 0,
        "explanation": "Son ectotermos: el calor externo influye en su temperatura corporal."
      },
      {
        "question": "¿Qué recubre su piel?",
        "options": [
          "Lana",
          "Escamas",
          "Plumas"
        ],
        "correctIndex": 1,
        "explanation": "Las escamas son parte de la cubierta corporal de los lagartos."
      },
      {
        "question": "¿Cómo se conoce la dieta apropiada de un lagarto?",
        "options": [
          "Dando lo mismo a todos",
          "Copiando la dieta de un ave",
          "Identificando la especie"
        ],
        "correctIndex": 2,
        "explanation": "Algunos lagartos comen insectos, otros vegetales y otros una combinación de alimentos."
      }
    ],
    "replacement": [
      {
        "question": "¿Qué significa que son ectotermos?",
        "options": [
          "Que dependen del calor del entorno para regular su temperatura",
          "Que siempre viven congelados",
          "Que producen luz"
        ],
        "correctIndex": 0,
        "explanation": "Son ectotermos: el calor externo influye en su temperatura corporal."
      },
      {
        "question": "¿Qué recubre su piel?",
        "options": [
          "Lana",
          "Escamas",
          "Plumas"
        ],
        "correctIndex": 1,
        "explanation": "Las escamas son parte de la cubierta corporal de los lagartos."
      },
      {
        "question": "¿Qué consume principalmente la iguana verde?",
        "options": [
          "Solo peces",
          "Solo carroña",
          "Alimentos vegetales"
        ],
        "correctIndex": 2,
        "explanation": "La iguana verde se alimenta principalmente de hojas, flores y frutos."
      }
    ]
  },
  {
    "slug": "siwa",
    "scientific_name": "Identificación taxonómica pendiente",
    "field": "identificationNote",
    "previous": "Siwa es la denominación del recinto 42. El croquis no ofrece información suficiente para asignarle una especie o incluso un grupo con certeza; se requiere el registro del parque.",
    "replacement": "Referencia educativa: Cavia tschudii, cuy silvestre."
  },
  {
    "slug": "siwa",
    "scientific_name": "Identificación taxonómica pendiente",
    "field": "tagline",
    "previous": "Un nombre del croquis que debemos confirmar",
    "replacement": "Un pequeño roedor entre los pastos"
  },
  {
    "slug": "siwa",
    "scientific_name": "Identificación taxonómica pendiente",
    "field": "description",
    "previous": "El recinto 42 aparece identificado como Siwa. Para no asociar este nombre local a un animal equivocado, su ficha mantiene pendientes la identidad científica, el hábitat y la alimentación. El registro de la institución permitirá completar la infografía con datos del ejemplar correcto.",
    "replacement": "El cuy silvestre es un pequeño roedor sudamericano de cuerpo compacto, orejas redondeadas y pelaje pardo que se camufla entre la vegetación. Busca pastos y otras plantas cerca de refugios naturales. Sus incisivos crecen continuamente y se desgastan al roer y masticar."
  },
  {
    "slug": "siwa",
    "scientific_name": "Identificación taxonómica pendiente",
    "field": "stats",
    "previous": [
      {
        "label": "Grupo",
        "value": "Por confirmar"
      },
      {
        "label": "Actividad",
        "value": "Por confirmar"
      },
      {
        "label": "Reproducción",
        "value": "Por confirmar"
      },
      {
        "label": "Recinto del croquis",
        "value": "42"
      }
    ],
    "replacement": [
      {
        "label": "Grupo",
        "value": "Roedores"
      },
      {
        "label": "Actividad",
        "value": "Principalmente crepuscular"
      },
      {
        "label": "Reproducción",
        "value": "Vivípara"
      },
      {
        "label": "Alimentación",
        "value": "Herbívora"
      }
    ]
  },
  {
    "slug": "siwa",
    "scientific_name": "Identificación taxonómica pendiente",
    "field": "habitat",
    "previous": [
      "Pendiente de identificación institucional"
    ],
    "replacement": [
      "Pastizales sudamericanos",
      "Matorrales y vegetación densa"
    ]
  },
  {
    "slug": "siwa",
    "scientific_name": "Identificación taxonómica pendiente",
    "field": "diet",
    "previous": [
      "Pendiente de identificación institucional",
      "No ofrecer alimento a los animales"
    ],
    "replacement": [
      "Pastos",
      "Hojas",
      "Otras plantas"
    ]
  },
  {
    "slug": "siwa",
    "scientific_name": "Identificación taxonómica pendiente",
    "field": "facts",
    "previous": [
      {
        "title": "Nombres locales",
        "detail": "Un nombre local sin identificación científica puede ser ambiguo."
      },
      {
        "title": "Información responsable",
        "detail": "No se deben inventar dieta, hábitat o reproducción cuando la identidad no está confirmada."
      },
      {
        "title": "Visita respetuosa",
        "detail": "No ofrecer alimento evita interferir con los cuidados y dietas indicados por el personal."
      }
    ],
    "replacement": [
      {
        "title": "Dientes en crecimiento",
        "detail": "Sus incisivos crecen continuamente y se desgastan al alimentarse."
      },
      {
        "title": "Refugio entre plantas",
        "detail": "La vegetación densa le ofrece cobertura frente a los depredadores."
      },
      {
        "title": "Visita respetuosa",
        "detail": "No ofrecer alimento evita interferir con los cuidados y dietas indicados por el personal."
      }
    ]
  },
  {
    "slug": "siwa",
    "scientific_name": "Identificación taxonómica pendiente",
    "field": "quiz",
    "previous": [
      {
        "question": "¿Qué dato falta para identificar con certeza a Siwa?",
        "options": [
          "La identificación científica del registro del parque",
          "El color del navbar",
          "La foto de otra especie"
        ],
        "correctIndex": 0,
        "explanation": "Un nombre local sin identificación científica puede ser ambiguo."
      },
      {
        "question": "¿Qué se debe hacer si la especie no está confirmada?",
        "options": [
          "Copiar toda la ficha de otro animal",
          "Dejar los datos pendientes y consultar al parque",
          "Adivinar la dieta"
        ],
        "correctIndex": 1,
        "explanation": "No se deben inventar dieta, hábitat o reproducción cuando la identidad no está confirmada."
      },
      {
        "question": "¿Qué conducta es adecuada durante la visita?",
        "options": [
          "Darles golosinas",
          "Arrojar comida al recinto",
          "No ofrecer alimento a los animales"
        ],
        "correctIndex": 2,
        "explanation": "No ofrecer alimento evita interferir con los cuidados y dietas indicados por el personal."
      }
    ],
    "replacement": [
      {
        "question": "¿Qué ocurre con sus incisivos?",
        "options": [
          "Crecen continuamente",
          "Se convierten en plumas",
          "Desaparecen al crecer"
        ],
        "correctIndex": 0,
        "explanation": "Sus incisivos crecen continuamente y se desgastan al alimentarse."
      },
      {
        "question": "¿Dónde puede encontrar refugio?",
        "options": [
          "Sobre el hielo oceánico",
          "Entre la vegetación densa",
          "En arrecifes marinos"
        ],
        "correctIndex": 1,
        "explanation": "La vegetación densa le ofrece cobertura frente a los depredadores."
      },
      {
        "question": "¿Qué conducta es adecuada durante la visita?",
        "options": [
          "Darles golosinas",
          "Arrojar comida al recinto",
          "No ofrecer alimento a los animales"
        ],
        "correctIndex": 2,
        "explanation": "No ofrecer alimento evita interferir con los cuidados y dietas indicados por el personal."
      }
    ]
  }
]
$education$::jsonb) as p(slug text, scientific_name text, field text, previous jsonb, replacement jsonb)
), replacements as (
  select s.slug, s.version, s.profile, to_jsonb(s) as before_data,
    jsonb_object_agg(p.field, p.replacement) as fields
  from public.zoo_species s
  join patches p on p.slug = s.slug
    and p.scientific_name = s.profile->>'scientificName'
    and s.profile->p.field = p.previous
  group by s.slug
), changed as (
  update public.zoo_species s
  set profile = s.profile || r.fields, version = s.version + 1
  from replacements r
  where s.slug = r.slug and s.version = r.version and s.profile = r.profile
  returning s.slug, r.before_data, to_jsonb(s) as after_data
), audited as (
  insert into private.zoo_catalog_audit(actor_id, action, entity_key, before_data, after_data)
  select null, 'species-education-review', slug, before_data, after_data from changed
  returning entity_key
)
select count(*) as updated_species from audited;
