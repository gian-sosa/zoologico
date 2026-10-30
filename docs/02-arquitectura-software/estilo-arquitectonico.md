# Estilo arquitectónico · Monolito modular por capas

[Índice](../README.md) · [Vista global](arquitectura-inicial.md) · [Enfoque Clean Architecture](enfoque-aquitectonico.md)

## Estilo elegido y estado

El **backend actual** del Zoológico La Totorilla implementa un **monolito modular por capas**: un único punto de entrada desplegable (`api/index.mjs`), un router central (`server/app/router.mjs`) y una composición común (`server/app/bootstrap.mjs`) que integra cinco módulos internos de negocio (`catalog`, `photos`, `documents`, `claims` y `tariffs`).

**Monolito** describe la unidad de ejecución/despliegue lógico; **modular** describe los límites internos entre capacidades; **por capas** describe la distribución de responsabilidades dentro de cada módulo. **Cliente-servidor** sigue siendo la relación global entre SPA y servicios; **serverless** es la forma de alojamiento en Vercel. Pueden coexistir sin contradicción.

## Alcance de toda la aplicación

La **solución completa** mantiene una estructura modular alineada: el frontend agrupa vistas, reglas y contratos bajo `src/modules/<módulo>/`; el backend agrupa las mismas capacidades bajo `server/modules/<módulo>/`. El despliegue contiene la SPA estática y **una unidad backend monolítica**. React no se ejecuta dentro del proceso Node, por lo que «todo el proyecto es un único proceso» sería incorrecto; los módulos son organizativos a través de las capas de ambos runtimes.

[Diagrama del estilo modular para toda la aplicación](modulos-fullstack.md).

## Diagrama de estilo

```mermaid
flowchart LR
    U["Navegador web / móvil<br/>visitantes y personal"] --> FE["Frontend SPA<br/>React + TypeScript"]
    FE -->|"HTTPS /api/*"| MONO
    subgraph MONO["Backend monolítico modular · entrada única"]
      ENTRY["api/index.mjs<br/>router + bootstrap"] --> MOD["Módulos de negocio"]
      MOD --> CAT["Catálogo"]
      MOD --> PH["Fotos"]
      MOD --> DOC["Documentos"]
      MOD --> CL["Reclamaciones"]
      MOD --> TAR["Tarifas"]
      CAT & PH & DOC & CL & TAR --> CAP["Capas por módulo:<br/>presentación · aplicación<br/>dominio · infraestructura"]
    end
    CAP --> PG[("Una base PostgreSQL<br/>Supabase")]
    CAP --> STO["Storage<br/>3 buckets con políticas"]
    CAP --> AUTH["Supabase Auth"]
    CL -. "Si se configura" .-> MAIL["Resend"]
    FE -->|"Lecturas con SDK público + RLS"| PG
```

**Aclaración:** las cajas de módulos no son funciones desplegadas por separado. El diagrama simplifica las conexiones por claridad; cada adaptador llama solo a los recursos que su caso de uso necesita. La base de datos es **una** instancia relacional con varias tablas, no «BD de reclamos» y «BD de especies» independientes.

## ¿Por qué se eligió este estilo para el proyecto?

**1. Cohesión funcional.** El zoológico combina un catálogo administrable, recintos, fotografías, documentos, reclamaciones y tarifas. Cada proceso mantiene sus propias reglas, pero todos pertenecen al mismo producto y comparten capacidades transversales de identidad y persistencia.

**2. Menor complejidad operativa.** Un backend con una entrada facilita despliegues coordinados, configuración y diagnóstico frente a una red de microservicios; no exige brokers ni bases por servicio sin necesidad demostrada.

**3. Cambios localizados y escalabilidad razonable.** Las capas y los límites de módulo reducen los efectos de cambios. La ejecución serverless puede absorber parte de la variación de solicitudes, aunque la capacidad final depende de los límites de Vercel/Supabase y debe medirse; no se garantizan 500 concurrentes solo por adoptar el estilo.

**4. Compartición controlada de datos.** Un PostgreSQL centralizado con constraints, RLS y RPC permite mantener asociaciones especie–recinto y la integridad de reclamaciones y fotos sin introducir consistencia distribuida entre bases de distintos servicios.

**5. Adecuación académica y técnica.** La organización es visible y verificable en archivos y pruebas de arquitectura, facilitando justificar módulos, capas y relaciones en un modelo C4.

## Comparación con alternativas

| Alternativa | Por qué no es preferible aquí |
|---|---|
| **Monolito sin modularidad** | Multiplica acoplamientos; no aislaría las reglas de cada área del zoológico. |
| **Microservicios** | Requieren límites de despliegue y contratos remotos, observabilidad y recuperación distribuidas no justificadas actualmente. |
| **Solo SPA estática** | No permite procesar de forma confiable archivos no confiables ni proteger operaciones con secretos privados. |
| **Event-driven con broker** | No hay bus, colas ni consumidores permanentes implementados; sería complejidad adicional. |

## Qué demuestra el código y qué debe validarse

- `api/` contiene `index.mjs` como única entrada y `vercel.json` reescribe los endpoints a esa entrada.
- `server/modules/` contiene módulos con `domain`, `application`, `infrastructure`, `presentation`.
- `tests/architecture.test.mjs` comprueba rutas de importación, ausencia de ciclos y la entrada desplegable única.
- `tests/api-contract.test.mjs` comprueba métodos y cuerpos de error HTTP sin requerir proveedores reales.

**Pendiente de validación externa:** que el despliegue Vercel vigente use efectivamente esa versión, pase pruebas, tenga políticas/migraciones aplicadas y cumpla objetivos de calidad.

> **Frase para exposición:** «Elegimos un monolito modular por capas porque el backend reúne varias funcionalidades relacionadas en una sola aplicación desplegable, pero cada módulo tiene sus propias reglas y responsabilidades; así reducimos la complejidad de operación y mantenemos cambios localizados, utilizando PostgreSQL compartido y una entrada única.»
