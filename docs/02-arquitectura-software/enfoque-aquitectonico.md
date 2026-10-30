# Enfoque arquitectónico · Clean Architecture

[Índice](../README.md) · [Estilo](estilo-arquitectonico.md) · [Diseño interno](../03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md)

## Enfoque elegido: Clean Architecture (pragmático)

En el **backend actual**, Clean Architecture organiza las responsabilidades de **cada módulo de negocio** en cuatro capas:

1. **Dominio (`domain/`):** reglas e invariantes independientes de React, HTTP y Supabase.
2. **Aplicación (`application/`):** casos de uso y coordinación mediante contratos/puertos.
3. **Infraestructura (`infrastructure/`):** adaptadores concretos Supabase, Sharp y correo.
4. **Presentación (`presentation/`):** controladores HTTP que traducen peticiones/respuestas y autorización.

No es solo una recomendación teórica: las carpetas y fábricas de módulos existen bajo `server/modules/`, y `server/app/bootstrap.mjs` compone sus dependencias.

## Aplicación del enfoque en frontend y backend

El enfoque de capas también se refleja en la **estructura del frontend**: `src/modules/<módulo>/presentation` contiene páginas/componentes, `application` ofrece hooks y acciones, `domain` agrupa tipos/reglas y `infrastructure` encapsula SDK, transformación de archivos o gateways. Existen reexportaciones de compatibilidad en `src/features/` para conservar los consumidores existentes.

**Diferencia de rigor:** el backend impone la inversión de dependencias mediante puertos y la prueba `tests/architecture.test.mjs`; en el frontend algunos stores heredados todavía mezclan estado React y acceso a Supabase. La división del código web está realizada por módulos y capas, pero no debe afirmarse una inversión de dependencias completa en esos stores. La prueba `tests/frontend-module-boundaries.test.mjs` protege sus límites iniciales.

[Vista full-stack modular por capas](modulos-fullstack.md).

## Diagrama de capas y dependencias

```mermaid
flowchart TB
    HTTP["Presentación<br/>controller HTTP"] --> UC["Aplicación<br/>casos de uso"]
    UC --> DOM["Dominio<br/>reglas puras"]
    INF["Infraestructura<br/>repositorios y adaptadores"] --> DOM
    INF -. "Implementa los puertos usados" .-> UC
    COMP["Composition root<br/>module/index.mjs + bootstrap"] --> HTTP
    COMP --> UC
    COMP --> INF
    INF --> SQL[("Supabase PostgreSQL / Storage")]
    INF -. "Opcional" .-> EMAIL["Resend"]
```

**Advertencia de lectura:** las flechas desde el adaptador a aplicación/dominio representan **dependencias de implementación** y composición. En tiempo de ejecución, el caso de uso *invoca* el repositorio recibido, pero no necesita importar su módulo Supabase. El bootstrap está en la capa externa y conoce ambas implementaciones.

## ¿Por qué se eligió Clean Architecture para La Totorilla?

**1. Reglas que deben permanecer confiables.** Validar especies y recintos, comprobar estados de fotos, evitar reclamaciones duplicadas y proteger escrituras de tarifas no debe depender de lo que dibuje la UI.

**2. Independencia de la persistencia en la lógica central.** `createCatalog({ repository, images, newId })` y `createPhotos({ repository, membership, images, newId, now })` reciben dependencias. Los casos de uso no tienen que crear clientes Supabase ni saber la tabla concreta.

**3. Pruebas más precisas.** Es posible probar reglas y flujos con dobles de repositorio sin tener que conectarse a servicios remotos. `tests/architecture.test.mjs` inspecciona imports y rechaza dependencias prohibidas.

**4. Evolución localizada.** Un cambio de formato de imagen o en políticas SQL puede tratarse en adaptadores/controles sin reescribir las reglas del dominio, siempre que se conserve el contrato interno.

**5. Integración ordenada dentro de un monolito.** Los cinco módulos comparten un despliegue, pero no deberían acceder de forma arbitraria a las carpetas internas de los demás. Las colaboraciones se ofrecen por `index.mjs`.

## Ejemplo real: cambiar catálogo

| Etapa | Archivo | Acción |
|---|---|---|
| HTTP | `catalog/presentation/catalog.mjs` | Lee JSON, verifica administrador, traduce errores. |
| Caso de uso | `catalog/application/catalog.mjs` | Invoca `catalogChange` y el contrato de repositorio. |
| Dominio | `catalog/domain/change.mjs` | Valida acción, versión y registro usando reglas compartidas. |
| Adaptador | `catalog/infrastructure/repository.mjs` | Llama a RPC `zoo_catalog_change` y `zoo_catalog_read`. |
| Composición | `catalog/index.mjs` y `bootstrap.mjs` | Conecta controlador, caso de uso y repositorio. |

## ¿Qué parte sigue siendo pragmática y no estricta?

- El frontend no está reorganizado universalmente en estas cuatro capas: sus hooks/stores conocen React o Supabase; esto no invalida la arquitectura del **backend**.
- Algunos controladores interactúan con `core/auth` y `core/http`, como corresponde al borde HTTP, y la autorización final depende también de PostgreSQL/RLS.
- El código utiliza fábricas de funciones en JavaScript ESM, no clases e interfaces TypeScript impuestas artificialmente.
- Compartir la misma base relacional requiere disciplina de esquemas y permisos: el enfoque no produce automáticamente aislamiento de datos por módulo.

**Conclusión:** se eligió Clean Architecture porque el valor del proyecto reside en reglas de negocio verificables y en procesos con privacidad/integridad, y porque hace posible ampliar funcionalidades sin mezclar esas reglas con herramientas externas.
