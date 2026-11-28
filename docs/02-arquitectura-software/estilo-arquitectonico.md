# Estilo · Monolito modular por capas

[Índice](../README.md) · [Clean Architecture](enfoque-aquitectonico.md) · [C2](../04-modelo-c4/Nivel2-DiagramadeContenedores.md)

## Qué constituye el monolito

El **backend Node** se compone y despliega como una unidad: una entrada
`api/index.mjs`, un bootstrap y un router. Catálogo, documentos, reclamaciones,
tarifas y personal son módulos internos, no microservicios.

La **SPA React** se ejecuta en el navegador; Supabase es una plataforma externa.
No se afirma que toda la solución comparta un único proceso.

## Tres capas lógicas

1. **Presentación:** páginas y componentes React; controladores HTTP Node en otro runtime.
2. **Negocio:** casos de uso y reglas; en el backend se separan aplicación y dominio.
3. **Datos e integraciones:** repositorios, SDK, RPC, Storage, procesamiento y correo.

```mermaid
flowchart TB
    subgraph WEB["CLIENTE WEB · SPA React en el navegador"]
        direction TB
        V["Presentación<br/>Inicio · Explorar · Entradas · Nosotros · Trámites · Administración"]
        SDK["Acceso directo a servicios gestionados<br/>Autenticación · Equipo de Nosotros · Lecturas autorizadas"]
        V --> SDK
    end

    subgraph BE["BACKEND NODE · Monolito modular · Una unidad de despliegue"]
        direction TB
        API["Entrada y enrutamiento<br/>api/index.mjs · server/app/"]
        HTTP["Presentación HTTP<br/>Controladores de cada módulo"]
        subgraph MOD["NEGOCIO · Aplicación y dominio organizados por capacidad"]
            direction LR
            CAT["Catálogo"]
            DOC["Documentos"]
            CLA["Reclamaciones"]
            TAR["Tarifas"]
            STF["Personal"]
        end
        INF["Infraestructura de los módulos<br/>Repositorios · Adaptadores de persistencia e integraciones"]
        API --> HTTP
        HTTP --> CAT & DOC & CLA & TAR & STF
        CAT & DOC & CLA & TAR & STF --> INF
    end

    subgraph SUP["SUPABASE · Plataforma externa gestionada"]
        direction LR
        AUTH["Auth<br/>Identidad y sesiones"]
        PG[("PostgreSQL compartido<br/>Datos · RPC · Políticas RLS")]
        ST["Storage<br/>Imágenes · Audios · Documentos"]
    end
    MAIL["Proveedor de correo<br/>Notificaciones de reclamaciones"]

    V -->|"HTTPS · API REST"| API
    SDK -->|"SDK público · Sesiones"| AUTH
    SDK -->|"SDK público · Acceso sujeto a RLS"| PG
    SDK -->|"SDK público · Políticas de Storage"| ST
    INF -->|"Verificación de identidad"| AUTH
    INF -->|"Consultas y RPC"| PG
    INF -->|"Gestión de archivos"| ST
    INF -->|"Envío de notificaciones"| MAIL

    classDef client fill:#eff6ff,stroke:#2563eb,color:#172554
    classDef backend fill:#f0fdf4,stroke:#15803d,color:#14532d
    classDef external fill:#f8fafc,stroke:#64748b,color:#0f172a
    class V,SDK client
    class API,HTTP,CAT,DOC,CLA,TAR,STF,INF backend
    class AUTH,PG,ST,MAIL external
    style WEB fill:#f8fbff,stroke:#93c5fd
    style BE fill:#f7fcf8,stroke:#86b894
    style MOD fill:#ffffff,stroke:#86b894
    style SUP fill:#f8fafc,stroke:#94a3b8
```

**Lectura del diagrama:** azul identifica el cliente web, verde el backend modular
y gris los servicios externos. Las flechas representan llamadas durante la
ejecución; las respuestas se omiten para facilitar la lectura.

Los cinco módulos del backend comparten entrada, composición y despliegue.
Los bloques de presentación e infraestructura resumen responsabilidades
distribuidas entre esos módulos: **no son servicios independientes ni un único
repositorio común**. La separación entre aplicación y dominio se detalla en el
[enfoque arquitectónico](enfoque-aquitectonico.md).

**Nosotros pertenece a la SPA**, igual que las demás páginas. Se destaca su
modalidad de acceso a datos, no un despliegue separado: su caso de uso y store
se ejecutan en el navegador y utilizan Supabase con las políticas de acceso
correspondientes. Las conexiones a PostgreSQL representan acceso mediante las
API/SDK de Supabase, no conexiones SQL directas desde el navegador.

Este es un diagrama de **organización y ejecución**, no de dependencias estáticas:
en el enfoque Clean, los adaptadores satisfacen los contratos que utilizan los
casos de uso; las llamadas a infraestructura no implican que el dominio importe
el SDK del proveedor.

## Justificación y compromisos

| Decisión | Beneficio | Compromiso |
|---|---|---|
| Módulos por capacidad | Cambios localizados y pruebas específicas. | Los límites necesitan pruebas; una carpeta no garantiza aislamiento. |
| Backend compartido | Menos despliegues y contratos de red que microservicios. | Despliegue y riesgos de ejecución compartidos. |
| PostgreSQL compartido | Relaciones, integridad y operaciones transaccionales. | No hay aislamiento físico ni escalado independiente por módulo. |
| Serverless y servicios gestionados | Evita administrar un servidor permanente. | Límites/costes del proveedor y dependencia de configuración externa. |
| SDK público/RLS para Nosotros y lecturas | Evita una API que solo duplicaría CRUD ya protegido. | El cliente está acoplado a Supabase; requiere políticas correctas. |

## Evidencia y límites

- Unidad y composición: `server/app/bootstrap.mjs`, `api/index.mjs`.
- Límites de módulos: `tests/architecture.test.mjs`.
- Rutas estables: `tests/api-contract.test.mjs`, `vercel.json`.
- Frontend por capacidad: `src/modules/`; páginas transversales en `src/pages/`.
- No se requieren clases, contenedor DI, fachadas raíz frontend ni una base por módulo.
- No se acreditan escalabilidad, disponibilidad o entrega de correo por escoger este estilo.

> Para exponer: «El monolito es el backend Node. Sus cinco módulos comparten
> despliegue y base de datos, pero mantienen reglas, casos de uso y adaptadores
> separados. La SPA es su cliente y algunas funciones acceden directamente a
> Supabase bajo RLS».
