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
    subgraph UI["Presentación en navegador"]
        P["Páginas generales y vistas modulares React"]
    end
    subgraph BE["Backend: una unidad Node"]
        H["Presentación HTTP"]
        B["Negocio: catálogo, documentos, reclamos, tarifas, personal"]
        R["Datos: repositorios y adaptadores"]
        H --> B --> R
    end
    P -->|HTTPS| H
    P --> T["Nosotros: caso de uso frontend y store"]
    T -->|SDK público bajo RLS| PG[("Una PostgreSQL compartida")]
    T --> ST["Storage"]
    P -->|Otras consultas bajo RLS| PG
    R --> PG
    R --> ST
```

El diagrama muestra **ejecución y responsabilidades**. Las dependencias estáticas
del enfoque Clean apuntan al núcleo, aunque el caso de uso invoque un repositorio
recibido por parámetro.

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
