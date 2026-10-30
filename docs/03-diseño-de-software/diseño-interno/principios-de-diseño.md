# Principios de diseño y SOLID en el proyecto

[Índice](../../README.md) · [Módulos](diseño-interno-de-modulos.md) · [Patrones](patrones-de-diseño.md)

## Evaluación fundamentada

| Principio | Implementación actual | Límite |
|---|---|---|
| **SRP · responsabilidad única** | Domain, application, infrastructure y presentation se reparten reglas, coordinación, persistencia y HTTP. | Algunas páginas del panel siguen siendo extensas. |
| **OCP · abierto/cerrado** | Los casos de uso aceptan repositorios/procesadores inyectados; se pueden adaptar detalles manteniendo contratos. | Nuevas reglas de negocio pueden requerir editar el caso de uso. |
| **LSP · sustitución** | Los puertos estructurales pueden implementarse con dobles equivalentes en tests. | No hay jerarquías de herencia de dominio; no afirmar sustitución entre proveedores no implementados. |
| **ISP · segregación de interfaces** | Cada caso de uso pide un contrato pequeño: `read/change/upload`, `reserve/confirm`, `save/reset`, etc. | Los contratos son objetos funcionales de JS, no interfaces TypeScript en tiempo de ejecución. |
| **DIP · inversión de dependencias** | `createCatalog` recibe `repository` e `images`; `createTariffs` recibe un repositorio. | El composition root conoce infraestructura por necesidad; el frontend puede depender del SDK público de Supabase. |

SOLID se aplica como guía para **funciones y colaboraciones**, no como requisito de introducir clases.

## Principios complementarios

| Principio | Evidencia |
|---|---|
| **Alta cohesión** | Cinco módulos de negocio, cada uno con dominio y operación propios. |
| **Bajo acoplamiento** | Importaciones cruzadas solo por interfaz pública de módulo; prueba automatizada. |
| **Separation of Concerns** | HTTP, reglas, casos de uso y persistencia separadas. |
| **DRY con criterio** | Validaciones compartidas de fauna/reclamos y `core` común. |
| **Composición sobre herencia** | `bootstrap.mjs` + fábricas de funciones ESM. |
| **Defensa en profundidad** | Token, membresía, validación, límites, permisos SQL/RLS. |
| **KISS / YAGNI** | Un backend modular y PostgreSQL compartido, sin brokers ni servicios adicionales no justificados. |

## Dirección de dependencias

```mermaid
flowchart TB
    P["Presentación HTTP"] --> A["Aplicación · casos de uso"]
    A --> D["Dominio · reglas puras"]
    I["Infraestructura · adaptadores"] --> A
    I --> D
    ROOT["Bootstrap externo"] --> P
    ROOT --> I
    ROOT --> A
```

El diagrama representa **dependencias del código**, no un pipeline de solicitudes que deba pasar físicamente por cada caja. En ejecución, la aplicación llama al contrato de repositorio implementado en infraestructura.

## Pruebas de reglas arquitectónicas

`tests/architecture.test.mjs` comprueba que:

1. El dominio no importa componentes externos ni llama `fetch` o `process.env`.
2. La capa de aplicación no importa repositorios concretos ni controladores.
3. Presentación e infraestructura no se importan mutuamente.
4. Los módulos no acceden a detalles internos de otros módulos.
5. El grafo de importaciones de ejecución no contenga ciclos.
6. El navegador no importe código del servidor ni secretos privados.
7. `api/` contenga un único punto de entrada y Vite use el mismo bootstrap.

Ejecutar `npm run test:architecture` y `npm run test:api` tras modificaciones; la existencia de scripts no prueba que sus resultados hayan pasado.

## Riesgos de diseño reconocidos

- Un monolito modular mantiene **unidades de despliegue acopladas**: una falla del backend puede afectar varios módulos; no prometer aislamiento de procesos.
- La base de datos compartida exige mantener límites de acceso por módulo y controles SQL.
- SQL y Storage no son transaccionales como un único recurso; requieren recuperación.
- Las consultas SDK directas del navegador siguen condicionadas por políticas RLS.
- Las metas de escalabilidad y disponibilidad requieren pruebas y seguimiento externo.
