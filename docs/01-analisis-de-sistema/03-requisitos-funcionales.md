# 03 · Especificación funcional, aceptación y trazabilidad SDD

[Índice](../README.md) · [Historias](02-historias-del-usuario.md) · [Diseño](../03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md)

## Cómo usar esta especificación

**SDD = Specification-Driven Development.** Cada RF activo declara una obligación
y una condición observable; la matriz enlaza implementación y verificación.
Las historias identifican al usuario, los RF fijan el comportamiento y los ADR
justifican decisiones estructurales. No se necesita otra herramienta o carpeta.

La línea base se reconstruyó a partir del producto existente en `8fcccf1`.
**No se afirma que todos los RF precedieran al código.** Para cambios posteriores:
actualizar primero aceptación, modificar código y prueba, ejecutar y conservar
el conjunto en el mismo commit/PR. El historial Git permite revisar esa evolución.

## Requisitos activos

El ID `CA-RFxx` identifica el criterio de aceptación de la misma fila.

| ID | El sistema debe… | Criterio de aceptación observable (CA del mismo RF) |
|---|---|---|
| RF01 | Mostrar información institucional y de visita. | Dada una visita pública, al abrir Inicio se muestran horarios, ubicación y enlaces de navegación sin exigir cuenta. |
| RF02 | Consultar ingreso y parqueo. | Dada una consulta de tarifas, al cargar se muestran seis categorías; ante error se conserva la referencia y se ofrece reintento, sin afirmar que esté actualizada. |
| RF03 | Ofrecer croquis interactivo y zoom. | Dado el mapa, al ampliar y navegar a su ancla se conserva el zoom y la búsqueda, sin desmontar la página. |
| RF04 | Buscar especies y relacionarlas con recintos. | Dado un nombre sin tildes o un número exacto, al buscar se obtienen coincidencias sin confundir especies que comparten recinto. |
| RF05 | Mostrar fichas públicas por URL. | Dada una especie publicada, al consultarla se muestra su ficha; borradores y archivados no se incluyen en la lectura pública. |
| RF06 | Reproducir los audios disponibles. | Dada una ficha con audio válido, al usar su control se puede reproducir y pausar; los recursos referenciados deben existir. La reproducción por dispositivo requiere ensayo manual. |
| RF07 | Mostrar contenido educativo y cuestionarios. | Dada una pregunta, al elegir una opción se conserva la respuesta correcta y su explicación; no se inventan identificaciones de especies ambiguas. |
| RF11 | Autenticar y autorizar al personal. | Dado un acceso institucional, al iniciar sesión se consulta el rol en servidor; correo sin membresía/invitación no concede acceso. La redirección solo admite destinos locales seguros. |
| RF12 | Modificar y restablecer tarifas autorizadas. | Dado un administrador, al guardar se valida todo el lote y se escribe una vez con su JWT; vacío no es cero, inválidos no escriben y un error conserva el borrador. |
| RF15 | Recibir solicitudes con PDF opcional. | Dado un envío válido con consentimiento, al recibirlo se reserva el registro, se carga el PDF si existe y se confirma recepción; PDF falso o mayor a 3 MiB se rechaza. |
| RF16 | Consultar documentos y descargar adjuntos autorizados. | Dado un administrador, al paginar se puede superar 200 registros; la URL del PDF es privada y temporal. Error de consulta no se presenta como bandeja vacía. |
| RF17 | Eliminar documentos solo con autorización. | Dado un actor sin membresía, al borrar se rechaza; autorizado elimina primero el objeto y luego el registro. |
| RF18 | Registrar reclamos/quejas idempotentes. | Dada la misma clave y contenido, al reintentar se devuelve la misma hoja; contenido distinto con la misma clave produce conflicto. Sin configuración no se crea una hoja. |
| RF19 | Permitir imprimir la hoja y gestionar su copia por correo. | Dada una hoja persistida, al fallar el correo el registro no se pierde y el estado no se anuncia como entrega confirmada; impresión y recepción efectiva requieren ensayo aparte. |
| RF20 | Consultar hojas solo con autorización administrativa. | Dada una bandeja privada, al consultar sin permiso RLS deniega la lectura; con permiso se pagina sin permitir borrar el original desde la UI. La autorización e integridad se verifican en PostgreSQL local con la jerarquía actual. |
| RF21 | Mantener URLs públicas aptas para QR por especie. | Dado un slug válido, su URL conserva la ruta `/fauna/:slug`; no se acredita que exista un cartel físico por cada especie. |
| RF22 | Administrar publicación y contenido de especies. | Dado un cambio autorizado, al guardar se validan datos y versión; versión obsoleta devuelve conflicto y borradores no se publican por accidente. |
| RF23 | Administrar recintos, asociaciones y estado de visita. | Dado un recinto cerrado por mantenimiento, al consultar se refleja la disponibilidad según los demás recintos de la especie; referencias inexistentes se rechazan. |
| RF24 | Subir medios válidos del catálogo. | Dado un administrador, al subir WebP se recodifica; audio con firma inválida y archivos fuera de límites se rechazan antes de almacenar. |
| RF25 | Publicar perfiles del equipo en Nosotros. | Dada una consulta pública, al cargar se muestran todos los perfiles con foto/nombre/ocupación/biografía; error y ausencia de perfiles tienen estados distintos. |
| RF26 | Administrar perfiles y fotografías del equipo. | Dado un guardado que falla después de subir una foto, al reintentar se reutilizan subida e ID; reemplazar guarda antes de limpiar la foto anterior y borrar no limpia fotos si falla el perfil. |
| RF27 | Diferenciar roles de personal. | Dada la membresía actual, al abrir el panel general/administrador acceden a gestión; colaborador solo a bienvenida y cierre de sesión, sin CRUD. |
| RF28 | Invitar únicamente personal institucional inferior. | Dado un administrador del zoológico, al invitar solo se admite colaborador; el general puede invitar administrador o colaborador, nunca otro general. |
| RF29 | Activar invitaciones vigentes con identidad Google verificada. | Dada una cuenta institucional confirmada, al iniciar sesión una invitación no vencida permite activación; sin invitación o con identidad inválida se rechaza. |
| RF30 | Revocar accesos/invitaciones inferiores de forma atómica. | Dado un actor autorizado, al revocar se revalida jerarquía, se ejecuta la RPC transaccional y se audita; se rechazan autorrevocación y niveles iguales/superiores. |
| RF31 | Cerrar la sesión local de forma explícita. | Dada una sesión activa, al cerrar se espera confirmación del SDK; un fallo se comunica y no se anuncia éxito falso. |
| RF32 | Retirar Blog y Comunidad sin mantener su API. | Dada una ruta antigua, `/api/photos` devuelve 404 y `/blog` termina en la página 404; no se muestra un formulario de fotos de visitantes. |

## Requisitos retirados

RF08 (muro público), RF09 (subir fotos de visitantes), RF10 (retirada por propietario),
RF13 (moderación) y RF14 (aprobar/rechazar retirada) están **retirados**, no pendientes
ni implementados en la versión actual. Se preservan sus IDs y no se reutilizan.
El cambio de alcance se materializa en la migración de Nosotros y en RF25–RF26.

## Trazabilidad RF → implementación → verificación

Los nombres entre comillas de código identifican pruebas o aserciones existentes.
**Simulada** significa que no certifica el servicio remoto. **Parcial/manual**
identifica aceptación no cubierta íntegramente por automatización.

| RF | Implementación representativa | Verificación existente | Nombre de prueba o marcador | Alcance |
|---|---|---|---|---|
| RF01 | [HomePage](../../src/pages/HomePage.tsx) | [Interfaz](../../scripts/verify-improvements-browser.mjs) | `Hay paseos que se vuelven recuerdos.` | Navegador con servicios simulados. |
| RF02 | [Tarifas](../../src/features/tickets/prices.store.ts) | [Stores](../../tests/data-stores.test.mjs) | `tarifas: un fallo de actualización conserva los últimos valores disponibles` | Simulada; navegador complementa seis categorías. |
| RF03 | [Mapa](../../src/modules/catalog/presentation/MapaPage.tsx) | [Interfaz](../../scripts/verify-improvements-browser.mjs) | `Aumentar zoom` | Navegador con servicios simulados. |
| RF04 | [Reglas de mapa](../../src/modules/catalog/domain/map-animals.ts) | [Búsqueda](../../server/map-animals.test.mjs) | `Busca sin tildes y por número exacto, no por fragmentos de números` | Reglas puras. |
| RF05 | [Lectura catálogo](../../server/modules/catalog/presentation/catalog.mjs) | [API fauna](../../server/fauna-api.test.mjs) | `CMS API: público solo solicita catálogo publicado; ninguna credencial en la respuesta` | Integración con persistencia simulada. |
| RF06 | [Audio](../../src/components/AnimalSound.tsx) | [Recursos](../../tests/animals.test.mjs) | `recursos: todas las imágenes y audios existen y los préstamos están señalados` | Parcial: archivos; reproducción real manual. |
| RF07 | [Quiz](../../src/components/Quiz.tsx) | [Cuestionarios](../../tests/animals.test.mjs) | `cuestionarios: alternar opciones conserva la respuesta y su explicación` | Datos y reglas; interacción manual complementaria. |
| RF11 | [Autenticación](../../src/features/auth/auth.context.tsx) | [Redirecciones](../../tests/format-and-redirect.test.mjs) | `login: solo permite destinos locales y conserva consultas y anclas válidas` | Parcial; autorización en staff/SQL, Google real manual. |
| RF12 | [Caso de uso tarifas](../../server/modules/tariffs/application/tariffs.mjs) | [API tarifas](../../tests/tariffs-api.test.mjs) | `tarifas: valida el lote completo antes de escribir y rechaza duplicados y fracciones de céntimo` | Integración simulada y flujo navegador. |
| RF15 | [Documentos](../../server/modules/documents/application/documents.mjs) | [API documentos](../../tests/documents-api.test.mjs) | `documentos: reserva received sin adjunto; con PDF reserva antes de Storage y confirma` | Integración simulada. |
| RF16 | [Bandeja documental](../../src/features/requests/requests.store.ts) | [Paginación](../../tests/data-stores.test.mjs) | `solicitudes: alcanza registros posteriores a 200 y devuelve un conteo independiente` | Parcial: paginación simulada; privacidad en SQL. |
| RF17 | [Borrado documental](../../server/modules/documents/application/documents.mjs) | [API documentos](../../tests/documents-api.test.mjs) | `documentos: eliminación exige membresía y elimina Storage antes de la fila` | Integración simulada. |
| RF18 | [Reclamaciones](../../server/modules/claims/application/claims.mjs) | [Casos de uso](../../tests/module-use-cases.test.mjs) | `reclamaciones: dos registros concurrentes reutilizan la hoja; otro payload produce conflicto` | Simulada; configuración en tests de API de reclamos. |
| RF19 | [Correo](../../server/modules/claims/infrastructure/mail.mjs) | [API reclamaciones](../../server/claims-api.test.mjs) | `El fallo de correo no transforma una hoja ya registrada en un error` | Parcial: proveedor simulado; impresión/entrega manuales. |
| RF20 | [Política por rol](../../supabase/migrations/20261122054054_staff_hierarchy_role_management.sql) | [Seguridad SQL](../../supabase/tests/security.sql) | `RF20-CA1` | HU14 · AC01/AC06 · ADR-004 · CA1–CA4, según el desglose siguiente. |
| RF21 | [Rutas](../../src/app/router.tsx) | [Rutas locales](../../tests/local-api.test.mjs) | `/fauna/puma` | Parcial: ruta; carteles físicos no acreditados. |
| RF22 | [Cambio catálogo](../../server/modules/catalog/application/catalog.mjs) | [API fauna](../../server/fauna-api.test.mjs) | `CMS API: autoriza miembro institucional, valida payload y transmite versión y actor al RPC` | Simulada; conflictos SQL en script separado. |
| RF23 | [Reglas catálogo](../../shared/fauna.mjs) | [Disponibilidad](../../tests/fauna-catalog.test.mjs) | `CMS: rojo por recinto cerrado, ámbar por ausencia y verde si queda otro recinto disponible` | Reglas puras; relaciones SQL aparte. |
| RF24 | [Medios](../../server/modules/catalog/application/catalog.mjs) | [API medios](../../server/fauna-api.test.mjs) | `CMS media: imagen recodificada, firma de audio y rechazo de formatos/tamaños antes de almacenar` | Sharp real y persistencia simulada. |
| RF25 | [Nosotros](../../src/modules/team/presentation/NosotrosPage.tsx) | [Store equipo](../../tests/team.test.mjs) | `Nosotros: carga todos los perfiles más allá del límite de una página` | Simulada; error/vacío y vistas en navegador. |
| RF26 | [Caso de uso equipo](../../src/modules/team/application/team.ts) | [Casos de uso equipo](../../tests/team-use-cases.test.mjs) | `Nosotros: reintenta un guardado fallido sin repetir la subida ni borrar la foto vigente` | Simulada; CRUD/foto en script navegador específico. |
| RF27 | [Roles](../../src/features/auth/roles.ts) | [Personal](../../tests/staff-use-cases.test.mjs) | `personal: no consulta ni modifica cuentas si el actor no está autorizado` | Parcial: permisos de casos de uso; pantalla colaborador manual. |
| RF28 | [Jerarquía](../../server/modules/staff/domain/hierarchy.mjs) | [Permisos](../../tests/staff-hierarchy.test.mjs) | `solo un nivel superior puede invitar o revocar un nivel inferior` | Reglas puras; invitación en navegador simulado. |
| RF29 | [Activación](../../server/modules/staff/application/staff.mjs) | [Personal](../../tests/staff-use-cases.test.mjs) | `personal: activación requiere identidad verificada e invitación vigente` | Reloj y repositorio simulados; Google real manual. |
| RF30 | [Repositorio personal](../../server/modules/staff/infrastructure/repository.mjs) | [Personal](../../tests/staff-use-cases.test.mjs) | `personal: impide escalamiento, correo externo y autorrevocación` | Parcial: reglas simuladas; atomicidad/auditoría requieren SQL real. |
| RF31 | [Cierre sesión](../../src/features/auth/sign-out.ts) | [Sesión](../../tests/security-stage2.test.mjs) | `logout: cierra exclusivamente la sesión local y espera la confirmación` | SDK simulado. |
| RF32 | [Router backend](../../server/app/router.mjs) | [Contratos](../../tests/api-contract.test.mjs) | `/api/photos` | API 404; ruta web retirada en script navegador de equipo. |

## Trazabilidad detallada: autorización de reclamaciones (RF20)

[Aceptación y diseño](../validacion/spec-rubrica.md#incremento-sdd-rf20-y-autorización-del-personal) · [Arnés PostgreSQL](../../tests/rf20-sql.test.mjs) · [Bandeja React](../../src/modules/claims/presentation/ClaimsInbox.tsx).

| Historia | RF | RNF | Aceptación | Código que aplica la regla | Evidencia |
|---|---|---|---|---|---|
| HU14 | RF20 | AC01 | RF20-CA1: público, visitante y colaborador no leen la hoja | [Permisos/RLS](../../supabase/migrations/20261023040645_secure_zoo_persistence.sql) y [jerarquía](../../supabase/migrations/20261122054054_staff_hierarchy_role_management.sql) | [Aserciones SQL](../../supabase/tests/security.sql) |
| HU14 | RF20 | AC01 | RF20-CA2: ambos niveles administrativos sí leen la hoja | [RLS y jerarquía](../../supabase/migrations/20261122054054_staff_hierarchy_role_management.sql) | [Aserciones SQL](../../supabase/tests/security.sql) |
| HU14 (integridad de la hoja) | RF20 | AC06 | RF20-CA3: el rol de servicio no altera ni borra la hoja; se conserva idempotencia | [Permisos y restricciones](../../supabase/migrations/20261023040645_secure_zoo_persistence.sql) | [Aserciones SQL](../../supabase/tests/security.sql) |
| HU14 (control relacionado: RF27–RF30) | RF20 | AC01 | RF20-CA4: ejecutar el RPC de personal es un permiso reservado al servidor | [Permisos del RPC](../../supabase/migrations/20261122054054_staff_hierarchy_role_management.sql) | [Aserciones SQL](../../supabase/tests/security.sql) |

Estos escenarios verifican autorización e integridad en un entorno controlado.
No validan la paginación de la bandeja ni Google OAuth.

## Trazabilidad complementaria: criterio 5

[Especificación](../validacion/spec-rubrica.md#incremento-sdd-criterio-5-pruebas-unitarias-e-integración) ·
[Resultados, cobertura y límites](../validacion/ejecucion-rubrica.md#criterio-5-pruebas-unitarias-e-integración).

| Historia según registro vigente | RF | RNF | Aceptación C5 | Código representativo | Pruebas nuevas |
|---|---|---|---|---|---|
| HU03, HU16–HU18 (fichas, recintos y medios) | RF05, RF22–RF24 | AC01, AC06 | C5-CA1 a C5-CA3 | [Catálogo backend](../../server/modules/catalog/domain/change.mjs) | [Dominio](../../tests/jest/criterio5-domain.test.mjs), [HTTP](../../tests/criterio5-http.test.mjs), [SQL](../../tests/criterio5-catalog-sql.test.mjs) |
| HU08 (cambiar tarifas) | RF12 | AC01, AC06 | C5-CA1 y C5-CA2 | [Módulo tarifas](../../server/modules/tariffs/domain/tariff.mjs) | [Dominio](../../tests/jest/criterio5-domain.test.mjs), [HTTP](../../tests/criterio5-http.test.mjs) |
| HU10–HU14 (solicitudes y reclamaciones) | RF15–RF20 | AC01, AC06 | C5-CA1 a C5-CA3 | [Documentos](../../server/modules/documents/application/documents.mjs), [reclamaciones](../../server/modules/claims/application/claims.mjs) | [Dominio](../../tests/jest/criterio5-domain.test.mjs), [HTTP](../../tests/criterio5-http.test.mjs), [RF20 conservado](../../tests/rf20-sql.test.mjs) |
| HU07, HU21–HU24 (personal y sesión) | RF11, RF27–RF31 | AC01 | C5-CA1 y C5-CA2 | [Personal](../../server/modules/staff/application/staff.mjs), [autenticación](../../src/features/auth/roles.ts) | [Unidades frontend](../../tests/criterio5-unit-frontend.test.mjs), [HTTP](../../tests/criterio5-http.test.mjs) |
| HU19–HU20 (perfiles del equipo) | RF25–RF26 | AC01, AC06 | C5-CA1 | [Equipo](../../src/modules/team/application/team.ts) | [Unidades frontend](../../tests/criterio5-unit-frontend.test.mjs) |

Los identificadores de historias y criterios funcionales completos se conservan
en el [registro de historias](02-historias-del-usuario.md) y en los requisitos
activos de esta especificación; la tabla resume los módulos ampliados.

## Demostración SDD reproducible

Caso acotado: **HU08 → RF12 → CA-RF12 → tarifas**.

1. Leer CA-RF12: valores vacíos/negativos, IDs ajenos o fracciones de céntimo
   deben impedir la escritura; un lote válido se guarda en una operación.
2. Revisar `tariffChange`/reglas en dominio y `createTariffs` en aplicación,
   el controlador y el repositorio que preserva el JWT/RLS.
3. Ejecutar la aceptación automatizada:

   ```bash
   node --test tests/tariffs-api.test.mjs tests/data-stores.test.mjs tests/ui-resilience.test.mjs
   npm run test:browser
   ```

4. En navegador se comprueban carga fallida y reintento, cero explícito,
   borrador conservado, lote único y doble clic. Los servicios son simulados:
   el escenario no envía tarifas a producción.
5. Ejecutar `npm run check` para la regresión completa. Revisar el SHA y la
   ejecución de CI del mismo commit, no una ejecución antigua.

`tests/architecture.test.mjs` también comprueba que cada RF activo tenga una
fila de trazabilidad, que sus enlaces existan y que el marcador de verificación
siga presente. **Ese control detecta documentación rota, no demuestra por sí
solo cobertura funcional completa ni sustituye la ejecución de las pruebas.**

```mermaid
flowchart LR
    HU["HU08: actualizar tarifas"] --> RF["RF12 y CA-RF12"]
    RF --> DESIGN["Dominio y caso de uso de tarifas"]
    DESIGN --> CODE["Controlador y repositorio JWT/RLS"]
    RF --> TEST["Prueba de lote inválido y escritura única"]
    CODE --> TEST
    TEST --> CI["Mismo commit: check y evidencia CI"]
```

## Cambios de alcance y pendientes

- Blog se retiró; RF25–RF26 incorporan Nosotros. RF27–RF31 documentan jerarquía
  y sesión. No se sustituyen los IDs históricos por funciones distintas.
- `ready: false` del libro es un servicio condicionado a configuración, no un
  alta exitosa. El estado productivo debe consultarse al preparar la demostración.
- La suite SQL heredada requiere fixtures compatibles con jerarquía/invitaciones.
  No se ejecuta automáticamente ni se declara aprobada por pasar `npm test`.
- No se acreditan k6, OAuth completo, correo real, QR físicos, SLA o pruebas con
  usuarios por la sola existencia de esta matriz.

## Trazabilidad complementaria: criterio 6, pruebas End to End

Los identificadores E2E se desarrollan en la [bitácora de ejecución](../validacion/ejecucion-rubrica.md#criterio-6-pruebas-end-to-end-e2e). Las metas AC no se dan por acreditadas fuera del recorrido indicado.

| Historia | Requisitos (incluye CA-RF correspondiente) | RNF | Aceptación y casos E2E | Código y prueba |
| --- | --- | --- | --- | --- |
| HU01, HU02, HU03 | RF01–RF05 | AC04 | C6-CA1: E2E-01, E2E-02 | [Mapa](../../src/modules/catalog/presentation/MapaPage.tsx), [API fauna](../../server/modules/catalog/presentation/catalog.mjs) y [suite pública](../../tests/e2e/public.spec.mjs) |
| HU01, HU08, HU19 | RF02, RF12, RF25 | AC04, AC06 | C6-CA1/3: E2E-02, E2E-09 | [Tarifas UI](../../src/features/tickets/prices.store.ts), [tarifas API](../../server/modules/tariffs/presentation/controller.mjs), [pública](../../tests/e2e/public.spec.mjs) y [administrativa](../../tests/e2e/admin.spec.mjs) |
| HU10–HU14 | RF15–RF20 | AC01, AC04, AC06 | C6-CA2/4: E2E-03/04/05/12/13 | [Documentos](../../server/modules/documents/application/documents.mjs), [reclamaciones](../../server/modules/claims/application/claims.mjs), [pública](../../tests/e2e/public.spec.mjs), [cruces UI y SQL](../../tests/e2e/roundtrip.spec.mjs) y [RF20 SQL](../../tests/rf20-sql.test.mjs) |
| HU07, HU21–HU24 | RF11, RF27–RF31 | AC01 | C6-CA3/4: E2E-06/07/10 | [Autenticación](../../src/features/auth/auth.context.tsx), [personal](../../server/modules/staff/application/staff.mjs) y [suite administrativa](../../tests/e2e/admin.spec.mjs) |
| HU03, HU16–HU17 | RF05, RF22–RF23 | AC01, AC06 | C6-CA3: E2E-08 | [Dominio del catálogo](../../server/modules/catalog/domain/change.mjs), [suite administrativa](../../tests/e2e/admin.spec.mjs) |
| HU19, HU20 | RF25, RF26 | AC01, AC06 | C6-CA3: E2E-11 | [Repositorio de Nosotros](../../src/modules/team/infrastructure/team.store.ts), [suite UI y SQL](../../tests/e2e/roundtrip.spec.mjs) |

## Trazabilidad complementaria: criterio 7, interfaz y experiencia de usuario

La [bitácora del criterio 7](../validacion/ejecucion-rubrica.md#criterio-7-interfaz-y-experiencia-de-usuario) distingue resultados técnicos y participación humana. RNF AC04/EQ-04 aporta el alcance de usabilidad; AC02/EQ-02 solo contextualiza las mediciones de laboratorio.

| Historia y requisito | RNF | Aceptación | Implementación o evidencia |
| --- | --- | --- | --- |
| HU01: RF01–RF02, navegación y tarifas | AC04/EQ-04 | C7-CA1/2/3 | [Marco común](../../src/app/RootLayout.tsx), [UI y teclado](../../tests/ux/ux.spec.mjs), [Lighthouse](../../scripts/verify-lighthouse-c7.mjs) |
| HU02–HU03: RF03–RF05, mapa y ficha | AC04/EQ-04 | C7-CA1/2 | [Mapa](../../src/modules/catalog/presentation/IllustratedMap.tsx), [auditoría](../../tests/ux/ux.spec.mjs), tareas V1/V2 |
| HU10–HU14: RF15–RF20, solicitudes y reclamaciones | AC04/EQ-04 | C7-CA1/2/4 | [Formularios y foco](../../tests/ux/ux.spec.mjs), [tareas V4/V5 y P3](../validacion/usabilidad-c7.md) |
| HU07, HU16–HU17, HU21–HU24: RF11, RF22–RF23, RF27–RF31 | AC04/EQ-04 | C7-CA1/2/4 | [Acceso, resumen y catálogo del panel](../../tests/ux/ux.spec.mjs), [tareas del personal](../validacion/usabilidad-c7.md) |
| Transversal | AC04/EQ-04 | C7-CA5 | [Job validate](../../.github/workflows/modular-architecture.yml) y artefacto `evidencia-ux-criterio-7` |
