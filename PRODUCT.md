# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Público principal, confirmado: visitantes del Parque Zoológico La Totorilla antes y durante su visita. Necesitan consultar horarios y tarifas, orientarse con el mapa y aprender sobre las especies.
- Público secundario: personal autorizado que mantiene tarifas, modera fotografías y consulta documentos y reclamaciones.
- Otros roles de los flujos públicos existentes: visitantes que comparten fotos, remitentes de Mesa de Partes y consumidores o representantes que presentan reclamos o quejas.
- La consulta de información y fichas es pública; no debe exigir una cuenta. Una sesión de visitante, incluso anónima, no equivale a autorización administrativa.

## Product Purpose

La plataforma web del Parque Zoológico La Totorilla, en Ayacucho, Perú, reúne información de visita, orientación y contenido educativo para acompañar la experiencia presencial. Integra también participación comunitaria y canales de comunicación con la administración.

El éxito consiste en que el visitante encuentre la información necesaria para preparar su visita, pueda orientarse durante el recorrido y acceda al contenido de la especie correcta sin barreras innecesarias. El personal debe poder gestionar los flujos existentes sin exponer datos privados ni permisos administrativos.

## Positioning

Es una herramienta vinculada al parque y sus recintos, no un catálogo genérico de fauna. Relaciona el mapa y la búsqueda de animales con fichas educativas públicas; el alcance confirmado incluye acceso directo a la infografía de cada especie mediante un QR en su señalización física.

## Operating Context

- Se utiliza desde navegadores modernos, tanto antes de llegar como durante la visita, en móviles, tablets y computadoras. No se ha confirmado una prioridad exclusiva entre esos momentos de uso.
- El contenido público existente está en español.
- `src/shared/site.ts` centraliza el nombre, dirección y horario que muestra la aplicación. Los valores allí presentes son contenido operativo del repositorio, no una validación externa de su vigencia.
- El mapa y el catálogo permiten buscar animales y localizar sus recintos. Las fichas incorporan información educativa, recursos de audio disponibles, datos curiosos y cuestionarios.
- El proyecto existente usa React, TypeScript, Vite, Tailwind CSS y React Router; Supabase proporciona autenticación, datos y archivos. La configuración de despliegue incluye la SPA y API Node en Vercel.
- El desarrollo local se inicia con `npm run dev`; el documento de entrada de la SPA es `index.html`.

## Capabilities and Constraints

### Alcance confirmado

- Mantener información de visita, tarifas de ingreso y estacionamiento, mapa, búsqueda de animales y fichas educativas.
- Mantener Comunidad: envío de fotos, revisión administrativa previa a su publicación y solicitudes de eliminación por el propietario.
- Mantener Mesa de Partes: presentación de solicitudes, PDF opcional, identificador de recepción y consulta restringida al personal autorizado.
- Mantener Libro de Reclamaciones: registro de reclamos o quejas, hoja imprimible, copia por correo cuando corresponda y bandeja privada del personal. Su funcionamiento depende de configuración legal y del servicio de correo; no se debe simular un registro exitoso si no está disponible.
- Mantener el panel administrativo protegido para tarifas, moderación y gestión de documentos y reclamaciones. El CMS de fauna permite administrar fichas, recursos, cuestionarios y recintos; sus migraciones se aplicaron y verificaron por MCP en Supabase el 27 de octubre de 2026. El panel requiere las variables privadas de servidor y la nueva aplicación/API; no se ha desplegado esta versión. El catálogo estático se conserva como importación inicial y respaldo de entornos aún no configurados.
- Proporcionar un QR y una infografía por especie. Las rutas públicas `/fauna/:slug` cubren los 57 animales o grupos nominales del croquis mediante tres fichas originales y 54 nuevas. Los nombres ambiguos y grupos no equivalen a especies taxonómicas confirmadas. Esta cobertura de páginas no acredita identificación institucional ni instalación física de QR. No se requiere un generador de QR dentro de la aplicación.

### Límites existentes que deben respetarse

- No existen compras, reservas, cobros ni emisión de boletos. Consultar tarifas no es comprar una entrada.
- Las operaciones sensibles requieren validación y autorización en servidor y base de datos; ocultar controles en la interfaz no sustituye esos controles.
- Las credenciales privilegiadas permanecen en el servidor. Los archivos de fotos y documentos se almacenan en buckets privados con acceso controlado.
- Conservar las validaciones y límites de archivos existentes: fotos raster JPG/PNG/WebP procesadas a WebP; PDF opcional de hasta 3 MiB para Mesa de Partes. Los límites completos están documentados en `docs/01-analisis-de-sistema/05-restricciones.md` y aplicados en cliente, API y almacenamiento.
- No convertir la autenticación institucional en alta administrativa automática: la membresía autorizada es explícita.
- No afirmar que una implementación presente en el código esté verificada de extremo a extremo en producción.

### Decisiones o verificaciones pendientes

- Confirmar las identificaciones taxonómicas y categorías de conservación pendientes de las fichas; sustituir las fotos y audios prestados por recursos propios, reutilizados provisionalmente con autorización del usuario. Validar dominio y URLs definitivas, códigos QR y señalización física de todas las especies. La cobertura nominal del croquis ya dispone de páginas; no demuestra cobertura taxonómica o física completa.
- Validar la historia, hitos, misión, visión y afirmaciones de rescate con la institución: `src/features/zoo/history.data.ts` identifica estos textos como provisionales y contiene un TODO de validación. No tratarlos como evidencia institucional confirmada.
- Confirmar con el responsable el dominio institucional definitivo y las redirecciones de acceso, así como las obligaciones legales de conservación y atención de reclamaciones. El código por sí solo no acredita cumplimiento legal.
- No hay objetivos cuantitativos de conversión, tráfico, rendimiento o disponibilidad confirmados para este registro.

## Brand Commitments

- Nombre confirmado: **Parque Zoológico La Totorilla**.
- Mantener el contenido público en español y el enfoque educativo, familiar y de conservación.
- Conservar la relación del contenido con el parque de Ayacucho y su fauna, sin inventar acreditaciones, cifras, resultados ni afirmaciones legales.
- El logo y los recursos existentes son activos disponibles, no una autorización para alterar la identidad ni una prueba de procedencia o licencia. Este registro no establece una nueva dirección visual.

## Evidence on Hand

- `src/shared/site.ts`: datos institucionales usados por la aplicación.
- `src/features/animals/animals.data.ts`, `src/features/animals/animals.service.ts` y `src/pages/AnimalPage.tsx`: catálogo y fichas educativas existentes.
- `src/features/zoo/map.data.ts`, `src/features/zoo/map-animals.ts`, `src/pages/MapaPage.tsx` y `public/maps.png`: mapa, recintos y búsqueda.
- `src/features/tickets/`: tarifas base y consulta de modificaciones persistidas.
- `src/features/community/`, `src/features/requests/`, `src/features/claims/`, `api/`, `server/` y `supabase/`: implementación de los flujos de participación, gestión y sus controles.
- `public/`: logo, imágenes de animales y del parque, banner y recursos de audio. La presencia de un archivo no confirma por sí sola su autenticidad, derechos o vigencia.
- `docs/01-analisis-de-sistema/`: actores, requisitos, restricciones y distinción entre alcance implementado y pendiente. RF21 documenta el requisito de QR por especie.
- No se han aportado testimonios, métricas verificadas, acreditaciones ni pruebas de cobertura física completa de los QR. No fabricarlos.

## Product Principles

1. Priorizar al visitante antes y durante su recorrido sin bloquear la consulta pública con registro obligatorio.
2. Conectar orientación física y aprendizaje: cada recinto, especie, ficha y QR debe corresponder correctamente.
3. Separar participación pública, identidad y autorización administrativa; proteger archivos y datos personales.
4. Comunicar estados reales: pendiente de moderación no significa publicado; configuración o envío incompletos no significan éxito.
5. Preservar el alcance confirmado y distinguir hechos comprobados de contenido provisional, requisitos pendientes y nuevas funcionalidades.

## Accessibility & Inclusion

- Mantener compatibilidad móvil y uso mediante teclado, según lo confirmado durante init.
- Preservar semántica, indicadores de foco y soporte de movimiento reducido existentes al modificar controles y formularios.
- No se ha establecido una certificación o nivel normativo específico, un idioma adicional ni otras obligaciones de accesibilidad particulares. No afirmar cumplimiento no verificado.
