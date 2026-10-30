# Enfoque arquitectónico · Clean Architecture

[Índice](../README.md) · [Estilo en tres capas](estilo-arquitectonico.md) · [Diseño interno](../03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md)

## Elección y relación con el estilo

**Clean Architecture (Arquitectura Limpia)** define la **dirección de las dependencias del código**, no un cuarto nivel añadido al estilo de tres capas. El estilo explica **presentación → negocio → datos**; en el enfoque, el negocio se descompone en **aplicación (casos de uso) y dominio (reglas)**, mientras que la infraestructura implementa contratos externos.

| Enfoque interno | Función en La Totorilla | Relación con las tres capas del estilo |
|---|---|---|
| **Presentación** | Páginas React, formularios, controladores HTTP. | Capa 1 · Presentación. |
| **Aplicación** | Consultar/escribir catálogo, moderar fotos, recibir PDF, registrar reclamación, actualizar tarifa. | Parte de capa 2 · Lógica de negocio. |
| **Dominio** | Reglas de especies/recintos, estados de fotos, validación, idempotencia y datos del zoológico. | Núcleo de capa 2 · Lógica de negocio. |
| **Infraestructura** | Repositorios Supabase, RPC, Storage, Sharp, correo opcional. | Capa 3 · Datos e integraciones. |

En el backend estos límites existen realmente en `server/modules/*/{presentation,application,domain,infrastructure}`. En `src/modules/` hay organización equivalente y adaptadores de compatibilidad; **no todos los stores del frontend están aislados completamente de Supabase**.

## Diagrama Clean Architecture · Dependencias hacia el núcleo

```mermaid
flowchart TB
   subgraph EXT["Capas externas · tecnología"]
     PRES["PRESENTACIÓN<br/>React, componentes y controladores HTTP"]
     INF["INFRAESTRUCTURA<br/>Repositorios y adaptadores Supabase / archivos"]
   end
   subgraph CENTER["Lógica central · independencia de frameworks"]
     APP["APLICACIÓN<br/>Casos de uso y contratos (puertos)"]
     DOM["DOMINIO<br/>Entidades, reglas e invariantes"]
   end
   PRES -->|"Depende de casos de uso"| APP
   APP -->|"Depende de reglas"| DOM
   INF -. "Implementa contratos"| APP
   INF -->|"Depende de modelos"| DOM
   ROOT["Composition root<br/>bootstrap.mjs + module/index.mjs"] -. "Construye y conecta" .-> PRES
   ROOT -. "Inyecta"| APP
   ROOT -. "Inyecta"| INF
   INF --> SQL[("PostgreSQL compartido<br/>RLS · RPC")]
   INF --> OBJ["Supabase Storage<br/>Archivos"]
   INF --> AUTH["Supabase Auth<br/>Sesión y permisos"]
   INF -. "Si está configurado" .-> MAIL["Resend<br/>Correo"]
   classDef core fill:#fff3ce,stroke:#d97706,color:#713f12
   class DOM core
```

**Atención:** las flechas muestran **dependencias estáticas**. En tiempo de ejecución el caso de uso llama al puerto de repositorio inyectado, aunque no importa directamente la implementación de Supabase. El cliente React y el backend Node son ejecutables distintos; el diagrama es lógico.

## ¿Por qué se eligió Clean Architecture en este proyecto?

1. **Proteger reglas del zoológico.** Los datos de especies y recintos, las transiciones de moderación y el registro de reclamaciones deben ser válidos independientemente de un componente React o de un endpoint.
2. **Evitar acoplamiento directo a Supabase.** Por ejemplo, `createCatalog({ repository, images, newId })` coordina casos de uso a través de puertos, sin instanciar un cliente del SDK.
3. **Facilitar las pruebas automatizadas.** `catalogChange`, `validateSpecies` y los casos de uso se pueden verificar con datos y dobles de repositorio, sin conexión real a PostgreSQL.
4. **Centralizar las decisiones de seguridad.** La presentación HTTP verifica identidad y autorización; dominio, aplicación y PostgreSQL refuerzan reglas y restricciones. Ningún botón oculto en React reemplaza esos controles.
5. **Permitir cambios de infraestructura.** Un ajuste en Storage, Sharp o los detalles de una RPC no debería obligar a rehacer cada pantalla o regla de dominio.
6. **Crear límites comprensibles por módulo.** Los cinco módulos comparten despliegue, pero los imports entre módulos se controlan por interfaces públicas.

## Ejemplo real · Guardar una especie

```mermaid
sequenceDiagram
  actor A as Administrador
  participant UI as FaunaManager React
  participant CTRL as catalogController (presentación)
  participant CASE as createCatalog.change (aplicación)
  participant RULE as catalogChange (dominio)
  participant REPO as catalogRepository (infraestructura)
  participant PG as PostgreSQL RPC
  A->>UI: Guardar ficha
  UI->>CTRL: POST /api/fauna + JWT
  CTRL->>CTRL: Verificar administrador y cuerpo
  CTRL->>CASE: change(body, actor)
  CASE->>RULE: catalogChange(body)
  RULE-->>CASE: Datos validados
  CASE->>REPO: change(change, actor)
  REPO->>PG: zoo_catalog_change
  PG-->>REPO: Éxito o conflicto de versión
  REPO-->>CASE: Confirmación
  CASE-->>CTRL: Catálogo recargado
  CTRL-->>UI: JSON / error HTTP
```

**En el código:** `server/modules/catalog/presentation/catalog.mjs`, `application/catalog.mjs`, `domain/change.mjs`, `infrastructure/repository.mjs` y `shared/fauna.mjs`.

## Límites reales

- Clean Architecture se aplica con **mayor rigor en el backend**, validado por `tests/architecture.test.mjs`.
- Parte del frontend mantiene fachadas `src/features/` y stores con responsabilidades mixtas para evitar regresiones; la prueba `tests/frontend-module-boundaries.test.mjs` solo protege límites iniciales, no certifica independencia absoluta.
- El diseño no exige herencia ni clases: usa fábricas de funciones y dependencias inyectadas.
- La dirección de dependencias es una **norma de diseño**; no debe confundirse con que toda petición recorra exactamente cuatro procesos.
- Vercel Analytics y Speed Insights son herramientas de observabilidad; no forman parte del dominio.

> **Para exponer:** «Elegimos Clean Architecture porque las reglas de especies, fotografías, documentos y reclamaciones deben permanecer separadas de React y Supabase. Los casos de uso coordinan la lógica, y los adaptadores implementan el acceso a datos, lo que facilita probar y modificar el proyecto sin acoplar el dominio a la tecnología».
