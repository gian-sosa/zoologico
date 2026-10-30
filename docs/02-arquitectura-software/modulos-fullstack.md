# Monolito modular por capas · Vista de toda la aplicación

[Índice](../README.md) · [Estilo](estilo-arquitectonico.md) · [Enfoque Clean Architecture](enfoque-aquitectonico.md) · [C4](../04-modelo-c4/Nivel2-DiagramadeContenedores.md)

## Decisión

La Totorilla está organizada como **una solución web modular por capacidades y capas**, con un **backend monolítico modular desplegable en un único punto de entrada**. El navegador ejecuta una SPA React (un runtime distinto), por lo que no se afirma que HTML/JS se ejecuten dentro del proceso Node. **Cliente-servidor** explica esta frontera de ejecución; **monolito modular por capas** caracteriza la organización interna de la solución, especialmente su unidad backend.

Se eligió esta combinación porque el catálogo de fauna, los recintos, las fotografías, los documentos, las reclamaciones y las tarifas comparten identidad, datos y operaciones y no necesitan microservicios. Las capas facilitan separar la interfaz, las acciones del negocio y la persistencia.

## Diagrama de capas y módulos

```mermaid
flowchart TB
    PEOPLE["Visitantes y administradores (navegador / móvil)"] --> CLIENT["Aplicación React + TypeScript · SPA"]
    subgraph APP["Una solución modular de extremo a extremo"]
      direction TB
      subgraph P["1. PRESENTACIÓN · Navegador React"]
        direction LR
        P1["Catálogo y recintos"]
        P2["Fotografías"]
        P3["Documentos"]
        P4["Reclamaciones"]
        P5["Tarifas"]
        P6["Autenticación"]
      end
      subgraph A["2. APLICACIÓN Y DOMINIO · Casos de uso y reglas"]
        direction LR
        A1["Catálogo"]
        A2["Fotos"]
        A3["Documentos"]
        A4["Reclamos"]
        A5["Tarifas"]
        A6["Identidad"]
      end
      subgraph I["3. INFRAESTRUCTURA · Repositorios y adaptadores"]
        direction LR
        I1["RPC/Storage fauna"]
        I2["WebP + fotos"]
        I3["Solicitud + PDF"]
        I4["Registro + correo"]
        I5["Persistencia precios"]
        I6["Auth"]
      end
      P1 --> A1 --> I1
      P2 --> A2 --> I2
      P3 --> A3 --> I3
      P4 --> A4 --> I4
      P5 --> A5 --> I5
      P6 --> A6 --> I6
    end
    CLIENT --> P
    I1 & I2 & I3 & I4 & I5 --> DB[("PostgreSQL compartido · Supabase")]
    I1 & I2 & I3 --> STORE["Supabase Storage"]
    I6 --> AUTH["Supabase Auth"]
    I4 -. "Si habilitado" .-> MAIL["Resend"]
```

**Cómo leerlo:** las tres bandas son **capas lógicas de la solución**; dentro de ellas, las columnas representan funcionalidades. Hay una **frontera HTTPS** entre el navegador y los controladores del backend. No significa que los casos de uso de Node se ejecuten en React ni que todas las lecturas pasen por la API: algunas lecturas frontend usan el SDK público y RLS.

## Correspondencia de módulos entre runtimes

| Funcionalidad | Frontend · `src/modules/` | Backend · `server/modules/` | Datos |
|---|---|---|---|
| Catálogo y recintos | `catalog` | `catalog` | `zoo_species`, `zoo_enclosures`, relaciones y medios |
| Fotografías | `photos` | `photos` | `visitor_photos` + Storage |
| Documentos | `documents` | `documents` | `discount_requests` + Storage |
| Reclamaciones | `claims` | `claims` | `consumer_claims` y Resend condicionado |
| Tarifas | `tariffs` | `tariffs` | `tariff_overrides` |
| Identidad | `auth` | `core/auth` (transversal) | Supabase Auth + membresía `photo_admins` |

## Estructura de implementación

```text
src/
  modules/
    catalog/ photos/ documents/ claims/ tariffs/ auth/
      presentation/           # pantallas React y componentes por funcionalidad
      application/            # hooks, acciones y contratos ofrecidos a la UI
      domain/                 # reglas puras, datos y tipos
      infrastructure/         # gateways HTTP, SDK público y transformación de archivos
      index.ts                # API pública de cada módulo
  pages/ features/ components/ # entradas y adaptadores de compatibilidad, + pantallas transversales
server/
  app/                        # bootstrap y router
  modules/
    catalog/ photos/ documents/ claims/ tariffs/
      presentation/ application/ domain/ infrastructure/
api/index.mjs                 # única entrada backend
supabase/migrations/          # PostgreSQL, políticas RLS y RPC
```

El backend mantiene **una unidad de ejecución** y una **base de datos PostgreSQL compartida**. Las carpetas `src/modules` no son servicios desplegados de forma independiente.

## Compatibilidad y verificación

- Las antiguas importaciones de `src/pages`, `src/features` y `src/components` se preservan mediante reexportaciones, sin alterar URLs ni la interfaz visual.
- No se cambiaron endpoints `/api/*`, esquemas SQL, credenciales, políticas, índices ni despliegue de backend.
- La versión inicial de frontend en capas mantiene algunos **stores heredados** en `src/features` para evitar regresiones en sesión y persistencia. No afirmar Clean Architecture estricta completa en esos stores.
- `tests/frontend-module-boundaries.test.mjs` comprueba la estructura y ausencia de dependencias prohibidas básicas. `tests/architecture.test.mjs` protege las capas del backend. `npm run build`, `npm run lint` y `npm test` deben ejecutarse para validar la migración.
- Disponibilidad, escalabilidad y éxito de correo requieren ensayos/operación; no se infieren de diagramas.

## Justificación breve para exponer

**Estilo:** se eligió **monolito modular por capas** porque una sola solución agrupa módulos cohesionados que comparten datos y permisos sin necesidad de distribuir procesos. Las capas facilitan organizar el cambio de cada funcionalidad.

**Enfoque:** se eligió **Clean Architecture** porque las reglas de catálogo, reclamaciones, documentos y moderación deben ser comprobables sin depender directamente de React, HTTP o Supabase. Su aplicación es más estricta en el backend; el frontend utiliza una separación modular y capas con adaptadores de compatibilidad.
