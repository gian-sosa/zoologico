# Zoológico La Totorilla · Ayacucho, Perú

**[Visitar la plataforma](https://www.zoototorilla.lat) · [Explorar el zoológico](https://www.zoototorilla.lat/explorar) · [Consultar tarifas](https://www.zoototorilla.lat/entradas)**

La plataforma web del **Centro Ecológico Recreacional La Totorilla** ayuda a preparar una visita, orientarse dentro del zoológico y aprender sobre los animales que lo habitan. También ofrece canales de atención ciudadana y un panel donde el personal mantiene la información que consulta el público.

## Una visita con dos mapas

¿Dónde puedo ver a un animal en el zoológico? ¿En qué lugares del mundo vive su especie? La plataforma conecta esas dos preguntas a través de las **fichas de fauna**.

| | Croquis del zoológico | Mapa de distribución |
|---|---|---|
| **Qué muestra** | Los recintos del parque, las especies asociadas y su disponibilidad para la visita. | Las regiones del Perú o los países y territorios con registros de la especie, según los datos disponibles. |
| **Cómo se usa** | Busca por nombre o número de recinto, amplía el croquis y elige una especie si varias comparten el espacio. | Abre la ficha y consulta las zonas resaltadas. Un registro indica presencia en parte del territorio, no en toda su superficie. |

**Prueba el recorrido:** busca «alpaca» en [Explorar](https://www.zoototorilla.lat/explorar#fauna) o abre directamente la [ficha de la alpaca](https://www.zoototorilla.lat/fauna/alpaca). Identifica su recinto, descubre qué come y responde las preguntas al final de la ficha. Cada respuesta incluye una explicación.

Las fichas combinan fotografías, datos clave, hábitat, alimentación, curiosidades y audios cuando están disponibles. Si la identificación de un ejemplar es incierta, la ficha distingue la especie de referencia al presentar su estado de conservación. Cada ficha publicada tiene un enlace propio que se puede compartir o usar en un código QR.

## Antes y después de la visita

- **Planificar el recorrido.** En [Inicio](https://www.zoototorilla.lat) encontrarás horarios, ubicación, normas de visita e historia del centro. [Entradas](https://www.zoototorilla.lat/entradas) permite consultar los precios de ingreso y estacionamiento. La plataforma no vende ni reserva entradas.
- **Conocer al equipo.** [Nosotros](https://www.zoototorilla.lat/nosotros) presenta a las personas que trabajan en La Totorilla, sus ocupaciones y sus historias.
- **Presentar una solicitud.** La [Mesa de Partes](https://www.zoototorilla.lat/mesadepartes) permite enviar un documento al centro y adjuntar un PDF de forma opcional.
- **Registrar una queja o un reclamo.** El [Libro de Reclamaciones](https://www.zoototorilla.lat/libro-de-reclamaciones) permite obtener una hoja imprimible al completar el registro.

## Cómo se mantiene la información

El catálogo distingue entre **la especie**, que tiene una ficha educativa, y **el recinto**, que tiene una ubicación y un estado de visita. Una especie puede estar en varios recintos. Si uno cierra por mantenimiento, el público puede consultar si todavía hay otro disponible para verla.

Desde el panel, los administradores pueden preparar y previsualizar fichas antes de publicarlas, actualizar recintos y tarifas, y editar los perfiles del equipo. Las solicitudes y reclamaciones llegan a bandejas privadas. Los permisos dependen del rol asignado al personal: aparecer en la sección pública «Nosotros» no concede acceso administrativo.

## Proyecto y documentación

Proyecto académico de **Ingeniería de Sistemas** de la **Universidad Nacional de San Cristóbal de Huamanga (UNSCH)**, desarrollado para el curso **IS-488 · Arquitectura de Software (2026-II)**.

La interfaz utiliza React y TypeScript. El backend en Node.js organiza las funciones del sistema en módulos de una misma aplicación. Supabase proporciona PostgreSQL, autenticación y almacenamiento de archivos.

| Para conocer… | Consulta |
|---|---|
| A quién sirve el sistema y qué necesidades atiende | [Actores](docs/01-analisis-de-sistema/01-actores.md) e [historias de usuario](docs/01-analisis-de-sistema/02-historias-del-usuario.md) |
| Cómo se relacionan las funciones, los requisitos y las pruebas | [Especificación funcional y criterios de aceptación](docs/01-analisis-de-sistema/03-requisitos-funcionales.md) |
| Cómo está organizado el software | [Arquitectura](docs/02-arquitectura-software/arquitectura-inicial.md) y [diagramas C4](docs/04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md) |
| Cómo ejecutar, verificar y desplegar el proyecto | [Guía técnica](GUIA-TECNICA.md#ejecutar-y-verificar) y [base de datos](BD.md) |

[Ver toda la documentación](docs/README.md)

Posible despliegue de sistema en entorno real: marzo 2027
