# La Totorilla · Guía técnica

[Presentación del sistema](README.md) · [Arquitectura](#arquitectura-y-justificación) · [Ejecución local](#ejecutar-y-verificar) · [CI/CD](#cicd-y-publicación-protegida)

**Proyecto académico — Ingeniería de Sistemas, UNSCH · IS-488 Arquitectura de Software (2026-II)**<br>
**Ubicación:** Ayacucho, Perú · **Aplicación:** [Zoológico La Totorilla](https://www.zoototorilla.lat) · **Documentación:** [docs/README.md](docs/README.md)

### Retorno de Google en producción

En Supabase → Authentication → URL Configuration, configura **Site URL** como
`https://www.zoototorilla.lat` y autoriza en **Redirect URLs**:

- `https://www.zoototorilla.lat/administracion/panel`
- `https://zoototorilla.vercel.app/administracion/panel` (si se utiliza ese dominio alternativo).

El frontend envía el origen actual y la ruta del panel como `redirectTo`.
Autoriza también cualquier otra ruta administrativa utilizada como destino de
inicio de sesión, usando rutas exactas en producción.
Si ese destino no está permitido, el retorno puede terminar en la Site URL
predeterminada. El antiguo dominio `zoologico-totorilla.vercel.app` devuelve
`404 DEPLOYMENT_NOT_FOUND`: no debe usarse como Site URL ni como retorno.
Después de cambiar de dominio, verifica el acceso completo con Google; que la
portada cargue no comprueba la configuración de OAuth.

Plataforma web responsive para consultar especies y recintos, planificar visitas, conocer al equipo del zoológico y presentar documentos o reclamaciones. El personal autorizado administra fauna, recintos, tarifas, perfiles de trabajadores y bandejas de atención.

> **Arquitectura implementada en el código:** backend **monolítico modular por capas**, con una única entrada HTTP y cinco módulos de negocio; enfoque **Clean Architecture pragmático** en el servidor; frontend SPA React y **Supabase** como plataforma administrada. La estructura de código no equivale a una certificación del despliegue ni a pruebas de carga ejecutadas.

## Contenido

- [Funciones principales](#funciones-principales)
- [Arquitectura y justificación](#arquitectura-y-justificación)
- [Módulos y capas](#módulos-y-capas)
- [Tecnologías y persistencia](#tecnologías-y-persistencia)
- [API pública del backend](#api-pública-del-backend)
- [Ejecutar y verificar](#ejecutar-y-verificar)
- [Seguridad y límites](#seguridad-y-límites)
- [Documentación detallada](#documentación-detallada)

## Funciones principales

| Área | Capacidades respaldadas por código | Condiciones |
|---|---|---|
| Información y visita | Horarios, ubicación, tarifas de entradas y estacionamiento; croquis interactivo y búsqueda de recintos. | No hay compra, reserva ni cobro electrónico. |
| Fauna y educación | Fichas por `/fauna/:slug`, información, audio y actividades educativas disponibles; semilla de 57 fichas y 57 recintos. | El catálogo administrado puede cambiar; recursos e identificaciones se documentan sin inventar precisión taxonómica. |
| Catálogo administrable | Lectura y CRUD de especies/recintos, estado de visita, publicación, medios WebP/audio, versionado y auditoría SQL. | Requiere base configurada y administrador autorizado. |
| Nosotros | Fotos, nombres, ocupaciones y biografías del equipo; alta, edición y eliminación desde el panel. | Lectura pública y edición exclusiva de administradores. |
| Mesa de Partes | Registro de solicitudes, PDF opcional, bandeja privada y eliminación autorizada. | Sesión y configuración de Supabase. |
| Libro de Reclamaciones | Registro idempotente, hoja imprimible y bandeja autorizada. | Alta condicionada a datos del proveedor y correo configurados. |
| Administración y personal | Google/Supabase, membresía jerárquica, invitaciones y revocación; tarifas, catálogo, equipo y bandejas. | General y administrador gestionan según nivel; colaborador solo tiene bienvenida/cierre de sesión. Un correo institucional **no** concede privilegios automáticamente. |
| Acceso por QR | URLs públicas de fichas aptas como destino de códigos QR. | La generación/instalación de códigos para **todas** las especies no está acreditada por el código. |

## Arquitectura y justificación

### Estilo: monolito modular por capas

El backend cuenta con **una entrada desplegable**, `api/index.mjs`, que importa `server/app/bootstrap.mjs`. El bootstrap compone módulos de negocio dentro de un mismo código de aplicación y `server/app/router.mjs` dirige las peticiones. `vercel.json` conserva las rutas `/api/*` mediante reescrituras hacia esa entrada.

Se eligió **monolito modular por capas** porque el zoológico necesita varios procesos de negocio relacionados, un equipo y despliegue manejables, reglas de autorización compartidas y una base PostgreSQL común. Permite añadir funciones o cambiar una regla dentro de un módulo sin operar una red de microservicios. La organización del backend no exige una base por módulo ni un servidor dedicado permanente: el proceso puede ejecutarse como función serverless.

### Enfoque: Clean Architecture (implementación pragmática)

Cada módulo del backend separa **presentación HTTP**, **aplicación/casos de uso**, **dominio/reglas** e **infraestructura/adaptadores Supabase**. El bootstrap inyecta repositorios, identidad, reloj y procesadores; las reglas de dominio no importan el SDK de Supabase. Se eligió este enfoque por la necesidad de validar datos y permisos, probar reglas sin servicios externos y sustituir detalles de integración sin reescribir casos de uso.

**Límite:** no todas las lecturas del frontend atraviesan el backend: hay consultas directas mediante el SDK público de Supabase protegidas por políticas RLS. Esto no contradice la modularidad del **backend**, pero impide describir el sistema completo como una cadena rígida de cuatro capas.

```mermaid
flowchart LR
    U["Visitantes y administradores<br/>Navegador / móvil"] --> SPA["SPA React + TypeScript<br/>Vite · Tailwind · React Router"]
    SPA -->|"HTTPS /api/*"| API["Monolito modular<br/>api/index.mjs + router"]
    subgraph MOD["Módulos del backend"]
      CAT["Catálogo"]
      DOC["Documentos"]
      CL["Reclamaciones"]
      TAR["Tarifas"]
      STAFF["Personal y accesos"]
    end
    API --> CAT
    API --> DOC
    API --> CL
    API --> TAR
    API --> STAFF
    MOD --> DB[("Supabase PostgreSQL<br/>RLS · RPC")]
    MOD --> ST["Supabase Storage<br/>fotos · PDF · multimedia"]
    MOD --> AU["Supabase Auth"]
    CL -. "Si está configurado" .-> MAIL["Resend"]
    SPA -->|"Consultas y gestión de Nosotros con SDK público + RLS"| DB
    SPA -->|"Fotos del personal + RLS"| ST
    SPA -->|"Sesiones OAuth / anónimas"| AU
```

**Lectura del diagrama:** las cajas son **módulos de un mismo backend**, no microservicios; PostgreSQL es **una base compartida**. Vercel hospeda frontend y entrada backend; Supabase es un proveedor externo.

## Modularidad de la aplicación completa

La aplicación está organizada **de extremo a extremo por capacidades de negocio**. Las vistas React se han ubicado en `src/modules/<modulo>/presentation/` y sus interfaces de aplicación, dominio e infraestructura en las carpetas homónimas. Los módulos del backend permanecen bajo `server/modules/<modulo>/`, con Clean Architecture e inyección de dependencias. **Son módulos lógicos de una sola solución**, no microservicios ni despliegues separados.

Se eliminaron las fachadas raíz de módulos y los componentes históricos sin consumidores que solo reexportaban vistas. Se mantienen algunos stores/hooks en `src/features/` y sus entradas de transición: no se ha completado esa migración. La separación más estricta está en el backend.

### Reglas simples para mantener la estructura

- **Un módulo por capacidad**, no un servicio desplegable por carpeta.
- **Dominio:** reglas puras; **aplicación:** operaciones de negocio; **infraestructura:** SDK, HTTP y persistencia; **presentación:** interacción y respuesta.
- No crear capas vacías, un `index.ts` por carpeta ni interfaces para cada función. Importar archivos concretos; extraer un contrato cuando permita aislar un caso de uso real.
- Los `server/modules/*/index.mjs` sí tienen una función: conectan repositorios, casos de uso y controladores. No son fachadas de reexportación.
- En personal, `application/staff.mjs` recibe un repositorio; no conoce HTTP ni Supabase. El repositorio traduce errores SQL y conserva la operación transaccional `manage_staff`.
- En Nosotros, `application/team.ts` coordina guardado y limpieza de fotos mediante un repositorio inyectado; el componente conserva únicamente estado e interacción. `useTeam.ts` conecta esa operación con el store y React.
- Los hooks React son adaptadores pragmáticos: pueden conectar la aplicación con infraestructura. No se presenta todo el frontend como Clean Architecture estricta.
- Mantener rutas y contratos de API; ejecutar las pruebas de arquitectura, casos de uso y navegador al mover responsabilidades.

## Módulos y capas

```text
api/
  index.mjs                      # única entrada del backend
server/
  app/
    bootstrap.mjs                # composición/inyección de dependencias
    router.mjs                   # despachador de endpoints
  core/
    auth/ database/ errors/ http/
  modules/
    catalog/
    documents/
    claims/
    tariffs/
    staff/
      (cada módulo: domain/, application/, infrastructure/, presentation/, index.mjs)
  vite-api.mjs                   # adapta el mismo backend a Vite en desarrollo
src/
  app/ pages/ components/ features/ shared/
  modules/
    catalog/ documents/ claims/ tariffs/ auth/
    staff/                        # hook, cliente HTTP y vista
    team/                         # perfiles, casos de uso, store y vistas
shared/
  fauna.mjs claims.mjs           # reglas puras reutilizadas entre entornos
supabase/
  migrations/ tests/
tests/
```

| Capa interna | Responsabilidad | Ejemplo |
|---|---|---|
| `domain` | Validaciones y decisiones puras. | `server/modules/staff/domain/hierarchy.mjs` |
| `application` | Casos de uso y orquestación por contratos. | `server/modules/catalog/application/catalog.mjs` |
| `infrastructure` | Persistencia y servicios concretos. | `server/modules/tariffs/infrastructure/repository.mjs` |
| `presentation` | Métodos HTTP, payloads, estado y errores. | `server/modules/documents/presentation/controller.mjs` |

Las dependencias se componen en `server/app/bootstrap.mjs`. El test `tests/architecture.test.mjs` comprueba aislamiento entre capas, cruces por interfaces públicas y ausencia de ciclos en el grafo de imports de ejecución.

## Tecnologías y persistencia

| Nivel | Tecnología |
|---|---|
| Frontend | HTML, CSS, JavaScript/TypeScript, React 19, React Router 7, Vite 8, Tailwind CSS 4 |
| Backend | Node.js (módulos ESM), endpoints serverless, Sharp |
| BaaS | Supabase JS SDK, Supabase Auth, PostgreSQL, Storage, RPC y RLS |
| Despliegue y métricas | Configuración Vercel, Vercel Analytics, Speed Insights |
| Desarrollo y calidad | Git/GitHub, Oxlint, TypeScript, Node Test Runner y pruebas SQL |

**Persistencia relacional compartida:** el esquema contiene, entre otras, `zoo_species`, `zoo_enclosures`, `zoo_species_enclosures`, `nosotros`, `discount_requests` (nombre histórico de Mesa de Partes), `consumer_claims`, `tariff_overrides` y `photo_admins`; también existe control privado de cuotas. **Storage:** buckets `species-media`, `nosotros` y `request-documents`, con políticas distintas.

**Nosotros:** `/nosotros` presenta las fotos, nombres, ocupaciones y biografías del personal. El módulo `src/modules/team/` administra los perfiles mediante Data API y Storage con RLS; solo los administradores pueden crear, editar y eliminar. Sustituye al antiguo Blog.

**Integraciones condicionadas:** Resend tiene código de envío de copias, pero no debe afirmarse que opera sin credenciales y configuración legal. La presencia de `wrangler` en scripts/dependencias no prueba un despliegue Cloudflare en producción; Redis no forma parte del backend implementado.

## API pública del backend

Todas estas rutas llegan a `api/index.mjs` por el enrutador y las reescrituras configuradas:

| Ruta | Métodos | Responsabilidad |
|---|---|---|
| `/api/fauna` | GET, POST | Catálogo público/administrativo y cambios de fauna. |
| `/api/fauna-media` | POST | Subida autorizada de medios de especies. |
| `/api/documents` | POST, DELETE | Registro de documentos y borrado autorizado. |
| `/api/claims` | GET, POST | Estado/configuración del libro y registro idempotente. |
| `/api/tariffs` | POST | Modificación/restablecimiento autorizado de tarifas. |
| `/api/staff` | GET, POST, DELETE | Listar personal inferior, invitar y revocar con jerarquía y auditoría. |
| `/api/staff-access` | POST | Consultar acceso actual o activar invitación con identidad verificada. |

Hay **lecturas públicas y de bandejas** que siguen utilizando directamente Supabase Data API con RLS; no se deben confundir con endpoints propios.

## Ejecutar y verificar

Se requiere Node.js compatible con las versiones declaradas y dependencias instaladas con npm.

```bash
npm install
npm run dev
```

Para comprobar calidad y compatibilidad:

```bash
npm run lint
npm run build
npm test
npm run test:architecture
npm run test:api
npm run test:team
npm run test:animals
```

Para verificar los flujos de interfaz en un navegador real:

```bash
npx playwright install chromium
npm run test:browser
```

El script inicia y cierra Vite automáticamente, simula los servicios y comprueba tarifas, perfiles del equipo, recuperación de errores, formularios y navegación por teclado a 320, 390, 768 y 1440 px. `node scripts/verify-team-browser.mjs` comprueba además el alta, edición, fotos y eliminación de trabajadores. No realiza escrituras remotas. Puede usar un Chrome ya instalado mediante `PLAYWRIGHT_CHANNEL=chrome`; `TEST_SCREENSHOT_DIR` permite guardar capturas y `TEST_BASE_URL` reutilizar un Vite local. CI ejecuta estas verificaciones en pull requests, pushes a `main` y ejecuciones manuales.

Para comprobar build, lint, pruebas y navegador antes de subir cambios:

```bash
npx playwright install chromium
npm run check
```

En CI, un fallo de navegador conserva en el artefacto `ci-screenshots` la captura
`failure-*.png`, el árbol accesible `failure-*.aria.txt`, el diagnóstico
`failure.json` y la traza `failure-*-trace.zip` antes de cerrar el navegador.
La traza se abre con `npx playwright show-trace <archivo.zip>`. Son pruebas con
datos simulados; no deben utilizarse estas capturas para registrar sesiones reales.
El workflow imprime el commit validado: repetir una ejecución antigua no prueba
el último commit. Las acciones de tarifas usan identificadores de prueba estables
para que un cambio de texto no rompa su localización; se siguen verificando sus
estados, validación y escrituras. Los cambios funcionales sí requieren actualizar
las pruebas correspondientes.

### CI/CD y publicación protegida

Vercel tiene configurado el Deployment Check **`GitHub CI: validate`**: exige
el job `validate` del mismo commit antes de asignar producción a los dominios.
No cambiar ese nombre sin actualizar el check remoto.
Las acciones están fijadas por SHA y el workflow usa permisos de lectura,
sin claves de Supabase ni tokens Vercel.

El workflow `production-smoke.yml` comprueba, tras un evento exitoso de
producción de Vercel, la portada, la revisión de API (`X-Release-Sha`), el
catálogo y la disponibilidad declarada del libro. Guarda un informe como
artefacto. No realiza escrituras, carga ni rollback automático.

Los cambios locales de workflow y smoke **requieren commit/push para ejecutarse
remotamente**. El bloqueo remoto ya está configurado; una configuración no
sustituye la evidencia de un despliegue completo posterior.
La protección de `main` está limitada por el plan actual de GitHub para este
repositorio privado. Los previews carecen de las claves privadas del backend:
no se presentan como E2E real ni se les copian secretos productivos.

[Flujo, evidencia, límites y reversión](docs/mejoras-calidad.md#cicd-publicación-y-evidencia-para-la-exposición).

Para obtener la versión estática compilada: `npm run preview`. **La vista previa estática no sustituye la ejecución de las API privadas.**

Variables utilizadas según el flujo, sin publicar valores:

- Cliente: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y dominio institucional opcional `VITE_ADMIN_EMAIL_DOMAIN`.
- Servidor: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
- Reclamaciones/correo, si se habilita el servicio: `CLAIMS_PROVIDER_NAME`, `CLAIMS_PROVIDER_RUC`, `CLAIMS_PROVIDER_ADDRESS`, `CLAIMS_PRIVACY_EMAIL`, `CLAIMS_PRIVACY_NOTICE`, `RESEND_API_KEY` y `CLAIMS_EMAIL_FROM`.

La ejecución de los scripts de prueba no supone automáticamente que exista conectividad a Supabase real ni entrega de correo; deben validarse por separado en un entorno autorizado.

## Seguridad y límites

- Autorización administrativa por identidad **y** membresía explícita en `photo_admins`; protección HTTP, políticas RLS y grants SQL.
- La `SUPABASE_SERVICE_ROLE_KEY` nunca debe enviarse al navegador; el backend debe comprobar permisos antes de emplear accesos privilegiados.
- Medios de fauna recodificados con Sharp; fotos de Nosotros optimizadas en cliente y protegidas por RLS. No existe moderación de fotos de visitantes. Los PDF se validan como formato, **no** mediante antivirus.
- PostgreSQL y Storage no comparten una transacción distribuida: se usan estados intermedios y scripts de recuperación, que requieren ejecución/seguimiento operativo.
- La arquitectura y las pruebas de contrato no certifican uptime, escalabilidad de 500 usuarios ni entrega efectiva de Resend sin mediciones específicas.

## Documentación detallada

La documentación está organizada en **cuatro áreas**, con diagramas **Mermaid renderizables en GitHub**:

1. [Análisis del sistema: actores, HU, RF, atributos, restricciones y ADR](docs/01-analisis-de-sistema/01-actores.md).
2. [Estilo, enfoque y componentes arquitectónicos](docs/02-arquitectura-software/arquitectura-inicial.md).
3. [Diseño interno, patrones y principios](docs/03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md).
4. [Modelo C4: contexto, contenedores, componentes y código](docs/04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md).

[Índice completo de la documentación](docs/README.md) · [Persistencia, permisos y límites operativos](BD.md).

**SDD demostrable sin archivos adicionales:** la
[especificación funcional](docs/01-analisis-de-sistema/03-requisitos-funcionales.md)
contiene aceptación observable, trazabilidad a código/prueba y una demostración
reproducible con tarifas. Se reconstruye la línea base actual sin afirmar que
todos los documentos precedieran al código. Para cambios nuevos, RF/aceptación,
implementación y prueba se revisan juntos. Los diagramas vigentes son los
Mermaid de los documentos; las láminas antiguas de `docs/img/` son históricas.

[Mejoras de fiabilidad y experiencia de uso, con alcance de verificación](docs/mejoras-calidad.md).
