# Diseño interno · Módulos y contratos actuales

[Índice](../../README.md) · [Patrones](patrones-de-diseño.md) · [Principios](principios-de-diseño.md) · [C4](../../04-modelo-c4/Nivel4-DiagramadeCodigo.md)

## Estructura y propiedad

```text
src/app/                         rutas, layout y protección
src/pages/                       portada, panel transversal y 404
src/modules/
  catalog/ documents/ claims/ tariffs/ auth/ team/ staff/
src/features/                    stores/datos activos y entradas históricas aún usadas
src/shared/                      cliente público, formatos e imágenes
api/index.mjs                    única entrada HTTP propia
server/app/                      bootstrap y router
server/core/                     auth, database, errors, http y media
server/modules/
  catalog/ documents/ claims/ tariffs/ staff/
    domain/ application/ infrastructure/ presentation/
    index.mjs                    composición del módulo
shared/                          reglas puras compartidas
supabase/migrations/              esquema, permisos, funciones y datos iniciales
tests/                           reglas, casos de uso, contratos y límites
```

No se obliga a cada módulo frontend a tener cuatro carpetas vacías. `staff`
contiene vista, hook y cliente HTTP; `team` añade tipos y casos de uso. Las
fachadas raíz frontend y los componentes históricos sin consumidores se
eliminaron. Algunas entradas `application/index.ts` siguen enlazando stores
activos: es una transición declarada, no un núcleo frontend completamente puro.

## Backend por capacidad

| Módulo | Caso de uso | Puerto / dependencia | Adaptador |
|---|---|---|---|
| Catálogo | `createCatalog`: leer, cambiar y subir. | `repository.read/change/upload`, `images.sanitize`, `newId`. | RPC de catálogo, Storage `species-media`, Sharp inyectado desde core. |
| Documentos | `createDocuments`: validar, recibir y eliminar. | Repositorio, membresía, ID y reloj. | `discount_requests`, reserva/confirmación y PDF privado. |
| Reclamaciones | `createClaims`: registrar y reintentar constancias. | Repositorio, hash y `receipt.send`. | Hoja SQL, correo y configuración; inserción idempotente. |
| Tarifas | `createTariffs`: modificar/restablecer. | Repositorio y membresía. | Escritura con JWT del actor y RLS en `tariff_overrides`. |
| Personal | `createStaff`: activar/listar/invitar/revocar. | Repositorio y reloj. | Membresías/invitaciones y `manage_staff`; traducción de errores SQL. |

Los puertos son capacidades estructurales de objetos JavaScript. Se prueban
con sustitutos; no existen repositorios genéricos ni una clase interfaz por función.
El [inventario HTTP](../../02-arquitectura-software/componentes-arquitectonicos.md#contratos-http)
evita duplicar otra tabla de rutas que pueda divergir.

## Catálogo: versión, relaciones y medios

1. Presentación verifica identidad cuando la operación lo exige.
2. `catalogChange` valida acción, registro y versión.
3. `zoo_catalog_change` persiste entidad, asociaciones y auditoría en una transacción.
4. Una versión antigua produce conflicto; no sobrescribe silenciosamente otro editor.
5. Las subidas multimedia son una operación previa independiente, no parte de esa transacción.

El frontend mantiene una instantánea de catálogo, comparte lecturas `inFlight`
y usa revisiones para ignorar respuestas antiguas. Los borradores no se incorporan
a la caché pública. El fallback semilla no debe resucitar fichas borradas tras
haber obtenido un catálogo real.

## Nosotros: perfil y foto

El caso de uso `src/modules/team/application/team.ts` recibe el repositorio.
`useTeam.ts` conecta ese objeto con React y el store. No hay `/api/team`.

```mermaid
sequenceDiagram
    actor A as Administrador
    participant UI as TeamManager
    participant UC as createTeam.save
    participant ST as team.store y Storage
    participant DB as nosotros bajo RLS
    A->>UI: Editar perfil y elegir foto
    UI->>UC: id estable, original, borrador y archivo
    UC->>ST: Subir y optimizar foto nueva
    ST-->>UC: Ruta nueva
    UC-->>UI: Conservar ruta para reintento
    UC->>DB: Guardar perfil con ruta
    alt Guardado confirmado
        UC->>ST: Retirar foto anterior si cambió
        UC-->>UI: Éxito y resultado de limpieza
    else Guardado fallido
        UC-->>UI: Error y conservar borrador y subida
    end
```

La limpieza usa Storage API; RLS impide eliminar una foto todavía referenciada.
No se promete rollback conjunto de PostgreSQL y Storage ni ejecución automática
de una conciliación de huérfanos.

## Personal: perfil público distinto de permiso

- `nosotros` contiene perfiles públicos; `photo_admins` contiene membresías.
- General puede gestionar administradores y colaboradores; administrador solo colaboradores.
- La activación exige identidad Google confirmada y una invitación vigente.
- SQL consume la invitación al activar y vuelve a comprobar jerarquía, transacción
  y auditoría al gestionar accesos. No basta con el rol mostrado en React.
- Colaborador no tiene CRUD ni tareas de colaboración especializadas implementadas.

`StaffManagement` gestiona interacción visual; `useStaff` estado y recarga;
`staff.client.ts` sesión y transporte. En servidor, controlador, caso de uso,
regla y repositorio permanecen separados.

## Documentos y reclamaciones

Documentos reserva una fila antes de subir el PDF y confirma `received` después.
Si falla Storage queda una operación incompleta que necesita conciliación.
El borrado autorizado elimina primero el objeto y luego la fila.

Reclamaciones normaliza datos y compara clave/hash. Un reintento igual reutiliza
la hoja; distinto contenido con la misma clave produce conflicto. Correo fallido
no elimina la hoja y el estado `sent` no significa entrega confirmada.
La bandeja consulta, no envía respuestas administrativas.

## Errores, seguridad y pruebas

La aplicación usa errores semánticos de `server/core/errors/failure.mjs` y
presentación los traduce mediante `failureStatus`. Algunos casos de uso conservan
códigos de persistencia; personal los traduce en el repositorio.

La API general usa `no-store`, salvo lecturas públicas exitosas de fauna sin
credenciales ni actualización forzada (CDN: 60 s). Los medios de catálogo se cargan con política de
caché; el PDF privado no debe almacenarse como recurso público. No existe Redis.

Cada cambio debe contrastarse con [RF/CA y su matriz SDD](../../01-analisis-de-sistema/03-requisitos-funcionales.md),
las pruebas de arquitectura y los casos de uso afectados.
`npm run check` no ejecuta SQL real, OAuth completo ni correo productivo.
