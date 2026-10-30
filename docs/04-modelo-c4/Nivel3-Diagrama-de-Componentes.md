# Modelo C4 · Nivel 3: Componentes del backend

[Índice](../README.md) · [C2 · Contenedores](Nivel2-DiagramadeContenedores.md) · [C4 · Código](Nivel4-DiagramadeCodigo.md)

## Alcance

Este nivel **amplía únicamente el contenedor «Backend Node serverless»** identificado en C2. Sus componentes internos son el router, la composición, los servicios comunes y los cinco módulos de negocio; **no** son aplicaciones desplegadas por separado.

## Diagrama de componentes (Mermaid)

```mermaid
flowchart TB
    EX["SPA React<br/>solicitudes /api/*"] --> ENTRY["api/index.mjs<br/>entrada HTTP única"]
    ENTRY --> ROUTER["server/app/router.mjs"]
    ROUTER --> CAT["Catálogo<br/>fauna y media"]
    ROUTER --> PH["Fotografías<br/>subida y moderación"]
    ROUTER --> DOC["Documentos<br/>Mesa de Partes"]
    ROUTER --> CL["Reclamaciones<br/>idempotencia y copia"]
    ROUTER --> TAR["Tarifas<br/>escritura autorizada"]
    BOOT["bootstrap.mjs<br/>composición de módulos"] -. "Instancia y conecta" .-> ROUTER
    BOOT -. "Inyecta dependencias" .-> CORE["core/<br/>cliente DB, Auth, HTTP, errores"]
    CAT & PH & DOC & CL & TAR --> PORT["Contratos de repositorio<br/>y casos de uso"]
    PORT --> AD["Adaptadores Supabase<br/>por módulo"]
    AD --> PG[("PostgreSQL<br/>RLS · RPC")]
    AD --> ST["Storage"]
    CORE --> AUTH["Supabase Auth"]
    CL -. "Servicio configurado" .-> MAIL["Resend"]
```

**Las conexiones muestran colaboraciones lógicas**: `bootstrap` conecta las fábricas; los casos de uso invocan contratos; los adaptadores concretos invocan Supabase. La flecha hacia `PORT` agrupa puertos diferentes, no representa un objeto global único compartido por todos los módulos.

El frontend también tiene una vista de módulos por capas, enlazada en la [arquitectura full-stack](../02-arquitectura-software/modulos-fullstack.md). Este diagrama C3 continúa ampliando **solo el contenedor backend**; las páginas del navegador se documentan en un módulo separado para no mezclarlas con componentes Node.

## Componentes y responsabilidades

| Componente | Ubicación | Responsabilidad |
|---|---|---|
| Entry / router / bootstrap | `api/index.mjs`, `server/app/` | Entrada única, selección de módulo y composición de dependencias. |
| Core | `server/core/` | Funciones comunes de identidad, cliente DB, errores y cuerpo HTTP. |
| Catálogo | `server/modules/catalog/` | Lectura/edición de especies y recintos; media WebP/audio. |
| Fotografías | `server/modules/photos/` | Reserva/subida, sanitización Sharp, decisiones de moderación y limpieza. |
| Documentos | `server/modules/documents/` | Formulario y PDF, recepción, permisos de eliminación. |
| Reclamaciones | `server/modules/claims/` | Validación, alta idempotente, búsqueda y reintento de correo. |
| Tarifas | `server/modules/tariffs/` | Autorización, validación y persistencia de overrides. |

## Descomposición de cada módulo

```mermaid
flowchart LR
    CTRL["presentation/<br/>controlador HTTP"] --> USE["application/<br/>caso de uso"]
    USE --> RULE["domain/<br/>reglas"]
    ADP["infrastructure/<br/>repositorio, adaptadores"] --> RULE
    ADP -. "Implementa el contrato" .-> USE
    COMP["index.mjs<br/>composición"] --> CTRL
    COMP --> USE
    COMP --> ADP
```

## Diferencias frente a la estructura anterior

Antes había varios archivos `api/*.mjs` con más lógica directa. Ahora solo existe `api/index.mjs` y las responsabilidades se distribuyen en carpetas por módulo y por capa. `tests/architecture.test.mjs` controla cruces entre capas y módulos.

**No son componentes internos del backend:** páginas React, Vite, Supabase PostgreSQL, Supabase Auth, Storage, Google OAuth ni Resend. Se relacionan con el backend, pero pertenecen a otros contenedores o sistemas.
