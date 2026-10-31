# Diseño interno de módulos · Zoológico La Totorilla

[Índice](../../README.md) · [Estilo de tres capas](../../02-arquitectura-software/estilo-arquitectonico.md) · [Patrones](patrones-de-diseño.md) · [C4](../../04-modelo-c4/Nivel4-DiagramadeCodigo.md)

> **Proyecto:** Zoológico La Totorilla. **Backend:** monolito modular por capas, con composición funcional y una entrada HTTP común. **Alcance:** implementación del repositorio; la existencia de código no certifica su configuración en producción.

## 1. Propósito y límites

Describir las responsabilidades, dependencias y contratos internos de la aplicación actual. La separación del backend sigue los principios de Clean Architecture: el dominio no depende de HTTP, React ni Supabase; los casos de uso reciben las operaciones de persistencia y los servicios que necesitan.

Esto no significa que toda la aplicación sea independiente de Supabase. El frontend mantiene Auth, algunas consultas y la firma de URLs mediante el cliente público y RLS. La persistencia del servidor conserva las tablas, funciones RPC y buckets existentes; no hay microservicios ni bases de datos por módulo.

### Vista full-stack y tres capas lógicas

| Tres capas del estilo | Frontend · `src/` | Backend · `server/` |
|---|---|---|
| **Presentación** | Vistas en `src/modules/*/presentation` y rutas en `src/app/router.tsx`. | Controladores en `server/modules/*/presentation`. |
| **Lógica de negocio** | Hooks/acciones en `application` y reglas/datos trasladados a `domain`. | Casos de uso en `application` y reglas puras en `domain`. |
| **Datos** | Adaptadores en `infrastructure` y stores activos en `src/features/`. | Repositorios y adaptadores en `infrastructure`. |

Clean Architecture distingue aplicación y dominio dentro de negocio; no añade procesos desplegables. React se ejecuta en el navegador, separado del backend Node. El frontend organiza seis módulos: catálogo, fotografías, documentos, reclamaciones, tarifas y Auth. El backend compone cinco módulos de negocio y trata identidad como una preocupación transversal en `server/core/auth`. Véase la [vista full-stack](../../02-arquitectura-software/modulos-fullstack.md).

## 2. Estructura implementada

```text
src/
  app/router.tsx                    rutas públicas y vistas modulares
  modules/
    catalog/ photos/ documents/ claims/ tariffs/ auth/
      presentation/                 vistas y componentes del navegador
      application/                  hooks y acciones para UI
      domain/                       tipos, funciones y datos trasladados
      infrastructure/               adaptadores frontend
      index.ts                      interfaz pública frontend
  features/                         stores activos y reexportaciones
  pages/ components/                unidades transversales y compatibilidad
api/
  index.mjs                         única entrada desplegable de la API
server/
  app/
    bootstrap.mjs                   composición de los cinco módulos
    router.mjs                      selección del controlador por ruta
  core/
    auth/identity.mjs               token verificado y consulta de membresía
    database/client.mjs             clientes de servidor y contexto del actor
    database/result.mjs             extracción de resultados o propagación de errores
    errors/failure.mjs              errores semánticos de aplicación
    http/                          lectura limitada y traducción de errores a HTTP
  modules/
    catalog/
    photos/
    documents/
    claims/
    tariffs/
  vite-api.mjs                      adaptador para desarrollo local
  cleanup-photos.mjs                entrada operativa de limpieza
  retry-claim-emails.mjs            entrada operativa de reintentos de correo
shared/
  fauna.mjs                         reglas puras de especies y recintos
  claims.mjs                        reglas y representación de reclamaciones
```

Los cinco módulos contienen `domain/`, `application/`, `infrastructure/`, `presentation/` e `index.mjs`. No se crean clases ni interfaces TypeScript para cada operación: los puertos se expresan como objetos y funciones inyectados, documentados junto a las factorías de aplicación y ejercitados por pruebas.

En el frontend, las rutas antiguas incluyen fachadas de compatibilidad; algunas implementaciones siguen activas en `src/features/`. Tener carpetas por capas no demuestra una migración completa a un núcleo puro.

| Capa / límite | Responsabilidad | Ejemplo real | No debe asumir |
|---|---|---|---|
| `domain/` | Validaciones e invariantes puras. | `photoDecision`, `catalogChange`, `tariffChange`. | Peticiones HTTP, SDK, secretos o consultas. |
| `application/` | Ejecutar casos de uso y coordinar efectos mediante puertos. | `createPhotos`, `createClaims`. | Implementaciones concretas de repositorios, `req` o `res`. |
| `infrastructure/` | Implementar persistencia, procesamiento e integraciones. | `photosRepository`, `sanitizeWebp`, `sendClaimReceipt`. | Decidir la respuesta HTTP. |
| `presentation/` | Interpretar métodos, cabeceras y cuerpos; devolver estados y JSON. | `photosController`, `catalogController`. | Ejecutar consultas Supabase directamente. |
| `index.mjs` | Ensamblar el módulo y exponer sus capacidades públicas. | `catalogModule`, `photosModule`. | Ser un repositorio o una nueva API remota. |
| `server/app/` | Componer módulos y registrar rutas. | `createBackend`, `createRouter`. | Importar arbitrariamente archivos internos de otro módulo. |

**Dependencias de código:** aplicación importa dominio y errores semánticos; infraestructura implementa los puertos que recibe la aplicación. `index.mjs` conecta las piezas. Esta dirección no debe confundirse con el orden de ejecución de una solicitud, que sí termina invocando al adaptador de persistencia.

El catálogo reutiliza el procesador de imágenes expuesto como `photoImages` por la interfaz pública de fotografías. Esa colaboración se conecta en `bootstrap.mjs`, sin importar el archivo interno de Sharp desde catálogo.

## 3. Entrada común y contratos HTTP

[Composición](../../../server/app/bootstrap.mjs) · [Router](../../../server/app/router.mjs) · [Configuración Vercel](../../../vercel.json)

| Ruta pública | Métodos | Controlador / caso de uso | Resultado principal |
|---|---|---|---|
| `/api/fauna` | `GET`, `POST` | `catalogController`; `read`, `change`. | Catálogo `{ species, enclosures }`; lectura administrativa mediante `admin=1`. |
| `/api/fauna-media` | `POST` | `mediaController`; `upload`. | `201` con `{ src }` para el recurso del catálogo. |
| `/api/photos` | `POST`, `PATCH` | `photosController`; `upload`, `moderate`. | `201` con `{ id }`; decisiones con `{ id, action }`, salvo solicitud de retirada: `{ id }`. |
| `/api/documents` | `POST`, `DELETE` | `documentsController`; `submit`, `remove`. | `{ id }`, con `201` al registrar y `200` al eliminar. |
| `/api/claims` | `GET`, `POST` | `claimsController`; configuración pública y `submit`. | `{ provider, ready }` o constancia de la hoja registrada. |
| `/api/tariffs` | `POST` | `tariffsController`; `change`. | `{ ok: true }` al guardar o restablecer tarifas. |

Los rewrites de Vercel apuntan a `api/index.mjs`; no existen implementaciones de negocio independientes en `api/photos.mjs` o `api/fauna.mjs`. El router admite tanto la URL pública como la URL interna reescrita. Solo interpreta `__route` cuando la ruta recibida es `/api/index`.

Las respuestas establecen `Cache-Control: no-store`. Los métodos no admitidos reciben `405` y `Allow`; una ruta desconocida del router recibe `404`. Los errores semánticos, como `invalid`, `forbidden`, `conflict` o `quota`, se traducen a HTTP en `core/http/failure-status.mjs`. Los controladores también conservan el tratamiento específico de errores de persistencia de cada flujo.

En desarrollo, `server/vite-api.mjs` adapta `status()` y `json()` de la respuesta Node y llama al mismo backend. Las variables privadas se cargan únicamente para el servidor. `npm run dev` ejecuta este mecanismo; `npm run preview` solo sirve el build estático y no sustituye la API.

## 4. Catálogo: especies, recintos y multimedia

[Aplicación](../../../server/modules/catalog/application/catalog.mjs) · [Repositorio](../../../server/modules/catalog/infrastructure/repository.mjs) · [Reglas compartidas](../../../shared/fauna.mjs)

El catálogo **sí dispone de CMS y persistencia** en `zoo_species`, `zoo_enclosures` y `zoo_species_enclosures`. Las fichas incluyen publicación (`published`, `draft`, `archived`), disponibilidad y asociaciones a recintos. Las reglas compartidas validan perfil, cuestionario, coordenadas y recursos permitidos.

1. El controlador verifica al actor si la lectura solicita borradores o si hay una escritura.
2. `catalog.change` valida acción, registro y versión esperada.
3. El repositorio ejecuta `zoo_catalog_change` con acción, registro, versión y actor.
4. PostgreSQL aplica la modificación, las asociaciones y la auditoría en una transacción, con control optimista de versión.
5. El caso de uso consulta `zoo_catalog_read` y devuelve el catálogo actualizado. Un conflicto de versión se presenta como `409` y `VERSION_CONFLICT`.

```mermaid
flowchart TB
   UI["Pantalla React · Catálogo"]
   subgraph MONO["Backend modular · una aplicación Node"]
     CTRL["1. Presentación: catalogController"]
     NEG["2. Negocio: createCatalog + catalogChange"]
     DAT["3. Datos: catalogRepository"]
     CTRL --> NEG --> DAT
   end
   UI -->|POST /api/fauna con JWT| CTRL
   DAT --> PG[("PostgreSQL: zoo_catalog_change")]
```

El diagrama representa ejecución, no imports: la aplicación recibe el puerto `repository` por inyección. La vista de edición está en `src/modules/catalog/presentation/FaunaManager.tsx`.

```mermaid
sequenceDiagram
  actor Admin as Administrador
  participant UI as FaunaManager
  participant HTTP as catalogController
  participant UC as createCatalog.change
  participant D as catalogChange
  participant R as catalogRepository
  participant PG as RPC PostgreSQL
  Admin->>UI: Guardar especie
  UI->>HTTP: POST /api/fauna
  HTTP->>HTTP: Comprueba JWT, dominio y membresía
  HTTP->>UC: change(body, actor)
  UC->>D: Validar acción, versión y entidad
  D-->>UC: Cambio validado
  UC->>R: change(cambio, actor)
  R->>PG: zoo_catalog_change
  PG-->>R: Éxito o conflicto
  UC->>R: read(true), si se confirmó el cambio
  R->>PG: zoo_catalog_read
  PG-->>R: Catálogo administrativo
  R-->>UC: Catálogo
  UC-->>HTTP: Catálogo actualizado o error
  HTTP-->>UI: 200 o error, incluido 409
```

`species-media` es el bucket público de recursos educativos. Las imágenes WebP se recodifican; los audios MP3, OGG y WAV se comprueban por firma. Los límites de entrada son 300 KiB para WebP y 3 MiB para audio. No se usa este bucket para documentos ni fotos privadas de visitantes.

En el frontend, `catalog.store.ts` ofrece una instantánea compartida mediante `useSyncExternalStore`. Los datos locales de animales alimentan el catálogo semilla; no son la única fuente del catálogo actual. El fallback a la semilla se permite ante `CATALOG_NOT_READY` solo antes de haber obtenido datos de la base. Una caída posterior no debe resucitar fichas eliminadas. Tras una escritura administrativa, los borradores y archivados no se incorporan a la caché pública.

## 5. Fotografías: módulo de referencia

### 5.1 Colaboraciones

| Unidad | Responsabilidad y contrato |
|---|---|
| `src/modules/photos/presentation/PhotoWall.tsx` | Formulario y galería; consume el estado y las acciones del hook. La ruta antigua en `src/components/` conserva compatibilidad. |
| `src/modules/photos/application/useVisitorPhotos.ts` | Carga, paginación, exclusión de mutaciones solapadas y mensajes ante resultados parciales. |
| `src/modules/photos/infrastructure/image.ts` | Valida el original y lo comprime mediante APIs del navegador; no es una validación confiable del servidor. |
| `src/features/community/photos.store.ts` | `listPhotos` consulta filas visibles y firma URLs; `photoRequest` obtiene sesión y envía la mutación a `/api/photos`. |
| `server/modules/photos/presentation/controller.mjs` | Valida contrato HTTP y sesión; delega a los casos de uso. |
| `server/modules/photos/domain/photo.mjs` | `validAuthor` y `photoDecision`: reglas puras de autor, propietario, estado y decisión. |
| `server/modules/photos/application/photos.mjs` | `upload`, `moderate` y `cleanup`; coordina repositorio, membresía, procesador, reloj e identificadores. |
| `server/modules/photos/infrastructure/repository.mjs` | Reserva, confirmación y cambios condicionales de filas; acceso al bucket `visitor-photos`. |
| `server/modules/photos/infrastructure/image.mjs` | `sanitizeWebp`: decodificación real con Sharp, redimensionamiento y salida sin metadatos originales. |

`server/photo-image.mjs` es una reexportación de compatibilidad, no la implementación del procesador. `photos.store.ts` es un módulo frontend de acceso, no un store Redux ni el repositorio abstracto del backend.

### 5.2 Secuencia de subida

1. El visitante selecciona un original permitido, de hasta 10 MiB; el navegador genera un WebP de hasta 300 KiB.
2. El cliente obtiene una sesión existente o inicia una sesión anónima y envía el WebP con Bearer token.
3. El servidor verifica el token con `getUser`, limita el cuerpo y recodifica el contenido real mediante el adaptador de imágenes.
4. El caso de uso reserva una fila `uploading`; el trigger SQL aplica la cuota antes de escribir el objeto.
5. El repositorio sube el archivo privado en la ruta `owner_id/id.webp` y confirma `pending` solo si la fila sigue `uploading`.
6. El controlador devuelve `201` con el identificador. Esto significa **recibida para revisión**, no publicada.

### 5.3 Estados, decisiones y concurrencia

![Estados y transiciones de una fotografía](../../img/diseno-interno-de-modulos-3.png)

La imagen representa el ciclo funcional, no la distribución de archivos del backend.

| Estado / marca | Operación | Garantía y límite |
|---|---|---|
| `uploading` | Reserva previa a Storage. | No visible en el muro; un timeout puede dejar el objeto creado. |
| `pending` | Confirmación de subida. | Admite aprobación o rechazo; aún no se publica. |
| `published` | `approve`. | La consulta pública puede mostrarla bajo RLS. |
| `rejected` | `reject`. | Fuera del muro; no hay acción de reapertura implementada. |
| `deleting` | `approve-delete` o limpieza de incompletas. | Se elimina el objeto antes que la fila; permite recuperación tras fallos. |
| `deletion_requested` | `request-delete` del propietario. | Marca paralela; no cambia por sí sola `status`. |

Las decisiones administrativas requieren membresía y sesión no anónima. El cambio compara `id`, `status` y `deletion_requested`; si no modifica filas, se informa conflicto. La solicitud del propietario compara `id` y `status`, sin exigir que la marca anterior coincida. Aprobación y rechazo guardan revisor y fecha. La eliminación administrativa no exige necesariamente una solicitud previa del propietario, pero rechaza una subida todavía en curso.

La cuota SQL es de 12 reservas por identidad y día de Lima. No equivale a 12 fotos por persona: una nueva identidad anónima puede tener otro contador. `last_actor_id` y las fechas no constituyen una auditoría histórica completa de fotografías.

## 6. Documentos: recepción y eliminación

[Aplicación](../../../server/modules/documents/application/documents.mjs) · [Dominio](../../../server/modules/documents/domain/document.mjs)

- El alta requiere una sesión válida, incluso anónima, y un formulario multipart con `details` y PDF opcional.
- El dominio valida remitente, contacto, contenido, tipo y consentimiento. La presentación comprueba MIME, extensión y tamaño del adjunto; `recognizablePdf` comprueba cabecera y terminación. No es un antivirus.
- La tabla conserva el nombre histórico `discount_requests`. Sin adjunto se registra `received`; con adjunto se reserva `uploading`, se escribe en `request-documents` y se confirma `received`.
- El trigger limita a 10 envíos por identidad/día. La bandeja consulta recibidos y ofrece paginación; las URLs de descarga se firman bajo los permisos existentes.
- La eliminación verifica membresía, retira primero el adjunto y después la fila. A diferencia de moderación de fotos y catálogo, este caso de uso no añade un filtro de dominio de correo ni una exclusión explícita de sesiones anónimas; no debe documentarse una política uniforme inexistente.

La validación de experiencia de usuario en `src/modules/documents/domain/documents.ts`, reexportada desde `src/features/requests/documents.ts`, sigue separada de la validación confiable del backend. No existe un proceso automático equivalente a `cleanupPhotos` para conciliar documentos incompletos.

## 7. Reclamaciones: idempotencia y constancias

[Aplicación](../../../server/modules/claims/application/claims.mjs) · [Configuración](../../../server/modules/claims/infrastructure/settings.mjs) · [Correo](../../../server/modules/claims/infrastructure/mail.mjs)

![Flujo de idempotencia de reclamaciones](../../img/diseno-interno-de-modulos-4.png)

El registro no exige sesión. `shared/claims.mjs` normaliza campos permitidos y se reutiliza en navegador y servidor. El caso de uso recibe `repository`, `hash` y `receipt`; el módulo conecta SHA-256, Supabase y el envío de constancias.

1. Se valida `submission_key` como UUID v4 y el contenido de la hoja.
2. Se calcula el hash de los datos normalizados y se intenta insertar en `consumer_claims`.
3. Ante clave duplicada, se recupera la hoja: igual hash devuelve la misma constancia; distinto hash produce `409`, sin sobrescribirla.
4. Una vez persistida, se intenta enviar la copia si corresponde. Un fallo de correo deja el registro confirmado y la copia `pending`.

`GET /api/claims` expone proveedor y `ready`, no secretos. La condición actual de habilitación requiere datos legales y de privacidad válidos, configuración Supabase y configuración de correo (`RESEND_API_KEY`, `CLAIMS_EMAIL_FROM`), incluso cuando una hoja concreta no solicita correo. Esta documentación no activa la integración ni supone que esté configurada.

El envío usa una clave de idempotencia por hoja. `sent` significa aceptación del proveedor de correo, no entrega en el buzón. La numeración de PostgreSQL puede tener saltos; no se reinicia para aparentar continuidad.

## 8. Tarifas: lectura directa y escritura mediante API

[Store frontend](../../../src/features/tickets/prices.store.ts) · [Composición del módulo](../../../server/modules/tariffs/index.mjs) · [Validación](../../../server/modules/tariffs/domain/tariff.mjs)

`refreshPrices` conserva la lectura pública de `tariff_overrides` bajo RLS y los valores base de entradas y estacionamiento. Si una lectura o escritura falla, no sustituye por cero los últimos valores disponibles.

Las escrituras de `savePriceOverride`, `saveParkingOverride` y los resets pasan por `POST /api/tariffs`. El servidor verifica token y membresía; la persistencia se ejecuta con la cabecera Authorization del actor para mantener RLS, no como una escritura privilegiada sin contexto de usuario.

| Acción | Entrada | Regla |
|---|---|---|
| `save` | `{ action, id, price }` | Identificador conocido; número finito entre 0 y 999, incluido cero explícito. |
| `reset` | `{ action, ids }` | Hasta seis identificadores conocidos; se deduplican antes del borrado. |

Los identificadores son `adulto`, `puber`, `ninos`, `park-auto`, `park-mototaxi` y `park-moto`. El límite de aplicación no redefine el constraint SQL existente, que admite un rango mayor. Restablecer elimina overrides; no cambia los precios base.

## 9. Autorización y lecturas que no atraviesan la API

[Identidad compartida](../../../server/core/auth/identity.mjs) · [Cliente de servidor](../../../server/core/database/client.mjs)

| Operación | Control confiable actual |
|---|---|
| Catálogo administrativo y multimedia | Token verificado, usuario no anónimo, dominio institucional configurado y membresía en `photo_admins`. |
| Subida de fotos / registro documental | Sesión válida; puede ser anónima. Cuota SQL por identidad. |
| Moderación de fotos | Membresía y usuario no anónimo; solicitud de retirada reservada al propietario. |
| Eliminación documental / cambio de tarifas | Sesión verificada y membresía; tarifas añade ejecución bajo RLS del actor. |
| Registro de reclamaciones | Público, condicionado a configuración, validación e idempotencia. |

`AuthProvider` controla la experiencia de acceso al panel; no reemplaza estos controles. Las lecturas de fotos, solicitudes, reclamaciones y tarifas, así como las URLs firmadas correspondientes, siguen usando el SDK público bajo RLS. No se debe afirmar que todas las lecturas atraviesan el monolito.

## 10. Fallos parciales y recuperación

| Falla | Estado posible | Tratamiento implementado / límite |
|---|---|---|
| Versión antigua del catálogo | Escritura rechazada. | `409`; actualizar el catálogo antes de reintentar. |
| Timeout de Storage al subir foto | Reserva `uploading`, con o sin objeto. | No borrar a ciegas ni confirmar recepción. |
| Conflicto al moderar | Estado distinto del leído. | `409`, sin aplicar una decisión obsoleta. |
| Fallo al retirar foto | Fila `deleting`. | Reintentar objeto antes de fila. |
| Documento con PDF incompleto | `submission_status = uploading`. | Fuera de la bandeja recibida; conciliación específica pendiente. |
| Fallo de correo | Hoja persistida y copia pendiente. | Reintento de constancia; no repetir el alta. |

`server/cleanup-photos.mjs` delega en `cleanupPhotos`: procesa hasta 100 registros `deleting` o reservas `uploading` de más de 24 horas, con cambio condicional de estado. `server/retry-claim-emails.mjs` delega en `retryClaimEmails`: procesa hasta 50 constancias pendientes. Tener estos scripts no demuestra que exista programación periódica, monitoreo o un SLA de recuperación.

SQL y Storage no comparten una transacción distribuida. Además, la lectura de catálogo posterior a una escritura puede fallar después de que la modificación ya se haya confirmado; la respuesta de error no debe interpretarse como garantía de rollback del cambio.

## 11. Verificación y trazabilidad

| Aspecto | Evidencia ejecutable | Qué no demuestra por sí sola |
|---|---|---|
| Capas, imports y entrada única | [`tests/architecture.test.mjs`](../../../tests/architecture.test.mjs) | Configuración efectiva del despliegue remoto. |
| Organización frontend y compatibilidad de rutas | [`tests/frontend-module-boundaries.test.mjs`](../../../tests/frontend-module-boundaries.test.mjs) | Migración completa de los stores o revisión visual. |
| Contratos y desarrollo local | `tests/api-contract.test.mjs`, `tests/local-api.test.mjs`. | Navegación interactiva completa o OAuth real. |
| Catálogo y medios | `server/fauna-api.test.mjs`, `tests/fauna-catalog.test.mjs`, `tests/catalog-store.test.mjs`. | RPC y permisos aplicados en una instancia remota. |
| Fotos y recuperación | `tests/photos.test.mjs`, `server/photo-image.test.mjs`, `tests/module-use-cases.test.mjs`. | Cuotas y concurrencia reales de PostgreSQL bajo carga. |
| Documentos y tarifas | `tests/documents-api.test.mjs`, `tests/tariffs-api.test.mjs`, `tests/data-stores.test.mjs`. | Correcta configuración de buckets, datos y RLS de producción. |
| Reclamaciones | `server/claims.test.mjs`, `server/claims-api.test.mjs`, `tests/module-use-cases.test.mjs`. | Entrega real de correo. |
| Seguridad SQL | `supabase/tests/security.sql`, `supabase/tests/fauna_security.sql`. | Su presencia no equivale a su ejecución. Requieren entorno controlado. |

Comandos de comprobación: `npm test`, `npm run test:architecture`, `npm run test:api`, `npm run test:photos`, `npm run test:animals`, `npm run build` y `npm run lint`. La comparación diferencial está en `scripts/check-api-compatibility.mjs` y necesita el hash de un commit anterior con los endpoints originales. La línea base de la refactorización se conserva en `tests/architecture-baseline.json`; no sustituye un resultado de pruebas actualizado.
