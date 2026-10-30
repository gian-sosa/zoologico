# Modelo C4 · Nivel 2: Diagrama de contenedores

[Índice](../README.md) · [C1 · Contexto](Nivel1-DiagramadeContextodelSistema.md) · [C3 · Componentes](Nivel3-Diagrama-de-Componentes.md)

## Propósito y definición

En el modelo C4 un **contenedor** es una aplicación ejecutable o almacén de datos: **no implica Docker**. Este nivel representa la SPA React, el **único backend Node modular**, y los servicios gestionados de identidad, datos y archivos.

**Frontera real:** React se ejecuta en el navegador; `api/index.mjs` se ejecuta como función Node en Vercel. Ambos integran la solución, pero **no son un solo proceso**. Los cinco módulos internos se mostrarán en C3, no como cinco contenedores.

## Diagrama C2 · Contenedores (Mermaid)

```mermaid
flowchart LR
  USR["Visitantes y administradores"]
  subgraph ZOO["Plataforma propia · Despliegue Vercel"]
    SPA["SPA web<br/>React + TypeScript · Vite · React Router · Tailwind"]
    BE["Backend Node.js<br/>Función serverless única: api/index.mjs"]
  end
  subgraph EXT["Supabase · Servicios externos"]
    AUTH["Supabase Auth<br/>OAuth, sesiones y tokens"]
    DATA["Data API / PostgREST<br/>SDK público / RPC"]
    PG[("PostgreSQL<br/>Una base de datos, tablas y RLS")]
    ST["Storage<br/>visitor-photos · request-documents · species-media"]
    DATA --> PG
  end
  MAIL["Resend<br/>Copia de reclamación, opcional"]
  OBS["Vercel Analytics + Speed Insights<br/>Métricas y experiencia"]
  USR -->|"HTTPS"| SPA
  SPA <-->|"HTTPS /api/* · JSON / archivos"| BE
  SPA <-->|"Sesión OAuth / JWT"| AUTH
  SPA -->|"Lecturas habilitadas por RLS"| DATA
  SPA -->|"Descargas autorizadas"| ST
  BE -->|"Verificar usuario"| AUTH
  BE -->|"RPC y operaciones de datos"| DATA
  BE -->|"Subir / eliminar objetos"| ST
  BE -. "Envío si configurado" .-> MAIL
  SPA -. "Telemetría" .-> OBS
  classDef own fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
  classDef db fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d
  classDef ext fill:#f5f3ff,stroke:#8b5cf6,color:#581c87
  class SPA,BE own
  class PG db
  class AUTH,DATA,ST,MAIL,OBS ext
```

**Leyenda técnica:** el cilindro representa **PostgreSQL**, la única base relacional compartida; Storage almacena objetos y Auth administra identidades. Data API es una interfaz del mismo PostgreSQL, **no otra base de datos**. Las aristas son interacciones y se simplifican según la operación.

## Inventario de contenedores y servicios

| Unidad | Tecnología y código | Función |
|---|---|---|
| SPA | `src/app/router.tsx`, `src/modules/`, React/TS/Vite. | Fichas, mapa, fotos, formularios y administración. |
| Backend Node | `api/index.mjs`, `bootstrap.mjs`, `router.mjs`. | Validación fiable, módulos de negocio, escritura protegida y archivos. |
| Auth | Supabase Auth + Google OAuth. | Sesión; los roles efectivos también se comprueban con `photo_admins`. |
| Data API + PostgreSQL | Supabase SQL, RLS y RPC. | Persistencia centralizada; tablas de fauna, comunidad, documentos, reclamos, tarifas. |
| Storage | Buckets `visitor-photos`, `request-documents`, `species-media`. | Objetos binarios y archivos. |
| Resend | Servicio de correo externo (configuración opcional). | Copia de reclamaciones si se habilita. |
| Analytics / Speed Insights | Servicios de observabilidad de Vercel. | Métricas de uso y experiencia web, no lógica de negocio. |

## Contratos HTTP del backend

- `GET/POST /api/fauna`: consulta y edición de catálogo/recintos.
- `POST /api/fauna-media`: medios del catálogo.
- `POST/PATCH /api/photos`: carga, moderación, retirada.
- `POST/DELETE /api/documents`: solicitudes y PDF.
- `GET/POST /api/claims`: configuración y registro de reclamación.
- `POST /api/tariffs`: escritura de tarifas autorizada.

`vercel.json` redirige esas rutas a **`/api/index?__route=...`**. Los módulos se cargan por `bootstrap.mjs`. Algunas lecturas públicas y bandejas usan el SDK Supabase directamente desde la SPA, bajo políticas RLS; la clave `service_role` nunca debe exponerse en el cliente.

## Qué debe quedar claro al exponer

1. La **SPA** y la **función backend** son contenedores de ejecución distintos.
2. El backend es un **monolito modular**, no cinco microservicios.
3. PostgreSQL es una **única base de datos** con diferentes tablas; Auth y Storage no son otras BD relacionales.
4. Vercel es la plataforma de despliegue; Resend es condicional y no constituye un servicio de pago.

> **Para exponer:** «En C2 abrimos el sistema y vemos los ejecutables y almacenes: la SPA React, el backend Node unificado y los servicios de Supabase. Mostramos cómo viajan las solicitudes y dónde persisten los datos».
