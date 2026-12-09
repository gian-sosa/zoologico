# C4 · Nivel 2: contenedores y servicios

[Índice](../README.md) · [C1](Nivel1-DiagramadeContextodelSistema.md) · [C3](Nivel3-Diagrama-de-Componentes.md)

En C4 un contenedor es un ejecutable o almacén de datos, **no necesariamente
Docker**. React se ejecuta en el navegador; el monolito es el backend Node.

```mermaid
flowchart LR
    U["Visitantes y personal"]
    DNS["Cloudflare DNS autoritativo · solo DNS"]
    EDGE["Vercel · TLS, CDN y hosting"]
    subgraph OWN["Aplicación propia"]
        SPA["SPA React y TypeScript: navegador"]
        API["Backend Node: api/index.mjs"]
    end
    subgraph SUP["Servicios externos Supabase"]
        AUTH["Auth"]
        DATA["Data API y RPC"]
        PG[("Una base PostgreSQL con RLS")]
        ST["Storage: species-media, nosotros, request-documents"]
        DATA --> PG
    end
    GOOGLE["Google OAuth"]
    MAIL["Resend condicionado"]
    OBS["Vercel Analytics y Speed Insights"]
    U --> DNS
    DNS -. "Devuelve destinos A y CNAME" .-> U
    U -->|"HTTPS a www"| EDGE
    EDGE -->|Entrega archivos compilados| SPA
    SPA -->|HTTPS /api/* en Vercel| API
    SPA -->|Sesión| AUTH
    AUTH --> GOOGLE
    API -->|Verificar identidad| AUTH
    API --> DATA
    API -->|Medios fauna y PDF| ST
    SPA -->|Nosotros y lecturas bajo RLS| DATA
    SPA -->|Fotos equipo y adjuntos autorizados| ST
    API -. Intento de copia de reclamación .-> MAIL
    SPA -. Telemetría .-> OBS
```

DNS resuelve nombres: la flecha discontinua **no** significa que todas las
peticiones HTTP pasen por un proxy Cloudflare. El sitio de referencia comprobado
es `https://www.zoototorilla.lat`, servido por Vercel; el dominio raíz redirige a `www`.
Los dos registros son DNS-only. La [medición del criterio 10](../validacion/infraestructura-c10.md) separa resolución, TLS, CDN y servicios de datos.
Existe además Workers Builds como integración independiente; no se deduce que
ejecute correctamente las API Node por el solo estado de ese check.

## Inventario y responsabilidades

| Contenedor / servicio | Responsabilidad y evidencia |
|---|---|
| SPA | `src/app/router.tsx`, siete módulos frontend, portada y panel transversales. |
| Backend Node | `api/index.mjs` → bootstrap/router → cinco módulos internos, ampliados en C3. |
| PostgreSQL | Fauna, perfiles, tarifas, solicitudes, reclamaciones, membresías, invitaciones y auditoría. |
| Data API/RPC | Interfaz del mismo PostgreSQL, no otra base de datos. |
| Storage | Objetos públicos de fauna/equipo y PDF privados; políticas distintas por bucket. |
| Auth/Google | Sesión e identidad; la autorización depende además de membresía y jerarquía. |
| Resend | Copias condicionadas a configuración legal y operativa. |
| CDN/hosting | Entrega de SPA/recursos y ejecución de la API de referencia en Vercel. |

## Contratos y diferencias importantes

El [inventario de siete rutas](../02-arquitectura-software/componentes-arquitectonicos.md#contratos-http)
es la referencia HTTP. No existe `/api/photos` ni API propia de Nosotros.
Equipo usa Data API/Storage con cliente público y RLS; no es otro contenedor de backend.

La configuración `vercel.json` preserva rutas y cabeceras. Las API usan
`no-store` salvo el GET público exitoso de fauna sin credenciales, que admite
60 s de caché compartida. El catálogo dispone de caché cliente y sus medios se suben con
política de caché. CDN, caché del navegador y caché en memoria son mecanismos
distintos; un proveedor CDN no prueba un HIT de todas las respuestas.

No hay Redis, broker, pasarela de pagos, base por módulo ni microservicios.
Los servicios son gestionados; el diagrama no acredita SLA o escalabilidad medida.
