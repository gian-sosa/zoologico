# Patrones y mecanismos de diseño observables

[Índice](../../README.md) · [Módulos](diseño-interno-de-modulos.md) · [Principios](principios-de-diseño.md)

Los nombres siguientes corresponden a colaboraciones presentes en el repositorio. Son patrones **funcionales** donde no existen clases GoF; no debe confundirse una carpeta llamada `repository` con un microservicio.

| Patrón / técnica | Ejemplo real | Problema resuelto |
|---|---|---|
| **Repository** | `server/modules/catalog/infrastructure/repository.mjs`, `tariffs/infrastructure/repository.mjs`. | Encapsular operaciones Supabase/RPC fuera del caso de uso. |
| **Ports & Adapters** | `createCatalog({ repository, images, newId })`, `createPhotos({ repository, ... })`. | Conectar lógica de aplicación a implementaciones externas mediante contratos de funciones. |
| **Dependency Injection / Composition Root** | `server/app/bootstrap.mjs` y `server/modules/*/index.mjs`. | Componer casos de uso, controladores, repositorios y utilidades una vez en la aplicación. |
| **Controller / HTTP Adapter** | `server/modules/*/presentation/`. | Traducir request/response, autorización, estados y errores. |
| **Value/validation functions** | `catalogChange`, `photoDecision`, `tariffChange`, `documentValues`. | Concentrar reglas comprobables fuera de adaptadores. |
| **Observer / Context Provider** | `src/features/auth/auth.context.tsx`. | Compartir estado de autenticación en UI y reaccionar a cambios de sesión. |
| **Singleton funcional perezoso** | `src/shared/supabase.ts` usa instancia cacheada por módulo. | Reutilizar cliente público en el navegador. |
| **Idempotency Key** | `claims/application/claims.mjs` + `submission_key` y hash. | Recuperar una hoja en reintentos sin duplicar. |
| **Optimistic Concurrency Control** | `zoo_catalog_change` y `photoDecision` / updates condicionales. | Detectar versiones/estados cambiados antes de escribir. |
| **State-oriented workflow** | `uploading → pending → published/rejected` en fotos. | Limitar acciones válidas según etapa sin implementar clase GoF State. |

## Patrón Repository + inyección

```mermaid
flowchart LR
    UC["Caso de uso<br/>createCatalog"] -->|"Usa contrato read/change/upload"| PORT["Puerto funcional<br/>repository"]
    IMPL["catalogRepository(db)"] -. "Implementa" .-> PORT
    IMPL -->|"RPC / Storage"| SUP["Supabase"]
    ROOT["catalogModule / bootstrap"] --> UC
    ROOT --> IMPL
```

La dirección de importaciones no obliga al caso de uso a importar `@supabase/supabase-js`. Las dependencias concretas se inyectan desde la composición.

## Idempotencia y concurrencia

```mermaid
flowchart TB
    K["Reclamo con clave UUID"] --> H["Normalizar y calcular hash"]
    H --> I{"¿Insertar registro?"}
    I -->|"Nuevo"| OK["Guardar hoja"]
    I -->|"Clave repetida"| SAME{"¿Hash coincide?"}
    SAME -->|"Sí"| REC["Recuperar misma hoja"]
    SAME -->|"No"| CON["409 conflicto"]
    OK --> MAIL["Intento de correo<br/>condicionado a configuración"]
    REC --> MAIL
```

La idempotencia del registro no garantiza entrega única de correo fuera de la semántica específica del proveedor.

## Patrones NO identificados como parte obligatoria de la implementación

No existe arquitectura de microservicios, Redis como decorador de caché, bus de eventos, broker de mensajes, CQRS formal, Saga completa ni un patrón Strategy con múltiples proveedores intercambiables. Tampoco hay que presentar los hooks React como `ViewModel` formal sin evidencias suficientes de ese contrato.

La mejor justificación de cada patrón es la función concreta y el problema que resuelve, no su nombre.
