# C4 · Nivel 3: componentes del backend

[Índice](../README.md) · [C2](Nivel2-DiagramadeContenedores.md) · [C4](Nivel4-DiagramadeCodigo.md)

Este nivel amplía **solo el backend Node** de C2. Los componentes son
colaboraciones internas de una unidad desplegable.

```mermaid
flowchart TB
    SPA["SPA: cliente externo al contenedor"]
    subgraph NODE["Backend monolítico modular Node"]
        ENTRY["api/index.mjs"]
        BOOT["bootstrap.mjs: createBackend"]
        ROUTER["router.mjs: createRouter y Map de rutas"]
        CORE["Core: identidad, cliente BD, HTTP, errores y medios"]
        CAT["catalog: especies, recintos y multimedia"]
        DOC["documents: solicitudes y PDF"]
        CL["claims: hoja idempotente y copia"]
        TAR["tariffs: cambios de precio"]
        STAFF["staff: jerarquía, invitación y activación"]
        BOOT -. Construye e inyecta .-> CORE
        BOOT -. Compone .-> CAT
        BOOT -. Compone .-> DOC
        BOOT -. Compone .-> CL
        BOOT -. Compone .-> TAR
        BOOT -. Compone .-> STAFF
        BOOT -. Registra handlers .-> ROUTER
        ENTRY --> ROUTER
        ROUTER -->|fauna y fauna-media| CAT
        ROUTER -->|documents| DOC
        ROUTER -->|claims| CL
        ROUTER -->|tariffs| TAR
        ROUTER -->|staff y staff-access| STAFF
    end
    SPA -->|HTTPS /api/*| ENTRY
    CAT --> PG[("PostgreSQL: catálogo y auditoría")]
    DOC --> PG
    CL --> PG
    TAR --> PG
    STAFF --> PG
    CAT --> ST["Storage"]
    DOC --> ST
    CORE --> AUTH["Supabase Auth"]
    CL -. Correo condicionado .-> MAIL["Resend"]
```

Las conexiones de los módulos a PostgreSQL/Storage se implementan mediante
sus **repositorios propios**, no con consultas dentro del router.
La raíz de composición construye adaptadores; en ejecución se invocan handlers
y casos de uso. No se atribuye al bootstrap una petición de negocio independiente.

| Componente | Código / función |
|---|---|
| Entrada | `api/index.mjs` exporta `backend.handle`; no usa Express. |
| Composición | `server/app/bootstrap.mjs` ensambla `catalogModule`, `documentsModule`, `claimsModule`, `tariffsModule`, `staffModule`. |
| Router | `server/app/router.mjs` registra siete rutas; desconocidas 404. |
| Catálogo | `server/modules/catalog/`: leer/cambiar catálogo y subir medios. |
| Documentos | `server/modules/documents/`: reservar, subir PDF, confirmar y borrar. |
| Reclamaciones | `server/modules/claims/`: configuración, alta y reintento de constancias. |
| Tarifas | `server/modules/tariffs/`: guardar/restablecer con JWT y RLS. |
| Personal | `server/modules/staff/`: consultar actor, listar inferiores, invitar, activar y revocar. |
| Core | `server/core/`: identidad, cliente, errores, lectura HTTP y Sharp compartido. |

## Interior de un módulo y dependencias

```mermaid
flowchart LR
    HTTP["Presentación HTTP"] --> UC["Aplicación: caso de uso"]
    UC --> RULE["Dominio: reglas"]
    UC --> PORT["Capacidades recibidas"]
    REPO["Infraestructura: repositorio"] -. Satisface .-> PORT
    ROOT["index.mjs: composición"] -. Inyecta .-> UC
    ROOT -. Construye .-> REPO
    REPO --> DB[("PostgreSQL")]
```

**Nosotros no aparece dentro de Node** porque actualmente sus perfiles se
gestionan en `src/modules/team/` con SDK público y RLS. Tampoco existe un
componente `photos`: Blog/Comunidad fue retirado.

Las fronteras se contrastan con `tests/architecture.test.mjs` y los contratos
con `tests/api-contract.test.mjs`. El [C4 de código](Nivel4-DiagramadeCodigo.md)
abre una colaboración real sin inventar clases.
