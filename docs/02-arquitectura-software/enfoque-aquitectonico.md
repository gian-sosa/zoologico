# Enfoque · Clean Architecture pragmática

[Índice](../README.md) · [Estilo](estilo-arquitectonico.md) · [Diseño](../03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md)

## Regla central

El dominio no conoce HTTP, React ni Supabase. La aplicación coordina reglas y
capacidades recibidas; infraestructura implementa persistencia/servicios y
presentación traduce la interacción. Las factorías del módulo conectan estas
piezas. No se necesitan jerarquías de clases ni interfaces vacías.

| Capa interna backend | Responsabilidad | Ejemplo |
|---|---|---|
| Dominio | Decisiones y validación pura. | `staff/domain/hierarchy.mjs`, `catalog/domain/change.mjs`. |
| Aplicación | Casos de uso mediante capacidades inyectadas. | `createStaff({ repository, now })`, `createCatalog({ repository, images, newId })`. |
| Infraestructura | SDK, RPC, archivos, errores del proveedor. | `staff/infrastructure/repository.mjs`, repositorio de catálogo. |
| Presentación | Métodos HTTP, cuerpos, identidad y estados de respuesta. | `staff/presentation/controller.mjs`, controlador de catálogo. |
| Composición | Construir y conectar; no consultas ni controladores inline. | `server/modules/*/index.mjs`, `server/app/bootstrap.mjs`. |

## Dependencias estáticas

```mermaid
flowchart TB
    HTTP["Presentación"] --> APP["Aplicación: casos de uso"]
    APP --> DOM["Dominio: reglas puras"]
    INF["Infraestructura"] -. Satisface capacidades .-> APP
    INF --> DOM
    ROOT["Composición: index y bootstrap"] -. Construye .-> HTTP
    ROOT -. Inyecta .-> APP
    ROOT -. Construye .-> INF
    INF --> EXT["Supabase, Storage y correo"]
```

La flecha discontinua expresa el cumplimiento del contrato, no un import
obligatorio. En JavaScript los puertos son objetos/funciones recibidos y sus
firmas se documentan junto al caso de uso; no hay un archivo `interface` por operación.

## Ejemplo actual: invitar personal

```mermaid
sequenceDiagram
    actor A as Administrador
    participant UI as StaffManagement y useStaff
    participant HTTP as staffController
    participant UC as createStaff.invite
    participant REPO as staffRepository
    participant SQL as manage_staff en PostgreSQL
    A->>UI: Correo institucional y rol inferior
    UI->>HTTP: POST /api/staff con JWT
    HTTP->>HTTP: Verificar identidad y JSON
    HTTP->>UC: invite(user, input)
    UC->>REPO: member(user.id)
    UC->>UC: Validar jerarquía y correo
    UC->>REPO: change(actor, invite, email, role)
    REPO->>SQL: RPC con actor y operación
    SQL->>SQL: Revalidar permiso y escribir invitación/auditoría
    SQL-->>REPO: Resultado transaccional
    REPO-->>UC: Resultado o error semántico
    UC-->>HTTP: ok o error
    HTTP-->>UI: JSON y estado HTTP
```

La transacción y la comprobación SQL no se sustituyen por ocultar botones.
Las pruebas `tests/staff-use-cases.test.mjs` sustituyen el repositorio para
verificar decisiones; no certifican la RPC real.

## Aplicación frontend y límites

- `team/application/team.ts` recibe un repositorio y coordina guardar/reintentar,
  reemplazar foto, cancelar y eliminar. `useTeam.ts` conecta el caso de uso,
  React y el store concreto.
- `staff/application/useStaff.ts` coordina estado y operaciones de interfaz;
  `staff/infrastructure/staff.client.ts` concentra sesión y HTTP.
- Estos hooks son adaptadores pragmáticos con dependencia de React/infraestructura,
  no se presentan como núcleo Clean puro.
- Parte de catálogo, Auth, tarifas y documentos sigue usando stores activos de
  `src/features/` y entradas de transición de capa. Las fachadas raíz y vistas
  duplicadas sin consumidores se retiraron.
- Algunos casos de uso backend aún reconocen códigos PostgreSQL. La separación
  es verificable, no una independencia perfecta de cualquier proveedor.

`tests/architecture.test.mjs` controla dependencias backend; la prueba de límites
frontend protege aspectos concretos, no certifica una migración completa.
