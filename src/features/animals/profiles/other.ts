import type { AnimalProfile } from './profile'

export const otherProfiles: AnimalProfile[] = [
  {
    slug: 'tortugas', name: 'Tortugas', scientificName: 'Testudines · especies por confirmar',
    identificationNote: 'El croquis agrupa tortugas y lagartos. Se ofrece una ficha de grupo sin atribuir una especie ni un modo de vida único a todas las tortugas.',
    tagline: 'Un caparazón que forma parte del cuerpo',
    description: 'Las tortugas son reptiles que se reconocen por su caparazón, integrado en su esqueleto. Existen especies terrestres, de agua dulce y marinas, con dietas diferentes. Las especies del parque deben identificarse para precisar sus necesidades de ambiente y alimentación.',
    group: 'Reptiles', activity: 'Variable según la especie', reproduction: 'Ovípara', trait: ['Cubierta corporal', 'Caparazón'],
    habitat: ['Tierra firme, agua dulce o mar, según la especie', 'Ambiente del ejemplar pendiente de identificación'],
    diet: ['Herbívora, omnívora o carnívora según la especie', 'No todas las tortugas tienen la misma dieta'],
    learning: [
      ['Parte del esqueleto', 'El caparazón es parte del cuerpo de la tortuga; no es una casa que pueda abandonar.', '¿Puede una tortuga salir de su caparazón?', 'No, forma parte de su cuerpo', 'Sí, como un cangrejo ermitaño', 'Solo para dormir'],
      ['Dietas diferentes', 'La alimentación varía entre especies de tortugas.', '¿Todas las tortugas comen lo mismo?', 'No, depende de la especie', 'Sí, solo lechuga', 'Sí, solo peces'],
      ['Son reptiles', 'Las tortugas son reptiles y se reproducen mediante huevos.', '¿A qué grupo pertenecen?', 'Reptiles', 'Anfibios', 'Mamíferos'],
    ],
  },
  {
    slug: 'lagartos', name: 'Lagartos', scientificName: 'Squamata · especies por confirmar',
    identificationNote: 'Lagartos es una denominación amplia del croquis. La ficha describe rasgos generales y no identifica a los ejemplares del herpetario.',
    tagline: 'Escamas y diversidad de formas',
    description: 'Los lagartos son reptiles escamosos con gran diversidad de tamaños, ambientes y dietas. Regulan su temperatura mediante el comportamiento, aprovechando el calor del entorno o buscando refugio. Es necesario identificar los ejemplares para completar sus datos particulares.',
    group: 'Reptiles escamosos', activity: 'Variable según la especie', reproduction: 'Ovípara o vivípara según la especie', trait: ['Piel', 'Con escamas'],
    habitat: ['Ambientes terrestres o semiacuáticos, según la especie', 'Hábitat particular pendiente de identificación'],
    diet: ['Insectos, otros animales o vegetales, según la especie', 'No existe una dieta única para todos los lagartos'],
    learning: [
      ['Calor del ambiente', 'Son ectotermos: el calor externo influye en su temperatura corporal.', '¿Qué significa que son ectotermos?', 'Que dependen del calor del entorno para regular su temperatura', 'Que siempre viven congelados', 'Que producen luz'],
      ['Piel con escamas', 'Las escamas son parte de la cubierta corporal de los lagartos.', '¿Qué recubre su piel?', 'Escamas', 'Plumas', 'Lana'],
      ['Diversidad de dietas', 'Algunos lagartos comen insectos, otros vegetales y otros una combinación de alimentos.', '¿Cómo se conoce la dieta apropiada de un lagarto?', 'Identificando la especie', 'Dando lo mismo a todos', 'Copiando la dieta de un ave'],
    ],
  },
  {
    slug: 'siwa', name: 'Siwa', scientificName: 'Identificación taxonómica pendiente',
    identificationNote: 'Siwa es la denominación del recinto 42. El croquis no ofrece información suficiente para asignarle una especie o incluso un grupo con certeza; se requiere el registro del parque.',
    tagline: 'Un nombre del croquis que debemos confirmar',
    description: 'El recinto 42 aparece identificado como Siwa. Para no asociar este nombre local a un animal equivocado, su ficha mantiene pendientes la identidad científica, el hábitat y la alimentación. El registro de la institución permitirá completar la infografía con datos del ejemplar correcto.',
    group: 'Por confirmar', activity: 'Por confirmar', reproduction: 'Por confirmar', trait: ['Recinto del croquis', '42'],
    habitat: ['Pendiente de identificación institucional'], diet: ['Pendiente de identificación institucional', 'No ofrecer alimento a los animales'],
    learning: [
      ['Nombres locales', 'Un nombre local sin identificación científica puede ser ambiguo.', '¿Qué dato falta para identificar con certeza a Siwa?', 'La identificación científica del registro del parque', 'El color del navbar', 'La foto de otra especie'],
      ['Información responsable', 'No se deben inventar dieta, hábitat o reproducción cuando la identidad no está confirmada.', '¿Qué se debe hacer si la especie no está confirmada?', 'Dejar los datos pendientes y consultar al parque', 'Adivinar la dieta', 'Copiar toda la ficha de otro animal'],
      ['Visita respetuosa', 'No ofrecer alimento evita interferir con los cuidados y dietas indicados por el personal.', '¿Qué conducta es adecuada durante la visita?', 'No ofrecer alimento a los animales', 'Darles golosinas', 'Arrojar comida al recinto'],
    ],
  },
]
