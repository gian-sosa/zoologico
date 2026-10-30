# 02 · Historias de usuario

[Índice](../README.md) · [Actores](01-actores.md) · [Requisitos](03-requisitos-funcionales.md)

Las historias están vinculadas con flujos existentes; **implementado en código** no significa necesariamente operativo en un entorno sin secretos, OAuth, migraciones o correo configurados.

| ID | Historia de usuario | Criterio de aceptación | Estado |
|---|---|---|---|
| HU01 | Como visitante, quiero consultar horarios, ubicación y tarifas para planificar la visita. | Información pública y tarifas base si fallan overrides. | Implementado. |
| HU02 | Como visitante, quiero localizar animales y recintos en un croquis interactivo. | Búsqueda, zoom y recintos con ubicación conocida. | Implementado parcialmente según cobertura del mapa. |
| HU03 | Como visitante, quiero abrir una ficha de especie para aprender sobre ella. | `/fauna/:slug` sirve ficha pública disponible; URL inválida se gestiona. | Implementado para fichas existentes. |
| HU04 | Como visitante, quiero escuchar sonidos y responder cuestionarios para aprender. | Recursos disponibles, interacción y retroalimentación. | Implementado donde existe contenido. |
| HU05 | Como participante, quiero subir fotos para compartirlas. | WebP procesado y estado `pending` hasta revisión. | Implementado; requiere sesión y servicios. |
| HU06 | Como propietario, quiero pedir la retirada de una foto. | Comprobación de `owner_id` y decisión del personal. | Implementado. |
| HU07 | Como personal, quiero iniciar sesión para gestionar funciones protegidas. | OAuth más membresía explícita; solo dominio no basta. | Implementado, configuración necesaria. |
| HU08 | Como administrador, quiero modificar o restablecer tarifas para tener precios actuales. | `POST /api/tariffs`, autorización y persistencia. | Implementado. |
| HU09 | Como administrador, quiero aprobar o rechazar fotografías. | Cambios permitidos solo desde `pending`. | Implementado. |
| HU10 | Como remitente, quiero presentar un documento y adjuntar un PDF opcional. | Validación, consentimiento y registro de recepción. | Implementado. |
| HU11 | Como administrador, quiero revisar y eliminar documentos autorizados. | Bandeja privada y borrado controlado. | Implementado. |
| HU12 | Como consumidor, quiero registrar una reclamación. | Campos válidos, configuración habilitada y clave idempotente. | Implementado, condicionado. |
| HU13 | Como consumidor, quiero imprimir mi hoja y recibir copia cuando corresponda. | Comprobante imprimible; correo aceptado o pendiente sin borrar el registro. | Implementado, correo condicionado. |
| HU14 | Como administrador, quiero consultar las hojas registradas. | Bandeja paginada con permisos. | Implementado. |
| HU15 | Como visitante, quiero usar un QR de cada especie para abrir su ficha en el móvil. | Cada cartel dirige a su ficha correcta sin autenticación. | Cobertura y señalización física pendientes de verificación. |
| HU16 | Como administrador, quiero crear, editar y archivar fichas de especies. | CRUD autorizado, validaciones y control de versión. | Implementado en CMS de fauna. |
| HU17 | Como administrador, quiero gestionar recintos y estados de visita. | Cambios validados y asociaciones consistentes. | Implementado en CMS de fauna. |
| HU18 | Como administrador, quiero asociar imágenes y audios a especies. | Subida autorizada de WebP/audio y referencia en ficha. | Implementado en API de medios; depende de configuración. |

## Relación con módulos de la aplicación

| Funcionalidad | Historias | Presentación React | Negocio y datos |
|---|---|---|---|
| Fauna, recintos, mapa y QR | HU02–HU04, HU15–HU18 | `src/modules/catalog/presentation/` | `server/modules/catalog/`, RPC y Storage |
| Fotos de visitantes | HU05–HU06, HU09 | `src/modules/photos/presentation/` | `server/modules/photos/`, Storage y RLS |
| Documentos / Mesa de Partes | HU10–HU11 | `src/modules/documents/presentation/` | `server/modules/documents/`, PDF y PostgreSQL |
| Reclamaciones | HU12–HU14 | `src/modules/claims/presentation/` | `server/modules/claims/`, SQL y correo condicionado |
| Tarifas | HU01, HU08 | `src/modules/tariffs/presentation/` | `server/modules/tariffs/`, RLS |
| Identidad y permisos | HU07 | `src/modules/auth/presentation/` | `server/core/auth/`, Supabase Auth |

El mapa es parte del **módulo catálogo** de la presentación, no un microservicio adicional. Las funcionalidades se explican mediante las **tres capas** del estilo (presentación, negocio y datos); Clean Architecture profundiza en las responsabilidades internas del negocio.

## Agrupación por objetivos

```mermaid
flowchart TB
    HU["Historias de usuario"] --> V["Experiencia pública<br/>HU01-HU04, HU15"]
    HU --> C["Participación y atención<br/>HU05-HU06, HU10, HU12-HU13"]
    HU --> A["Administración<br/>HU07-HU09, HU11, HU14, HU16-HU18"]
    V --> F["Mapa, fichas y educación"]
    C --> P["Fotos, PDF y reclamaciones"]
    A --> M["Catálogo, recintos, tarifas y bandejas"]
```

## Alcance y límites

- El catálogo de fauna **sí** tiene operaciones de escritura mediante `/api/fauna` y funciones SQL de lectura/cambio.
- La sección Entradas **no** realiza compra, reserva ni pago.
- Una ruta pública por especie permite construir un QR, pero el código no demuestra que todos los recintos tengan carteles impresos.
- El libro condicionado a configuración no equivale a operación institucional habilitada en producción.
- La bandeja de reclamaciones no implementa por sí sola un flujo completo de respuesta administrativa.

[Correspondencia HU → RF](03-requisitos-funcionales.md)
