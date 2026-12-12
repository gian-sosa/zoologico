import type { AnimalProfile } from './profile'

export const otherProfiles: AnimalProfile[] = [
  {
    slug: 'tortugas', name: 'Tortugas', scientificName: 'Testudines · especies por confirmar',
    identificationNote: 'Referencia educativa: Chelonoidis denticulatus, tortuga de patas amarillas.',
    tagline: 'Un caparazón que forma parte del cuerpo',
    description: 'La tortuga de patas amarillas es un reptil terrestre de los bosques húmedos sudamericanos. Se reconoce por las escamas amarillentas de sus patas y por su caparazón abombado, que forma parte del esqueleto. Recorre el suelo del bosque en busca de frutos caídos, hojas y otros alimentos.',
    group: 'Reptiles', activity: 'Diurna', reproduction: 'Ovípara', trait: ['Cubierta corporal', 'Caparazón'],
    habitat: ['Bosques húmedos sudamericanos', 'Suelo del bosque y hojarasca'],
    diet: ['Frutos caídos', 'Hojas y flores', 'Hongos y pequeños invertebrados'],
    learning: [
      ['Parte del esqueleto', 'El caparazón es parte del cuerpo de la tortuga; no es una casa que pueda abandonar.', '¿Puede una tortuga salir de su caparazón?', 'No, forma parte de su cuerpo', 'Sí, como un cangrejo ermitaño', 'Solo para dormir'],
      ['Frutos del bosque', 'Los frutos caídos forman parte de su alimentación en el suelo del bosque.', '¿Qué alimento puede encontrar en el suelo?', 'Frutos caídos', 'Solo peces marinos', 'Solo hielo'],
      ['Son reptiles', 'Las tortugas son reptiles y se reproducen mediante huevos.', '¿A qué grupo pertenecen?', 'Reptiles', 'Anfibios', 'Mamíferos'],
    ],
  },
  {
    slug: 'lagartos', name: 'Lagartos', scientificName: 'Squamata · especies por confirmar',
    identificationNote: 'Referencia educativa: Iguana iguana, iguana verde.',
    tagline: 'Una vida entre ramas y hojas',
    description: 'La iguana verde es un lagarto de cola larga, cresta dorsal y una papada que utiliza en sus exhibiciones. Es una excelente trepadora y pasa buena parte del día en árboles de ambientes tropicales. Aprovecha el sol para calentarse y se alimenta principalmente de hojas, flores y frutos.',
    group: 'Reptiles escamosos', activity: 'Diurna', reproduction: 'Ovípara', trait: ['Habilidad', 'Trepar árboles'],
    habitat: ['Bosques tropicales americanos', 'Árboles próximos a ríos'],
    diet: ['Hojas', 'Flores', 'Frutos'],
    learning: [
      ['Calor del ambiente', 'Son ectotermos: el calor externo influye en su temperatura corporal.', '¿Qué significa que son ectotermos?', 'Que dependen del calor del entorno para regular su temperatura', 'Que siempre viven congelados', 'Que producen luz'],
      ['Piel con escamas', 'Las escamas son parte de la cubierta corporal de los lagartos.', '¿Qué recubre su piel?', 'Escamas', 'Plumas', 'Lana'],
      ['Menú vegetal', 'La iguana verde se alimenta principalmente de hojas, flores y frutos.', '¿Qué consume principalmente la iguana verde?', 'Alimentos vegetales', 'Solo peces', 'Solo carroña'],
    ],
  },
  {
    slug: 'siwa', name: 'Siwa', scientificName: 'Identificación taxonómica pendiente',
    identificationNote: 'Referencia educativa: Cavia tschudii, cuy silvestre.',
    tagline: 'Un pequeño roedor entre los pastos',
    description: 'El cuy silvestre es un pequeño roedor sudamericano de cuerpo compacto, orejas redondeadas y pelaje pardo que se camufla entre la vegetación. Busca pastos y otras plantas cerca de refugios naturales. Sus incisivos crecen continuamente y se desgastan al roer y masticar.',
    group: 'Roedores', activity: 'Principalmente crepuscular', reproduction: 'Vivípara', trait: ['Alimentación', 'Herbívora'],
    habitat: ['Pastizales sudamericanos', 'Matorrales y vegetación densa'], diet: ['Pastos', 'Hojas', 'Otras plantas'],
    learning: [
      ['Dientes en crecimiento', 'Sus incisivos crecen continuamente y se desgastan al alimentarse.', '¿Qué ocurre con sus incisivos?', 'Crecen continuamente', 'Se convierten en plumas', 'Desaparecen al crecer'],
      ['Refugio entre plantas', 'La vegetación densa le ofrece cobertura frente a los depredadores.', '¿Dónde puede encontrar refugio?', 'Entre la vegetación densa', 'En arrecifes marinos', 'Sobre el hielo oceánico'],
      ['Visita respetuosa', 'No ofrecer alimento evita interferir con los cuidados y dietas indicados por el personal.', '¿Qué conducta es adecuada durante la visita?', 'No ofrecer alimento a los animales', 'Darles golosinas', 'Arrojar comida al recinto'],
    ],
  },
]
