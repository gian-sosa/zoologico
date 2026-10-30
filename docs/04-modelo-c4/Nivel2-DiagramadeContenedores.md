# Modelo C4 · Nivel 2: Contenedores

[Índice](../README.md) · [C1 · Contexto](Nivel1-DiagramadeContextodelSistema.md) · [C3 · Componentes](Nivel3-Diagrama-de-Componentes.md)

## Objetivo y precisión

En C4, un *contenedor* es una **unidad ejecutable o almacén de datos**, no necesariamente Docker. El proyecto cuenta con una SPA web y **una entrada de backend Node** desplegable en Vercel. Supabase proporciona sistemas/almacenes gestionados, separados conceptualmente del código propio.

## Diagrama de contenedores (Mermaid)

```mermaid
flowchart LR
    U["Visitante / administrador"] -->|"HTTPS"| SPA["SPA React 19 + TypeScript<br/>Vite · React Router · Tailwind"]
    subgraph OWN["Plataforma La Totorilla · despliegue Vercel"]
      SPA
      API["Backend Node serverless<br/>api/index.mjs<br/>router + módulos internos"]
    end
    SPA -->|"HTTPS /api/* · JSON, archivos"| API
    subgraph SUP["Supabase · servicios gestionados"]
      AUTH["Auth + Google OAuth"]
      DATA["Data API / PostgREST"]
      DB[("PostgreSQL<br/>tablas + RPC + RLS")]
      ST["Storage<br/>fotos, documentos, media"]
      DATA --> DB
    end
    SPA -->|"Sesiones"| AUTH
    SPA -->|"Lecturas públicas y bandejas autorizadas"| DATA
    SPA -->|"URLs firmadas"| ST
    API -->|"Token, membresía"| AUTH
    API -->|"Persistencia / RPC"| DATA
    API -->|"Subida / eliminación"| ST
    API -. "Correo configurado" .-> MAIL["Resend"]
```

Las vistas web de este contenedor se organizan adicionalmente por **módulos de presentación** (`src/modules/catalog|photos|documents|claims|tariffs|auth/presentation`). El backend conserva la entrada única con sus módulos por capas. Estos módulos de frontend no constituyen contenedores C4 adicionales, pues todos se ejecutan en la misma SPA.

## Inventario

| Contenedor o servicio | Tecnología | Responsabilidad |
|---|---|---|
| **SPA web** | React 19, TypeScript, Vite, Tailwind, React Router. | Páginas, mapa, fichas, formularios, UI de gestión. |
| **Backend propio** | Node ESM, una función de entrada y cinco módulos internos. | Escrituras protegidas, validación confiable, Sharp, documentos y reclamos. |
| **Supabase Auth** | Identidad gestionada, OAuth con Google. | Sesión y tokens; pertenencia administrativa se comprueba aparte. |
| **Supabase Data API + PostgreSQL** | SQL, RPC, grants y RLS. | Datos de negocio y control de accesos. |
| **Supabase Storage** | Buckets de objetos. | `visitor-photos`, `request-documents`, `species-media`. |
| **Resend** | API de correo externo. | Copia de reclamaciones, solo si está habilitado. |

**Vercel** es el alojamiento de SPA y función HTTP; **GitHub** es el repositorio de código, no un componente que atienda peticiones de visitantes.

## Comunicación y seguridad

- La SPA llama `/api/fauna`, `/api/fauna-media`, `/api/photos`, `/api/documents`, `/api/claims` y `/api/tariffs`. En Vercel, los rewrites llegan a **`/api/index`**.
- `src/features/tickets/prices.store.ts` hace **lecturas** directas de tarifas con SDK y RLS, mientras que la **escritura** se hace con `POST /api/tariffs`.
- Fotografías públicas, documentos y bandejas usan lecturas SDK sujetas a políticas específicas.
- El backend usa credenciales privadas únicamente del lado servidor; la identidad del usuario se verifica en acciones protegidas.
- La sesión anónima no equivale a administrador; las políticas RLS y la membresía siguen siendo necesarias.

**No se despliega cada módulo interno como un contenedor o microservicio independiente**. La existencia de funciones serverless no cambia el estilo de monolito modular de la unidad backend.
