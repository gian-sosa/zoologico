# Patrones y mecanismos de diseño

[Índice](../../README.md) · [Módulos](diseño-interno-de-modulos.md) · [Principios](principios-de-diseño.md)

Se documentan colaboraciones reales, no nombres de patrones deseables.
Factorías, repositorios y puertos no requieren herencia ni un archivo de interfaz
por operación.

## Backend modular

| Mecanismo | Evidencia | Beneficio / límite |
|---|---|---|
| Monolito modular | `server/modules/` y `api/index.mjs`. | Una unidad de backend con cinco capacidades; no microservicios. |
| Raíz de composición | `createBackend`, `server/modules/*/index.mjs`. | Construye adaptadores y casos de uso; no un contenedor DI ni una fachada vacía. |
| Factoría funcional | `createCatalog`, `createClaims`, `createStaff`. | Dependencias explícitas; no jerarquía GoF Factory Method. |
| Puertos/adaptadores e inyección | `createStaff({ repository, now })`, `createCatalog({ repository, images, newId })`. | Sustitutos para pruebas; no selección multiproveedor implementada. |
| Repository por capacidad | `infrastructure/repository.mjs`. | Encapsula SQL/RPC/Storage; no repositorio universal para cualquier tabla. |
| Controlador / adaptador HTTP | `presentation/`, `server/vite-api.mjs`. | Traducir transporte y ejecutar el mismo backend en desarrollo. |
| Frontera de módulo | `index.mjs` con composición real. | Imports de backend comprobados por tests; no aislamiento físico. |

Sharp se comparte desde `server/core/media/image.mjs`. Ya no se importa un
`photoImages` desde un módulo de fotografías.

## Cliente y UI

| Mecanismo | Evidencia | Alcance |
|---|---|---|
| Inicialización diferida | `getSupabase()` en `src/shared/supabase.ts`. | Cliente público compartido por módulo del navegador; no conexión privilegiada global. |
| Context / Provider | `AuthProvider`, `useAuth`. | Compartir sesión/rol visual; la API vuelve a autorizar. |
| Suscripción / observación | `onAuthStateChange`, `useSyncExternalStore`. | Cambios de identidad/instantánea, no bus de eventos de negocio. |
| Lectura deduplicada / revisión | `inFlight`, `revision` de catálogo y tarifas. | Ignorar respuestas antiguas tras escritura; no lock SQL ni caché distribuida. |
| Caso de uso inyectado | `createTeam` en `team/application/team.ts`. | Coordinar foto/perfil sin situar el flujo completo en el componente. |
| Hook de aplicación de UI | `useStaff`, `useTeam`. | Estado y composición pragmática; dependen de React/infraestructura. |
| Código de transición | Entradas de capa y stores activos en `src/features/`. | Deuda conocida; no se crean fachadas raíz nuevas ni vistas que solo reexportan. |

## Consistencia y efectos externos

| Mecanismo | Garantía concreta | No garantiza |
|---|---|---|
| RPC de catálogo y versión esperada | Entidad, relaciones y auditoría coherentes, o conflicto. | Transacción con la subida previa de medios. |
| RPC `manage_staff` | Revalidación jerárquica, cambio y auditoría en una transacción. | Revocación instantánea de cada URL privada emitida antes del cambio. |
| UUID estable y subida conservada de equipo | Reintento sin repetir la foto; guardar antes de limpiar la anterior. | Una transacción distribuida ni limpieza automática de todos los huérfanos. |
| Reserva documental | Aplicar cuota antes de Storage y confirmar recepción después. | Antivirus o recuperación operativa automática. |
| Clave/hash de reclamación | Reutilizar hoja para reintento igual; conflicto para contenido diferente. | Idempotencia universal de toda ruta. |
| Clave de envío al proveedor | Reintento identificado por hoja y estado de constancia. | Entrega de correo garantizada o exactamente un efecto externo para siempre. |

## Diagrama de inversión de dependencias

```mermaid
flowchart LR
    CTRL["Controlador"] --> UC["createStaff.invite"]
    UC --> RULE["canAssign y validEmail"]
    UC --> PORT["repository.member y change"]
    REPO["staffRepository"] -. Implementa .-> PORT
    ROOT["staffModule"] -. Inyecta .-> UC
    ROOT -. Construye .-> REPO
    REPO --> PG[("PostgreSQL: manage_staff")]
```

Las capacidades son objetos funcionales. El caso de uso invoca el repositorio
recibido; no importa su implementación ni decide mediante `res.status`.

## Patrones que no deben atribuirse al proyecto

No hay Event Sourcing, broker, CQRS formal, Saga coordinada, Redis, repositorio
genérico, microservicios ni una jerarquía GoF State. Los estados documentales y
de correo son datos/control de flujo, no clases State.

Las pruebas de arquitectura, API, personal y equipo verifican colaboraciones
concretas. Los [límites de la evidencia](../../mejoras-calidad.md) no se sustituyen
por asignar un nombre de patrón.
