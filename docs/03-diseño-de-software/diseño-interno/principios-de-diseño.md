# Principios de diseño · SOLID, capas y modularidad

[Índice](../../README.md) · [Diseño interno](diseño-interno-de-modulos.md) · [Patrones](patrones-de-diseño.md)

## 1. Objetivo y alcance

Evaluar el diseño actual de React/TypeScript y del backend Node MJS a partir de sus responsabilidades y dependencias. SOLID no obliga a usar clases y no debe presentarse como una certificación binaria. El monolito modular aplica separación por capas e inyección funcional; el frontend y los adaptadores siguen acoplados a tecnologías concretas donde corresponde.

## 2. Evaluación de SOLID

| Principio | Evidencia real | Beneficio | Límite / deuda técnica |
|---|---|---|---|
| **S — Responsabilidad única** | En fotografías, `photoDecision` decide; `createPhotos` coordina; `photosRepository` persiste; `photosController` traduce HTTP; `sanitizeWebp` procesa el archivo. | Cambiar transporte o procesamiento sin reunir todas las preocupaciones en un endpoint. | Los repositorios de fotos/documentos agrupan tabla y Storage por flujo; el panel React sigue concentrando coordinación visual de varias funciones. |
| **O — Abierto/cerrado** | `createCatalog` recibe repositorio/procesador; `createClaims` recibe repositorio/hash/constancia. | Probar o adaptar una dependencia sin reescribir el caso de uso si se conserva su contrato. | Añadir una ruta requiere registrarla; un nuevo estado o regla requiere cambiar dominio y pruebas. No existe extensibilidad universal por plugins. |
| **L — Sustitución** | Los casos de uso se ejercitan con repositorios y servicios de prueba en `tests/module-use-cases.test.mjs`. | Permite comprobar que el consumidor trabaja con las capacidades esperadas, sin infraestructura real. | No hay jerarquía de clases relevante ni interfaces compiladas para los puertos MJS. Las pruebas de sustitución no demuestran equivalencia de cualquier proveedor futuro. |
| **I — Segregación de interfaces** | Cada caso de uso recibe capacidades acotadas: por ejemplo, reclamaciones recibe `insert`, `findSubmission`, `pending` y envío de constancia. | Evita entregar el cliente Supabase completo a la aplicación. | Los contratos son estructurales/documentados y algunos agrupan lectura, escritura y recuperación. Los tipos frontend no reemplazan validación en ejecución. |
| **D — Inversión de dependencias** | Aplicación no importa infraestructura; cada `index.mjs` conecta puertos y adaptadores; `bootstrap.mjs` compone módulos. | Aislar reglas de HTTP/SDK y probar coordinación con sustitutos. | Parte de la aplicación reconoce códigos PostgreSQL; las lecturas frontend conservan SDK y RLS. No se afirma independencia total del proveedor en todo el sistema. |

**Conclusión:** la inversión de dependencias ya está implementada en los casos de uso del backend, no solo propuesta. La separación es pragmática: no exige entidades de clase, un ORM, un contenedor de DI ni repositorios genéricos.

## 3. Reglas de dependencia y límites de módulo

[Raíz de composición](../../../server/app/bootstrap.mjs) · [Pruebas arquitectónicas](../../../tests/architecture.test.mjs)

| Unidad | Dependencias admitidas / responsabilidad | Dependencia que debe evitarse |
|---|---|---|
| Dominio | Reglas del propio dominio y reglas puras de `shared/`. | HTTP, React, SDK, acceso a variables de entorno o infraestructura. |
| Aplicación | Dominio, errores semánticos y capacidades recibidas por parámetro. | Importar repositorios concretos, identidad Supabase o utilidades HTTP. |
| Infraestructura | Implementar operaciones para los puertos y usar SDK/procesadores. | Importar presentación o construir respuestas HTTP. |
| Presentación | Validar contratos de transporte y delegar casos de uso. | Consultar tablas o Storage directamente. |
| Interfaz pública `index.mjs` | Composición del módulo y exposición de capacidades. | Importar internos de otro módulo. |
| `server/app/` | Conectar interfaces públicas y registrar rutas. | Acoplar el router a detalles internos de persistencia. |
| Frontend | Servicios de acceso, cliente público, HTTP y tipos compartidos. | Importar código de servidor o claves privadas. |

Las flechas de importación no representan el recorrido de ejecución. Un caso de uso puede invocar un repositorio recibido sin importar su implementación. La reutilización del procesador de fotografías en catálogo se conecta mediante `photoImages`, expuesto públicamente e inyectado por la composición.

## 4. Principios prácticos del proyecto

| Principio | Aplicación actual | Cómo comprobarlo |
|---|---|---|
| Alta cohesión | Cada módulo backend reúne su dominio, casos de uso, adaptadores y controladores. | Un cambio de regla debe localizarse en el módulo correspondiente, no en `api/index.mjs`. |
| Bajo acoplamiento | Módulos consumidos mediante `index.mjs`; el núcleo común no depende de módulos de negocio. | Revisar imports y ejecutar pruebas arquitectónicas. |
| DRY con criterio | `shared/fauna.mjs`, `shared/claims.mjs`, `readBody`, identidad y `dataOrThrow`. | Compartir semántica realmente común sin borrar diferencias de validación o permisos. |
| KISS / YAGNI | Factorías y puertos funcionales, un router y una base existente. | Justificar cada interfaz, clase, servicio o dependencia antes de añadirla. |
| Composición sobre herencia | Páginas con hooks/componentes; módulos con dependencias explícitas. | No crear una clase base para cada especie o repositorio. |
| Mínimo privilegio | Cliente público bajo RLS; secretos solo en servidor; tarifas escriben con JWT del actor. | Revisar imports, variables y contexto Authorization de persistencia. |
| Defensa en profundidad | Validación de UX, validación confiable, Sharp/firma PDF y restricciones SQL. | Enviar directamente payloads y archivos inválidos; no confiar en controles del formulario. |
| Fallar de forma segura | Falta de configuración o autorización produce rechazo, no una escritura optimista. | Pruebas negativas y comprobación de ausencia de efectos externos. |
| Consistencia explícita | Catálogo transaccional, cambios optimistas de fotos, reservas antes de Storage e idempotencia de hojas. | Probar conflictos y fallos parciales, no solo el camino exitoso. |
| Información veraz | `pending` no significa publicado; `received` no significa aprobado; correo `sent` no significa entregado. | Contrastar mensajes, campos y resultado de cada operación. |

## 5. Seguridad: preservar diferencias, no inventar uniformidad

La identidad compartida comprueba el token con `getUser` y consulta membresía en `photo_admins`. Sin embargo, **autenticación compartida no significa autorización idéntica**:

- Catálogo administrativo y medios exigen sesión no anónima, dominio institucional configurado y membresía.
- La moderación fotográfica exige membresía y usuario no anónimo; la solicitud de retirada pertenece al propietario.
- Las altas de fotos y documentos admiten sesiones anónimas verificadas.
- La eliminación documental y los cambios de tarifas comprueban membresía, sin añadir los filtros explícitos de dominio y anonimato del catálogo. Tarifas conserva además RLS en la escritura con el JWT del actor.
- Registrar reclamaciones no exige sesión, pero sí configuración habilitada y validación del contenido.

Las comprobaciones del panel no sustituyen las del servidor ni las políticas SQL. Tampoco se debe asumir que `service_role` queda protegido por RLS: los flujos privilegiados requieren autorización confiable antes de efectuar sus operaciones. Cualquier cambio de política debe tratarse como cambio funcional y de seguridad, con pruebas propias.

## 6. Ejemplos de cambio y localización esperada

| Cambio | Localización principal | Revisiones necesarias / práctica no aceptable |
|---|---|---|
| Editar una ficha o recinto existente | CMS y `POST /api/fauna`. | No editar la semilla para simular un cambio persistente del catálogo. |
| Cambiar una regla de publicación o coordenadas | `shared/fauna.mjs`, dominio de catálogo y, si corresponde, SQL. | Mantener contrato y restricciones; no validar únicamente en el editor React. |
| Ajustar el precio vigente | API de tarifas; tipos base solo para valores por defecto. | Preservar RLS, cero explícito y caché ante fallo; no restaurar escrituras SDK en el navegador. |
| Cambiar el máximo de una foto | Preparación cliente, dominio/controlador, adaptador de imagen y límites SQL/Storage. | Alinear pruebas y mensajes; no cambiar solo `accept` del selector. |
| Modificar una regla de reclamación | `shared/claims.mjs` y pruebas de hoja/API. | Revisar contrato SQL e impacto en hash/idempotencia de reintentos. |
| Cambiar permisos administrativos | Identidad, políticas por caso de uso y RLS. | No conceder permisos modificando solo `AuthProvider` o un dominio de correo. |
| Sustituir el procesamiento de imágenes | Adaptador que satisface `images.sanitize`. | Mantener formato, tamaño, dimensiones y eliminación de metadatos; no asumir equivalencia solo por la firma. |
| Cambiar el proveedor de correo | Adaptador de constancias y composición de reclamaciones. | Conservar idempotencia, escape HTML y persistencia de la hoja aunque falle el envío. |

## 7. Deuda y límites visibles

| Hallazgo actual | Riesgo | Mejora propuesta, no implementada por esta documentación |
|---|---|---|
| Validación documental separada entre navegador y dominio backend. | Divergencia de límites o campos. | Evaluar reglas puras compartidas conservando mensajes y contratos existentes. |
| Códigos `P0001` y `23505` reconocidos por aplicación. | Acoplamiento residual a la persistencia. | Traducir a errores semánticos desde adaptadores si se necesita sustituir el proveedor. |
| Puertos MJS documentados, sin comprobación estática completa del backend. | Un cambio de firma puede descubrirse solo en ejecución. | Reforzar contratos/checks si su coste se justifica; mantener pruebas con sustitutos. |
| Consultas y URLs firmadas en servicios frontend. | No todo el acceso a datos queda detrás de la API propia. | Conservar la decisión explícita y RLS; evaluar migraciones solo con necesidad y pruebas. |
| Coordinación visual extensa en el panel. | Mayor coste de cambio y pruebas de interacción. | Extraer componentes/hooks por responsabilidad cuando se revise la UI. |
| Identidad anónima dependiente de sesión/navegador. | Pérdida de continuidad de propiedad y cuotas por identidad. | Definir política de identidad y abuso antes de ampliar la persistencia. |
| Scripts operativos sin programación demostrada. | Acumulación de estados u objetos incompletos. | Acordar ejecución, monitoreo, retención y responsables; documentos necesita conciliación específica. |
| Pruebas con servicios simulados. | No detectar configuración remota incorrecta o problemas reales de concurrencia. | Ejecutar SQL de seguridad y pruebas integradas en un entorno controlado; validar preview y OAuth. |

## 8. Revisión antes de integrar cambios

1. Elegir el módulo y la capa por responsabilidad; usar la interfaz pública al cruzar módulos.
2. Mantener puras las reglas y semánticos los errores de aplicación; traducirlos a HTTP en presentación.
3. Revisar entradas no confiables y permisos efectivos por operación, no solo el rol que muestra React.
4. Mantener compatibles cliente, API, RPC, grants, RLS y almacenamiento; probar conflictos y fallos parciales.
5. Ejecutar `npm run test:architecture`, `npm run test:api` y las pruebas funcionales afectadas; después `npm test`, build y lint.
6. Usar la comparación diferencial cuando exista un commit base apropiado; no confundir normalización de fixtures con pruebas reales de servicios externos.
7. Registrar qué se ejecutó, qué falló y qué quedó pendiente. Los tests SQL, el despliegue y el correo real requieren comprobación separada; no se deducen de que el build termine correctamente.
## 9. Correspondencia full-stack y pruebas de límites

La Totorilla utiliza **tres capas lógicas** para el estilo de la solución: presentación, lógica de negocio y datos. En el **backend** se aplica **Clean Architecture**, distinguiendo dominio, aplicación, infraestructura y presentación. Son vistas compatibles, no dos diagramas de desplegables diferentes.

### Aplicación al catálogo

| Principio | Evidencia del código | Observación |
|---|---|---|
| **S · Responsabilidad única** | `catalogController` maneja HTTP, `catalogChange` valida dominio y `catalogRepository` ejecuta RPC. | La separación del frontend todavía es parcial en stores heredados. |
| **O · Abierto/cerrado** | Fábricas de casos de uso reciben repositorios y procesadores externos. | Una nueva regla puede requerir modificar el caso de uso, no obliga a crear clases abstractas. |
| **L · Sustitución** | Se pueden usar dobles que respeten `read/change/upload` al probar casos de uso. | No hay jerarquía de clases de dominio a la que atribuir LSP automáticamente. |
| **I · Segregación de interfaces** | Puertos pequeños como `read/change`, `reserve/confirm` y `save/reset`. | Los contratos son estructuras JavaScript, no interfaces TypeScript runtime. |
| **D · Inversión de dependencias** | `createCatalog({ repository, images, newId })` y `bootstrap.mjs`. | El composition root sí conoce adaptadores para poder inyectarlos. |

### Reglas adicionales del frontend modular

- **Alta cohesión:** el código se agrupa por capacidades: catálogo, fotografías, documentos, reclamaciones y tarifas. Auth es una preocupación transversal.
- **Bajo acoplamiento:** los módulos del backend evitan importar internals de otros módulos; usan interfaces públicas.
- **Separación de responsabilidades:** HTTP, validación de negocio, persistencia y UI deben evolucionar con límites claros.
- **Defensa en profundidad:** validaciones de formulario, controladores, identidad/membresía, RLS y constraints SQL.
- **KISS/YAGNI:** un único backend modular, sin obligar microservicios, buses o bases independientes.
- **Compatibilidad:** las reexportaciones antiguas del frontend impiden romper imports mientras se ordena la estructura.

### Dependencias del enfoque, distintas del flujo de ejecución

```mermaid
flowchart TB
  PRE["Presentación · UI y controladores"] --> APP["Aplicación · casos de uso"]
  APP --> DOM["Dominio · reglas puras"]
  INF["Infraestructura · repositorios"] -. Cumple puertos de la aplicación .-> APP
  INF --> DOM
  ROOT["Bootstrap / módulo index"] -. Inyecta .->  APP
  ROOT -. Compone .->  INF
  INF --> PG[("PostgreSQL compartido")]
```

En un diagrama de ejecución la secuencia habitual es UI → API → caso de uso → repositorio → BD. En Clean Architecture, en cambio, las dependencias de **importación** apuntan hacia los casos de uso y el dominio. No son contradicciones: son dos perspectivas distintas.

### Pruebas de límites

| Comprobación | Evidencia |
|---|---|
| Dominio sin Supabase ni HTTP | `tests/architecture.test.mjs`. |
| Aplicación backend sin infraestructura concreta | `tests/architecture.test.mjs`. |
| Imports entre módulos y ciclos en backend | `tests/architecture.test.mjs`. |
| Organización del frontend y límites básicos | `tests/frontend-module-boundaries.test.mjs`. |
| Métodos/rutas HTTP y rewrites | `tests/api-contract.test.mjs`, `tests/local-api.test.mjs`. |
| Reglas de acceso SQL | `supabase/tests/security.sql`, `fauna_security.sql`, si se ejecutan en un entorno adecuado. |

Ejecutar `npm run build`, `npm run lint` y `npm test` tras cambios. El paso de pruebas no demuestra automáticamente que todos los escenarios de navegador, despliegue, rendimiento y accesibilidad estén cubiertos.

### Limitaciones reconocidas

No se ha convertido todo el frontend en puertos puros: algunos stores mantienen acceso SDK directo; están protegidos por RLS en operaciones permitidas. SQL y Storage no forman una transacción distribuida. Compartir un backend implica riesgo de fallo compartido. Los atributos de escalabilidad y disponibilidad deben medirse, no presumirse por el patrón elegido.
