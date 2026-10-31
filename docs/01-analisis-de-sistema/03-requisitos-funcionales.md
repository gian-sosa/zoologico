# 03 · Requisitos funcionales y trazabilidad

[Índice](../README.md) · [Historias](02-historias-del-usuario.md) · [Calidad](04-atributos-de-calidad.md)

Todos los enunciados comienzan con **«El sistema debe...»**. La implementación se contrasta con las rutas, los módulos del backend y las migraciones SQL. Las instalaciones y el despliegue deben comprobarse por separado.

## Requisitos

| ID | Requisito funcional | Evidencia / alcance |
|---|---|---|
| RF01 | El sistema debe mostrar información institucional y de visita. | `src/shared/site.ts`, páginas públicas. |
| RF02 | El sistema debe permitir consultar tarifas de entradas y estacionamiento. | `src/modules/tariffs/domain/tickets.config.ts` y lectura de `tariff_overrides`. |
| RF03 | El sistema debe mostrar un croquis interactivo con navegación y zoom. | `src/modules/catalog/presentation/MapaPage.tsx`. |
| RF04 | El sistema debe permitir buscar especies y relacionarlas con sus recintos. | `src/modules/catalog/domain/` y catálogo. |
| RF05 | El sistema debe mostrar fichas públicas de especies por URL. | `/fauna/:slug` y `src/modules/catalog/presentation/AnimalPage.tsx`. |
| RF06 | El sistema debe reproducir los audios disponibles de especies. | Componentes educativos y multimedia. |
| RF07 | El sistema debe mostrar información educativa y cuestionarios interactivos. | Componentes de fichas y quiz. |
| RF08 | El sistema debe listar solo fotografías publicadas en el muro público. | `src/features/community/photos.store.ts` y RLS. |
| RF09 | El sistema debe recibir fotografías válidas y dejarlas pendientes de moderación. | `POST /api/photos`; módulo `photos`. |
| RF10 | El sistema debe permitir al propietario solicitar retirar una foto. | `PATCH /api/photos`; estado y propiedad. |
| RF11 | El sistema debe autenticar al personal y verificar su membresía para acciones protegidas. | Supabase Auth, `photo_admins`, API y RLS. |
| RF12 | El sistema debe permitir modificar y restablecer tarifas a personal autorizado. | `POST /api/tariffs`; RLS por JWT y membresía. |
| RF13 | El sistema debe permitir aprobar o rechazar fotografías pendientes. | Casos de uso de moderación. |
| RF14 | El sistema debe resolver solicitudes de eliminación de fotografías. | Acciones `approve-delete` y `reject-delete`. |
| RF15 | El sistema debe registrar solicitudes de Mesa de Partes con PDF opcional. | `POST /api/documents`. |
| RF16 | El sistema debe permitir consultar documentos y generar enlaces de descarga autorizados. | `src/features/requests/requests.store.ts` (store compatible), Storage privado. |
| RF17 | El sistema debe permitir eliminar documentos únicamente al personal autorizado. | `DELETE /api/documents`. |
| RF18 | El sistema debe registrar reclamos/quejas de forma idempotente. | `POST /api/claims`, clave única y hash. |
| RF19 | El sistema debe permitir imprimir la hoja y gestionar su copia por correo cuando esté configurada. | `src/modules/claims/presentation/ClaimsPage.tsx` y Resend condicionado. |
| RF20 | El sistema debe permitir consultar reclamaciones al personal autorizado. | `src/modules/claims/presentation/ClaimsInbox.tsx` y RLS. |
| RF21 | El sistema debe ofrecer URLs de fichas compatibles con QR por especie. | Base implementada: `/fauna/:slug`; **cobertura física de QR pendiente**. |
| RF22 | El sistema debe permitir crear, editar, publicar, archivar o retirar fichas de especies a personal autorizado. | `/api/fauna`, `zoo_catalog_change`, versionado. |
| RF23 | El sistema debe permitir gestionar recintos, asociaciones y estados de visita. | `zoo_enclosures`, `zoo_species_enclosures`, CMS y RPC. |
| RF24 | El sistema debe permitir subir imágenes y audios válidos para el catálogo de fauna. | `POST /api/fauna-media`; validación y Storage. |

**RF21** recoge la intención del QR: la existencia de URLs no prueba que cada cartel esté instalado ni que todos los enlaces hayan sido ensayados en un móvil.

## Trazabilidad arquitectónica de requisitos

Los RF de **consulta/interfaz** se implementan principalmente en la **capa de presentación** (`src/modules/§); las operaciones protegidas de **catálogo, fotos, documentos, reclamos y tarifas** pasan a los casos de uso del backend en la **capa de lógica de negocio**, y sus adaptadores emplean **una base PostgreSQL compartida** en la capa de datos. Algunas consultas directas del frontend a Supabase permanecen protegidas por RLS.

[Estilo en tres capas](../02-arquitectura-software/estilo-arquitectonico.md) · [Componentes C3](../04-modelo-c4/Nivel3-Diagrama-de-Componentes.md).

## Trazabilidad HU → RF

| Historias | RF |
|---|---|
| HU01–HU04 | RF01–RF07 |
| HU05–HU06 | RF08–RF10 |
| HU07–HU09 | RF11–RF14 |
| HU10–HU11 | RF15–RF17 |
| HU12–HU14 | RF18–RF20 |
| HU15 | RF05, RF21 |
| HU16–HU18 | RF22–RF24 |

## Flujo funcional representativo

```mermaid
sequenceDiagram
    actor Admin as Administrador
    participant UI as Panel React
    participant API as /api/fauna
    participant UC as Caso de uso Catálogo
    participant DB as RPC PostgreSQL
    Admin->>UI: Edita especie
    UI->>API: POST con JWT, acción y versión
    API->>API: Verifica membresía
    API->>UC: change(datos, actor)
    UC->>UC: Valida dominio
    UC->>DB: zoo_catalog_change(...)
    DB-->>UC: Resultado o conflicto de versión
    UC-->>API: Catálogo actualizado
    API-->>UI: 200 / 400 / 403 / 409
```

## Exclusiones y reglas

No se implementan cobros electrónicos, reservas, emisión de entradas ni un gestor completo de expedientes. Las modificaciones de fauna deben comprobar publicación, asociaciones, permisos y versión. Los módulos del servidor comparten PostgreSQL; **no** se crean bases de datos independientes.
