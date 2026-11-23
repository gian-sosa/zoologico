# Principios de diseño · Límites y evidencia

[Índice](../../README.md) · [Módulos](diseño-interno-de-modulos.md) · [Patrones](patrones-de-diseño.md)

SOLID no es una certificación binaria ni obliga a usar clases. La aplicación
usa funciones y composición; se describen responsabilidades y limitaciones.

## SOLID en la implementación actual

| Principio | Evidencia | Límite |
|---|---|---|
| S: responsabilidad única | `staffController` traduce HTTP, `createStaff` coordina, `hierarchy` decide y `staffRepository` persiste. | El panel React todavía concentra coordinación de varias vistas. |
| O: abierto/cerrado | Casos de uso reciben repositorios, reloj y procesadores. | Añadir un estado, regla o ruta puede requerir cambiar dominio/router; no hay plugins universales. |
| L: sustitución | Tests de personal/equipo/reclamación usan capacidades de repositorio sustitutas. | No hay jerarquía de clases que certificar ni equivalencia probada de un proveedor futuro. |
| I: interfaces pequeñas | Puertos por capacidad como `member/change` o `read/change/upload`. | Contratos MJS estructurales; no toda firma tiene comprobación estática. |
| D: inversión de dependencias | Aplicación backend no construye Supabase; composición inyecta adaptadores. | Hooks frontend dependen de React/infraestructura; algunos casos de uso aún reconocen códigos SQL. |

## Reglas de dependencia

| Unidad | Permitido | Evitar |
|---|---|---|
| Dominio backend | Reglas propias y funciones puras compartidas. | HTTP, SDK, React, variables de entorno. |
| Aplicación backend | Dominio, errores semánticos y capacidades recibidas. | Importar repositorios concretos o recibir `req`/`res`. |
| Infraestructura | SDK, RPC, Storage y traducción de errores del proveedor. | Construir respuestas HTTP. |
| Presentación HTTP | Identidad, contrato de transporte y delegación. | Consultas directas a tablas o Storage. |
| Composición | Conectar piezas y exponer handlers. | Concentrar reglas y consultas dentro de `index.mjs`. |
| Frontend | Cliente público/RLS y HTTP; estado visual. | Importar servidor o entregar claves privadas al navegador. |

`tests/architecture.test.mjs` comprueba backend y grafo de imports.
`tests/frontend-module-boundaries.test.mjs` controla límites concretos de UI;
no obliga a crear carpetas vacías para aparentar cumplimiento.

## Principios prácticos

- **KISS/YAGNI:** usar funciones y contratos solo donde hay una responsabilidad.
  Los diagramas no justifican crear clases/fachadas sin lógica.
- **Cohesión:** equipo público y gestión de accesos son capacidades distintas.
  Publicar un perfil no autoriza una cuenta.
- **Mínimo privilegio:** cliente público bajo RLS; secretos solo en servidor.
  `service_role` requiere autorización fiable antes de cada efecto protegido.
- **Defensa en profundidad:** UX no sustituye restricciones SQL ni control de rol.
- **Consistencia explícita:** versión de catálogo, RPC de personal, idempotencia
  de hoja, recepción documental y guardado antes de limpieza de fotos.
- **Información veraz:** un check de compilación no es E2E real; `ready: false`
  no es servicio habilitado; correo aceptado por proveedor no es entrega confirmada.
- **Trazabilidad:** modificar primero RF/CA, después código y prueba; revisar
  el conjunto en el mismo commit/PR.

## Seguridad: no uniformar reglas distintas

Catálogo valida sesión no anónima, dominio y membresía administrativa.
Tarifas comprueba membresía y escribe con JWT/RLS. Personal exige identidad
verificada al activar y jerarquía en servidor y SQL. Nosotros usa RLS para
escrituras administrativas. Mesa de Partes admite sesión anónima para recibir,
pero su bandeja es privada. Reclamos no exige cuenta; exige configuración.

Las políticas SQL de administrador excluyen colaboradores. La pantalla de
bienvenida no les concede CRUD. Revocar membresía tampoco invalida una URL
firmada que ya se emitió antes de vencer.

## Deuda declarada y verificación

| Pendiente | Riesgo / comprobación necesaria |
|---|---|
| Stores frontend con responsabilidades mixtas. | Mantener límites claros al cambiar acceso, caché y estado. |
| Validadores documentales cliente/servidor separados. | Revisar divergencias de campos y límites. |
| SQL y Storage sin transacción común. | Conciliar cargas incompletas y huérfanos de forma autorizada. |
| Fixtures SQL anteriores a la jerarquía. | Actualizarlos antes de declarar vigente su aprobación; no los ejecuta CI. |
| OAuth y correo en tests simulados. | Validar en un entorno controlado, no extrapolar al proveedor real. |
| Rendimiento/accesibilidad/carga. | Registrar mediciones, no deducir resultados de la arquitectura. |

Antes de integrar: revisar [RF y aceptación](../../01-analisis-de-sistema/03-requisitos-funcionales.md),
ejecutar las pruebas afectadas y `npm run check`; declarar aparte lo no ejecutado.
