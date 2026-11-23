# 07 · Decisiones arquitectónicas y evolución

[Índice](../README.md) · [Drivers](06-driver-arquitectonicos.md) · [Especificación](03-requisitos-funcionales.md)

Estos ADR registran decisiones observables y sus consecuencias. No constituyen
actas institucionales ni prueban que se redactaran antes de implementar.

| ID | Decisión vigente | Evidencia | Motivo / compromiso |
|---|---|---|---|
| ADR-001 | Backend monolítico modular por capas. | `api/index.mjs`, `server/app/bootstrap.mjs`, cinco módulos. | Despliegue coordinado; no escalado independiente por módulo. |
| ADR-002 | Clean Architecture pragmática. | Aplicación/dominio, repositorios inyectados y controladores. | Testabilidad sin clases o interfaces vacías; acoplamientos residuales declarados. |
| ADR-003 | SPA + Node/Vercel + Supabase externo. | Router React, `vercel.json`, cliente de servidor. | Runtimes separados y servicios gestionados; dependencia de configuración del proveedor. |
| ADR-004 | Autorización por identidad, membresía, jerarquía y RLS. | Auth, `photo_admins`, `manage_staff`, reglas de personal. | Un correo institucional no otorga privilegios; no confiar en botones ocultos. |
| ADR-005 | Una entrada backend y contratos HTTP comprobables. | Router y test de contratos. | Mantener rutas activas; rutas retiradas no deben resucitar. |
| ADR-006 | PostgreSQL compartido y adaptadores por capacidad. | RPC y repositorios, buckets diferenciados. | Integridad centralizada sin bases ficticias por módulo. |
| ADR-007 | Consistencia explícita ante efectos externos. | Documentos por etapas, idempotencia de reclamación, guardado/limpieza de equipo. | SQL y Storage/correo no comparten transacción distribuida. |
| ADR-008 | Pruebas de reglas, contratos, arquitectura y navegador en CI. | `tests/`, `.github/workflows/modular-architecture.yml`. | Integraciones simuladas no reemplazan SQL/OAuth/correo reales. |
| ADR-009 | Frontend por funcionalidad, sin fachadas raíz innecesarias. | `src/modules/`, `src/pages/` y tests de límites. | Se retiraron reexportaciones sin consumidores; algunos stores/entradas de capa siguen en transición. |
| ADR-010 | Sustituir Blog/Comunidad por Nosotros. | Migración `20261122034857_replace_blog_with_nosotros.sql`, módulo `team`. | Retirar fotos de visitantes y publicar perfiles administrados; `photo_admins` conserva su nombre por compatibilidad. |
| ADR-011 | Separar perfiles públicos y accesos de personal. | Tabla `nosotros` frente a `photo_admins`, invitaciones y auditoría. | Publicar una biografía nunca debe conceder una cuenta privilegiada. |
| ADR-012 | Especificación verificable en documentos existentes. | RF, criterios de aceptación y matriz de trazabilidad. | SDD simple sin nuevo framework/configuración; el historial anterior no se presenta como specification-first. |

## Evolución que afecta al alcance

1. Se retiró `/api/photos` y se eliminaron tabla/bucket de visitantes mediante
   la migración de Nosotros. RF08–RF10 y RF13–RF14 quedan retirados.
2. RF25–RF26 introducen consulta y gestión de perfiles con SDK público/RLS.
3. RF27–RF31 describen roles, invitaciones, activación, revocación y sesión.
   Personal es el quinto módulo backend; no existe `photosModule` activo.
4. El procesador Sharp se comparte desde `server/core/media/image.mjs`,
   no desde un módulo de fotos eliminado.
5. Se alinearon los nombres de dos migraciones con las versiones remotas en
   `8fcccf1`, sin reaplicar SQL ni cambiar datos.

## Frontera del sistema y dependencias

```mermaid
flowchart LR
    SPA["SPA React"] -->|HTTPS| API["Entrada Node y módulos internos"]
    API --> ADP["Repositorios e identidad"]
    ADP --> PG[("PostgreSQL compartido")]
    ADP --> ST["Storage"]
    SPA -->|Nosotros y lecturas bajo RLS| PG
    SPA -->|Fotos de equipo bajo RLS| ST
    SPA --> AUTH["Supabase Auth y Google"]
    API -. Copia condicionada .-> MAIL["Resend"]
```

## Alternativas no adoptadas

Microservicios, bases por módulo, broker/event sourcing, Redis y coordinador de
sagas no están implementados. Su adopción exigiría una necesidad medible y
pruebas nuevas; no se incorporan para completar un diagrama.
