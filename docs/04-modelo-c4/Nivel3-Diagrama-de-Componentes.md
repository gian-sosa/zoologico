# Modelo C4 · Nivel 3: Componentes del backend

[Índice](../README.md) · [C2 · Contenedores](Nivel2-DiagramadeContenedores.md) · [C4 · Código](Nivel4-DiagramadeCodigo.md)

## Alcance

Este nivel **amplía únicamente el contenedor «Backend Node.js» del C2**. Presenta entrada HTTP, router, bootstrap/composición, servicios transversales y los **cinco módulos backend**. Los componentes no son procesos distintos ni se despliegan como microservicios.

## Diagrama C3 · Componentes (Mermaid)

```mermaid
flowchart TB
    SPA["SPA React<br/>Peticiones /api/*"] --> ENTRY["api/index.mjs<br/>Una entrada HTTP Node"]
    subgraph BACK["Backend monolítico modular · Una unidad"]
      BOOT["server/app/bootstrap.mjs<br/>createBackend · ensambla módulos"]
      ROUTER["server/app/router.mjs<br/>createRouter · despacha rutas"]
      CORE["server/core/<br/>Identidad · cliente de BD · HTTP · errores"]
      subgraph BIZ["Módulos de negocio"]
        direction LR
        CAT["Catálogo<br/>Especies, recintos y medios"]
        PH["Fotografías<br/>Carga, moderación, retirada"]
        DOC["Documentos<br/>Solicitudes y PDF"]
        CL["Reclamaciones<br/>Alta idempotente y copia"]
        TAR["Tarifas<br/>Precios y overrides"]
      end
      BOOT -->|"Crea y configura"| ROUTER
      BOOT -. "Inyecta dependencias" .-> CORE
      BOOT -. "Construye" .-> CAT & PH & DOC & CL & TAR
      ROUTER -->|"GET/POST /api/fauna<br/>POST /api/fauna-media"| CAT
      ROUTER -->|"POST/PATCH /api/photos"| PH
      ROUTER -->|"POST/DELETE /api/documents"| DOC
      ROUTER -->|"GET/POST /api/claims"| CL
      ROUTER -->|"POST /api/tariffs"| TAR
    end
    ENTRY --> ROUTER
    CAT & PH & DOC & CL & TAR --> ADAPTER["Repositorios / adaptadores por módulo"]
    ADAPTER --> PG[("Supabase PostgreSQL<br/>RPC · RLS")]
    ADAPTER --> ST["Supabase Storage"]
    CORE --> AUTH["Supabase Auth"]
    CL -. "Correo si habilitado" .-> MAIL["Resend"]
    classDef own fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    classDef data fill:#dcfce7,stroke:#16a34a,color:#14532d
    class CAT,PH,DOC,CL,TAR own
    class PG data
```

**Precisión de las flechas:** el bootstrap crea los módulos y registra sus *handlers* en un `Map`; el router únicamente invoca el handler correspondiente. El grupo «Repositorios/adaptadores» resume contratos distintos de cada módulo, **no una clase ni un servicio global único**. Solo los módulos que necesitan archivos acceden a Storage.

## Componentes y evidencia

| Componente | Ruta | Qué hace |
|---|---|---|
| Entrada única | `api/index.mjs` | Exporta `backend.handle`. **No usa Express**. |
| Bootstrap | `server/app/bootstrap.mjs` | Compone `catalogModule`, `photosModule`, `documentsModule`, `claimsModule` y `tariffsModule`. |
| Router | `server/app/router.mjs` | Despacho HTTP en un `Map`; 404 si no hay coincidencia. |
| Core compartido | `server/core/` | Token, membresía, cliente DB, cuerpos HTTP y errores. |
| Catálogo | `server/modules/catalog/` | CRUD de especies y recintos + medios. |
| Fotos | `server/modules/photos/` | Validación, Sharp, moderación, Storage. |
| Documentos | `server/modules/documents/` | Registro y PDF privado. |
| Reclamos | `server/modules/claims/` | Datos legales, registro idempotente y correo condicionado. |
| Tarifas | `server/modules/tariffs/` | Validación y escritura con RLS. |

## Tres capas del estilo dentro de cada módulo

```mermaid
flowchart LR
  HTTP["1. PRESENTACIÓN<br/>presentation/controller.mjs"] --> USE["2. NEGOCIO<br/>application + domain"]
  USE --> PORT["Contrato de repositorio"]
  REPO["3. DATOS<br/>infrastructure/repository.mjs"] -. "Implementa" .-> PORT
  REPO --> PG[("Una PostgreSQL compartida")]
```

En el **enfoque Clean Architecture** la segunda capa lógica se subdivide en **aplicación y dominio**, sin alterar las tres capas del estilo. Los controladores HTTP, casos de uso, reglas y repositorios son funciones reales: [ver nivel C4](Nivel4-DiagramadeCodigo.md).

## Frontend modular, no un segundo backend

`src/modules/catalog`, `photos`, `documents`, `claims`, `tariffs` y `auth` organizan páginas y interfaces. En C3 el contenedor elegido para profundizar es **solo Node**; el frontend es un contenedor distinto y tiene su propia estructura de módulos. [Vista full-stack](../02-arquitectura-software/modulos-fullstack.md).

> **Para exponer:** «En C3 ampliamos el backend monolítico y reconocemos su entrada única, router, composición, servicios comunes y módulos de negocio, todos ejecutados dentro de la misma aplicación Node».
