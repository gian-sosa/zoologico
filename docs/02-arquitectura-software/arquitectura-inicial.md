# Arquitectura global del sistema · estado actual

[Índice](../README.md) · [Estilo y justificación](estilo-arquitectonico.md) · [Enfoque](enfoque-aquitectonico.md) · [C4](../04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md)

## Diagnóstico de la implementación

La plataforma es **cliente-servidor** en su funcionamiento global: el navegador ejecuta una SPA React y se comunica por HTTPS con servicios propios y externos. **El estilo elegido para el backend** es **monolito modular por capas**: existe una entrada Node `api/index.mjs` que carga `server/app/bootstrap.mjs`, compone cinco módulos e invoca `server/app/router.mjs`. **El enfoque interno del backend** sigue principios de **Clean Architecture** mediante capas de dominio, aplicación, infraestructura y presentación.

El despliegue está **configurado para Vercel serverless**. Supabase presta Auth, PostgreSQL/Data API y Storage como servicios gestionados. Esto **no** representa cinco microservicios, cinco despliegues ni una BD por módulo.

## Vista lógica y de despliegue

```mermaid
flowchart TB
    U["Visitante / personal<br/>navegador y móvil"] --> SPA["SPA React + TypeScript<br/>React Router · Vite · Tailwind"]
    SPA -->|"HTTPS /api/*"| E["api/index.mjs<br/>entrada serverless única"]
    E --> R["server/app/router.mjs"]
    R --> B["server/app/bootstrap.mjs<br/>cinco módulos por capas"]
    B --> C["Catálogo"]
    B --> F["Fotografías"]
    B --> D["Documentos"]
    B --> L["Reclamaciones"]
    B --> T["Tarifas"]
    subgraph SUP["Supabase, servicio externo"]
       A["Auth"]
       DB[("PostgreSQL<br/>RLS · RPC")]
       ST["Storage<br/>buckets por recurso"]
    end
    C & F & D & L & T --> DB
    C & F & D --> ST
    B --> A
    SPA -->|"SDK público + RLS"| DB
    SPA -->|"Sesión"| A
    L -. "Correo si habilitado" .-> MAIL["Resend"]
```

## Dos caminos de lectura/escritura

| Flujo | Camino real | Control principal |
|---|---|---|
| Consultar catálogo de fauna administrable | SPA → `GET /api/fauna` → módulo catálogo → RPC `zoo_catalog_read`. | Publicación y lectura administrativa según actor. |
| Editar especie o recinto | SPA → `POST /api/fauna` → validación y RPC `zoo_catalog_change`. | Admin, versión y transacción SQL. |
| Modificar tarifas | SPA → `POST /api/tariffs` → módulo tarifas → tabla `tariff_overrides`. | JWT del actor, membresía y RLS. |
| Leer tarifas | SPA → SDK público Supabase → tabla `tariff_overrides`. | Grants/RLS; fallback local al fallar. |
| Fotografías | Lectura visible por SDK; escritura/moderación por `/api/photos`. | Sesión, estados, RLS, Sharp y Storage. |
| Solicitudes | Escritura/borrado por `/api/documents`, bandeja privada por SDK. | Sesión, membresía y RLS. |
| Reclamaciones | Alta por `/api/claims`; lectura de bandeja por SDK. | Idempotencia y permisos de consulta. |
| Información estática y mapa | SPA, recursos locales y datos integrados; catálogo si aplica. | Publicación y rutas de frontend. |

## Responsabilidades y límites de confianza

| Unidad | Responsabilidad | Restricción |
|---|---|---|
| SPA | Navegación, formularios, accesibilidad, sesión pública y lecturas autorizadas. | Nunca guarda `service_role`. |
| Entrada API | Enrutar a controladores de módulos; mantener contratos HTTP. | No implementa cinco backends independientes. |
| Módulos backend | Reglas, casos de uso, repositorios, permisos y procesamiento de archivos. | Deben mantener dependencias hacia el núcleo y límites de módulo. |
| Supabase | Identidad, consistencia SQL, RLS y archivos. | La API privilegiada no debe omitir autorización explícita. |
| Resend | Solicitar copia por correo si las variables permiten habilitar el libro. | Aceptación de envío ≠ entrega ni respuesta al reclamo. |

## Organización real

- `api/index.mjs`: exporta `backend.handle` y desactiva body parser automático.
- `server/app/bootstrap.mjs`: construye `catalogModule`, `photosModule`, `documentsModule`, `claimsModule` y `tariffsModule`.
- `server/core/`: identidad, cliente de base, utilidades HTTP y manejo de errores.
- `server/modules/<nombre>/{domain,application,infrastructure,presentation}`: capas internas del negocio.
- `server/vite-api.mjs`: adaptador para ejecutar el mismo backend en `npm run dev`.
- `src/features/`: módulos del frontend; `shared/`: reglas puras compartidas; `supabase/`: migraciones y pruebas.

## Estado y riesgos

La reestructuración está **en el código actual**; las pruebas arquitectónicas y HTTP existen, pero este documento no certifica que CI, staging y producción hayan sido ejecutados satisfactoriamente. SQL y Storage no comparten transacción distribuida: una subida puede permanecer incompleta. La disponibilidad, capacidad de 500 concurrentes y las entregas de correo requieren mediciones o configuración, no afirmaciones inferidas.
