# Patrones y mecanismos de diseño · Plataforma Zoológico La Totorilla

[Índice](../../README.md) · [Diseño interno](diseño-interno-de-modulos.md) · [Principios SOLID](principios-de-diseño.md)

## 1. Criterio de identificación

Se documentan colaboraciones observables en el código actual, no un catálogo de patrones deseables. El backend usa funciones y objetos compuestos; Repository, inyección de dependencias y puertos/adaptadores no requieren jerarquías de clases para ser útiles. Los servicios frontend y los repositorios del backend cumplen papeles distintos.

## 2. Patrones del backend modular

| Patrón / mecanismo | Evidencia | Problema que resuelve | Límite |
|---|---|---|---|
| Monolito modular por capas | `server/modules/{catalog,photos,documents,claims,tariffs}/`. | Separar negocios y responsabilidades dentro de una aplicación cohesiva. | No son servicios desplegados de manera independiente ni bases de datos aisladas. |
| Raíz de composición | `createBackend` en `server/app/bootstrap.mjs`. | Conectar módulos, proveedores y rutas en un punto explícito. | No es un contenedor de DI ni descubrimiento automático de plugins. |
| Factorías funcionales | `catalogModule`, `photosModule`, `createPhotos`, `createClaims`. | Construir capacidades con dependencias explícitas y controlar su ciclo de vida. | No se implementa una jerarquía GoF Factory Method. |
| Inyección de dependencias | `createPhotos({ repository, membership, images, newId, now })`. | Probar reglas y coordinación sin SDK, reloj ni Storage reales. | Los contratos son estructurales y documentados; no hay interfaces TypeScript compiladas para estos módulos MJS. |
| Puertos y adaptadores | `createClaims` recibe `repository`, `hash` y `receipt`; `claims/index.mjs` los conecta. | Separar decisiones de aplicación de persistencia, criptografía e integración. | El ensamblado y los adaptadores sí conocen las tecnologías concretas. |
| Repository funcional | Archivos `infrastructure/repository.mjs` de los cinco módulos. | Encapsular RPC, consultas y Storage detrás de operaciones orientadas al caso de uso. | No hay repositorio genérico para cualquier tabla; algunos contratos conservan nombres de campos y códigos de error PostgreSQL. |
| Controladores HTTP | `presentation/` y `core/http/`. | Traducir peticiones, resultados y errores sin colocar consultas en el controlador. | No implementan un framework de routing ni middleware generalista. |
| Interfaz pública de módulo | `index.mjs` de cada módulo. | Evitar que otro módulo o la composición dependan de archivos internos. | Es un límite de importación comprobado por pruebas, no aislamiento del proceso. |
| Adaptación de protocolo | `server/vite-api.mjs`. | Ejecutar el mismo backend desde el middleware de Vite. | Solo adapta el entorno local; no es otro backend de negocio. |

### Ejemplo: puerto de catálogo y adaptador Supabase

En [`createCatalog`](../../../server/modules/catalog/application/catalog.mjs), el caso de uso llama a `repository.change` y `repository.read`. No importa el SDK. [`catalogRepository`](../../../server/modules/catalog/infrastructure/repository.mjs) implementa esas operaciones con `zoo_catalog_change` y `zoo_catalog_read`. [`catalogModule`](../../../server/modules/catalog/index.mjs) ensambla ambos.

La aplicación depende de las capacidades recibidas, no del constructor del adaptador. El repositorio no recibe `req` ni decide entre `200` y `409`. Esa traducción pertenece a presentación.

### Ejemplo: colaboración entre módulos

El catálogo necesita sanear imágenes. `bootstrap.mjs` obtiene `photoImages` de la interfaz pública de fotografías y lo inyecta en `catalogModule`. Así se reutiliza Sharp sin importar `photos/infrastructure/image.mjs` desde catálogo.

## 3. Patrones y mecanismos del frontend

| Mecanismo | Evidencia | Alcance real |
|---|---|---|
| Instancia compartida con inicialización diferida | `getSupabase()` en `src/shared/supabase.ts`. | Cliente público por contexto del módulo; no una conexión global para todos los usuarios. No es una clase Singleton GoF. |
| Context + Provider | `AuthProvider`, `useAuth`. | Compartir sesión y estado de autorización de UI; no otorgar permisos del servidor. |
| Observación / suscripción | `onAuthStateChange` y `useSyncExternalStore` en `catalog.store.ts`. | Reaccionar a cambios de sesión o instantánea de catálogo; no un bus de eventos de negocio. |
| Servicio de acceso funcional | `photos.store.ts`, `requests.store.ts`, `claims.service.ts`, `prices.store.ts`. | Agrupar SDK y HTTP para los consumidores de React; no son los puertos de persistencia del backend. |
| Petición compartida y control de revisiones | `inFlight` y `revision` del catálogo; versiones de lectura en hooks. | Evitar lecturas duplicadas o que una respuesta antigua sobrescriba un estado nuevo. No son locks de base de datos. |
| Fallback controlado | `catalog.store.ts` y `prices.store.ts`. | Conservar datos útiles sin afirmar disponibilidad verificada. El catálogo no vuelve a la semilla después de haber visto la base. |
| Fachada modular y compatibilidad | `src/modules/*/index.ts` y reexportaciones antiguas de `src/features/`, `src/pages/` y `src/components/`. | Exponer capacidades y conservar imports durante la migración; no implica que todos los stores estén migrados. |

![Inicialización diferida del cliente compartido](../../img/patrones-de-diseno-1.png)

Esta ilustración corresponde al cliente **público del navegador**. `serverClient()` tiene otro ciclo de vida: construye clientes para la petición, desactiva persistencia de sesión y refresco automático, y puede recibir Authorization del actor para tarifas. No se deben confundir ambas instancias ni intercambiar sus credenciales.

![Suscripción y actualización del estado de autenticación](../../img/patrones-de-diseno-2.png)

Auth difiere consultas fuera del callback del SDK y usa revisiones para descartar respuestas obsoletas. El muro se actualiza mediante consultas, intervalo y visibilidad; no depende de un canal Realtime implementado.

## 4. Consistencia, concurrencia e idempotencia

| Mecanismo | Datos y operación | Garantía | Lo que no garantiza |
|---|---|---|---|
| Transacción de catálogo | `zoo_catalog_change`, versión esperada, actor y auditoría. | Cambio coherente de registro y asociaciones, o rechazo de la transacción. | Atomicidad con una subida multimedia previa o con la lectura HTTP posterior. |
| Control optimista de catálogo | Comparación SQL de versión; error `40001`. | Detecta un editor trabajando sobre una versión antigua; respuesta `409`. | Bloqueo de la interfaz de todos los administradores. |
| Control optimista de fotos | `UPDATE` condicionado por `id`, `status` y, en moderación, `deletion_requested`. | Rechaza decisiones obsoletas si no hay filas modificadas. | Atomicidad conjunta entre PostgreSQL y Storage. |
| Reserva antes del efecto externo | Fotos/documentos: insertar, subir objeto, confirmar estado. | Aplicar cuota y dejar evidencia recuperable antes de Storage. | Transacción distribuida, rollback automático del objeto o saga formal. |
| Idempotency Key de reclamaciones | `submission_key` única y `payload_hash` del contenido normalizado. | Reutilizar la hoja ante reintento igual; conflicto si cambia el contenido. | Idempotencia automática de fotos, documentos o cualquier petición HTTP. |
| Idempotencia de solicitud de correo | `Idempotency-Key: claim-receipt-<id>` y estado de constancia. | Permitir reintentos identificados por hoja ante el proveedor. | Entrega garantizada, retención ilimitada de la clave por el proveedor o exactamente un efecto externo en toda circunstancia. |
| Recuperación por lotes | `cleanupPhotos`, `retryClaimEmails`. | Reintentar operaciones incompletas sin rehacer el alta de negocio. | Que los scripts estén programados o que exista un SLA operativo. |

`deletion_requested` es una marca, no un estado adicional. Los estados se expresan con datos y reglas puras, como `photoDecision`; no existe una implementación GoF State mediante clases.

## 5. Errores semánticos y frontera de transporte

[`failure`](../../../server/core/errors/failure.mjs) crea errores con una categoría como `invalid`, `unauthenticated`, `forbidden`, `missing`, `conflict`, `too_large`, `unsupported` o `quota`. [`failureStatus`](../../../server/core/http/failure-status.mjs) asigna el estado HTTP en la frontera de presentación.

Esta separación evita que los casos de uso decidan mediante `res.status(...)`. No implica una independencia total del proveedor: algunos casos de uso todavía reconocen `P0001` para cuotas o `23505` para duplicados. Es una limitación concreta de los contratos actuales, no una razón para atribuir una abstracción de persistencia perfecta.

## 6. Patrones que no deben atribuirse al proyecto

| Nombre | Situación actual |
|---|---|
| Microservicios | Una entrada HTTP, una composición backend y un proyecto Supabase compartido. |
| Strategy multiproveedor | Hay puertos inyectados, pero no una selección de múltiples proveedores alternativos implementados. |
| Event bus / CQRS / Event Sourcing | No existe infraestructura formal de esos patrones. Separar lectura y escritura en algunas rutas no equivale a CQRS. |
| Saga / transacción distribuida | Existen reservas y recuperación explícita; no un coordinador distribuido con compensaciones garantizadas. |
| Decorator con Redis | No hay Redis ni caché de servidor decorando repositorios. |
| Singleton de cliente privilegiado | El objeto `backend` se comparte por instancia del runtime; eso no convierte los clientes de servidor en una sesión global. |

## 7. Cómo verificar estas afirmaciones

- `npm run test:architecture`: comprueba capas, interfaces públicas, ausencia de ciclos de ejecución, separación del navegador y entrada desplegable única. Las importaciones exclusivamente de tipos no se cuentan como ciclos de ejecución.
- `tests/frontend-module-boundaries.test.mjs`: comprueba carpetas de capas frontend, restricciones básicas de imports y carga de vistas modulares sin cambiar URL públicas.
- `tests/module-use-cases.test.mjs`: ejercita sustitutos de repositorios y servicios, conflictos, recuperación e idempotencia simulada.
- `npm run test:api`: comprueba contratos, adaptador local y operaciones de API con servicios simulados.
- `scripts/check-api-compatibility.mjs`: compara contratos con un commit anterior que contenga los endpoints originales; necesita ese objeto Git disponible.

Estas comprobaciones no sustituyen pruebas SQL de RLS, ejecución real de OAuth, entrega de correo ni validación de una preview en Vercel.
## 8. Vista full-stack y diagramas de colaboración

| Patrón / técnica | Ejemplo verificable | Beneficio en el proyecto |
|---|---|---|
| **Monolito modular / Modularization** | `api/index.mjs` + `server/modules/` y `src/modules/`. | Agrupa funciones del zoológico por área de negocio; un backend desplegable. |
| **Layered Architecture (3 capas lógicas)** | Presentación, aplicación/dominio e infraestructura. | Distingue interfaz, reglas y persistencia sin confundir procesos. |
| **Ports & Adapters** | `createCatalog({ repository, images, newId })`. | Los casos de uso consumen contratos sin instanciar Supabase. |
| **Repository** | `server/modules/catalog/infrastructure/repository.mjs`. | Encapsula `zoo_catalog_read/change` y Storage. |
| **Dependency Injection** | `catalogModule(...)`, `server/app/bootstrap.mjs`. | Conecta controladores, casos de uso y dependencias concretas. |
| **Controller/HTTP Adapter** | `server/modules/*/presentation/`. | Valida peticiones, verifica sesión y traduce resultados a HTTP. |
| **Module Facade / Compatibility Facade** | `src/modules/*/index.ts` y reexportaciones en `src/features/`. | Mantiene importaciones antiguas durante la refactorización. |
| **React Context / Observer** | `src/features/auth/auth.context.tsx`. | Propaga estado de sesión a la UI. |
| **State-oriented workflow** | Estados de foto `uploading/pending/published/rejected/deleting`. | Define transiciones y recuperación; no es necesariamente la clase GoF State. |
| **Idempotency Key** | `claims/application/claims.mjs` y `submission_key`. | Previene duplicación al reintentar una reclamación. |
| **Optimistic Concurrency Control** | RPC `zoo_catalog_change` con versión esperada. | Evita sobrescrituras silenciosas de fichas/recintos. |

## Ejemplo: inversión de dependencias

```mermaid
flowchart TB
    HTTP["catalogController · Presentación"] --> UC["createCatalog.change · Caso de uso"]
    UC --> DOM["catalogChange · Dominio"]
    UC --> PORT["Puerto: repository.change/read"]
    INF["catalogRepository(db) · Infraestructura"] -. Implementa .-> PORT
    INF --> DB[("PostgreSQL · RPC")]
    ROOT["catalogModule(...) · Composición"] -. Inyecta contratos .->  UC
    ROOT -. Construye adaptador .->  INF
```

El puerto es un **contrato estructural de objeto JavaScript**, no una clase inventada. En ejecución el caso de uso invoca la función del repositorio que recibió; en dependencias estáticas **no importa** el adaptador concreto.

## Ejemplo: idempotencia de reclamación

```mermaid
flowchart LR
    FORM["Reclamación con UUID"] --> HASH["Normalizar y obtener hash"]
    HASH --> SAVE{"¿Clave ya registrada?"}
    SAVE -->|No| NEW["Insertar hoja"]
    SAVE -->|Sí, igual contenido| SAME["Recuperar misma hoja"]
    SAVE -->|Sí, distinto contenido| CON["409 Conflicto"]
    NEW -. Si está configurado .-> MAIL["Intentar correo Resend"]
    SAME -. Reintento controlado .-> MAIL
```

La idempotencia de **persistencia** no implica garantía de entrega única del mensaje por el proveedor de correo.

### Tecnologías que no deben atribuirse al proyecto

No se usa Express como dependencia del backend actual: el router es una función ESM sobre la interfaz HTTP de la plataforma. No existen microservicios, broker de eventos, cola Redis ni pasarela de pagos implementada. El uso de React Router o hooks no demuestra por sí solo MVC/MVVM completo. Clean Architecture es un **enfoque de diseño**, no un servicio externo.
