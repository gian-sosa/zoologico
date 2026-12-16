# Documentación del sistema · Zoológico La Totorilla

[Presentación del proyecto](../README.md) · [Ejecución y despliegue](../GUIA-TECNICA.md#ejecutar-y-verificar) · [Persistencia y operación](../BD.md)

**Fecha de revisión: 22 de noviembre de 2026.** Referencia de implementación:
`8fcccf1` y los archivos enlazados. Esta revisión actualiza la documentación;
no cambia permisos, servicios, esquema ni configuración de despliegue.

## Recorrido de lectura y demostración

| Área | Documentos existentes | Qué demuestra |
|---|---|---|
| Necesidad y alcance | [Actores y problemática](01-analisis-de-sistema/01-actores.md), [historias](01-analisis-de-sistema/02-historias-del-usuario.md) | Usuarios, funciones actuales y exclusiones. |
| Especificación y SDD | [Requisitos, aceptación y trazabilidad](01-analisis-de-sistema/03-requisitos-funcionales.md) | Relación HU → RF → aceptación → código → prueba; recorrido reproducible. |
| Calidad y decisiones | [Atributos](01-analisis-de-sistema/04-atributos-de-calidad.md), [restricciones](01-analisis-de-sistema/05-restricciones.md), [drivers](01-analisis-de-sistema/06-driver-arquitectonicos.md), [ADR](01-analisis-de-sistema/07-decisiones-arquitectonicas.md), [escenarios](01-analisis-de-sistema/08-escenarios-atributos-calidad.md) | Justificaciones y metas diferenciadas de resultados medidos. |
| Arquitectura | [Visión integral](02-arquitectura-software/arquitectura-inicial.md), [componentes](02-arquitectura-software/componentes-arquitectonicos.md), [estilo](02-arquitectura-software/estilo-arquitectonico.md), [enfoque](02-arquitectura-software/enfoque-aquitectonico.md) | Backend monolítico modular; Clean Architecture pragmática. |
| Diseño | [Módulos](03-diseño-de-software/diseño-interno/diseño-interno-de-modulos.md), [patrones](03-diseño-de-software/diseño-interno/patrones-de-diseño.md), [principios](03-diseño-de-software/diseño-interno/principios-de-diseño.md) | Contratos, responsabilidades y límites reales. |
| Diagramas C4 | [C1: contexto](04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md), [C2: contenedores](04-modelo-c4/Nivel2-DiagramadeContenedores.md), [C3: componentes](04-modelo-c4/Nivel3-Diagrama-de-Componentes.md), [C4: código](04-modelo-c4/Nivel4-DiagramadeCodigo.md) | De usuarios y sistemas hasta funciones implementadas. |
| Verificación | [Calidad y alcance de las pruebas](mejoras-calidad.md) | Comandos, tipos de pruebas y pendientes. |

## Inventario actual

- **Frontend:** `catalog`, `documents`, `claims`, `tariffs`, `auth`, `team` y `staff`
  bajo `src/modules/`. `src/pages/` reúne portada, panel transversal y página 404.
- **Backend:** cinco módulos: `catalog`, `documents`, `claims`, `tariffs`, `staff`.
  Se componen en `server/app/bootstrap.mjs` y llegan a una entrada `api/index.mjs`.
- **Nosotros:** perfiles públicos en `public.nosotros`, con administración mediante
  SDK público y RLS; no existe una API propia `/api/team`.
- **Personal:** identidad institucional Google, membresías jerárquicas, invitaciones
  y revocación mediante `/api/staff` y `/api/staff-access`.
- **Persistencia:** un PostgreSQL Supabase compartido; Auth y Storage son servicios
  externos. Buckets actuales: `species-media`, `nosotros`, `request-documents`.
- **Retirado:** Blog/Comunidad de fotos de visitantes, sus rutas y `visitor_photos`.
  Las migraciones antiguas conservan su creación histórica; una posterior lo elimina.

## SDD sin herramientas adicionales

En esta documentación **SDD** significa *Specification-Driven Development*.
La especificación verificable se mantiene en el documento de requisitos ya
existente, no en otra estructura de fachadas, configuraciones o archivos `spec`.
Si el docente emplea SDD como *Software Design Description*, los apartados de
arquitectura, diseño y C4 constituyen la descripción técnica, pero se debe
confirmar con él el significado requerido.

**Honestidad del proceso:** la matriz actual reconstruye la trazabilidad del
producto existente. No demuestra que todas las especificaciones se redactaran
antes del código. Desde esta revisión, el procedimiento es actualizar primero
RF y aceptación, cambiar código y prueba, y conservar ambos en el mismo cambio
de Git. El [recorrido de demostración](01-analisis-de-sistema/03-requisitos-funcionales.md#demostración-sdd-reproducible)
permite comprobar la relación sin inventar evidencia histórica.

## Diagramas vigentes y material histórico

Los bloques **Mermaid de estos Markdown son los diagramas vigentes** y GitHub
los renderiza directamente. Ya incluyen Personal y Nosotros y no modelan el
antiguo módulo de fotos como componente activo.

Los PNG/SVG y el generador de `docs/img/` se conservan como **material histórico,
no actualizado ni usado como evidencia de la versión actual**. No se enlazan como
diagramas vigentes ni se regeneran copias redundantes. Para la exposición,
utilizar los Mermaid de C1–C4 y diseño.

## Límites de la evidencia

Código presente, prueba simulada aprobada y servicio productivo operativo son
afirmaciones distintas. No se acreditan carga k6, SLA, accesibilidad certificada,
correo entregado, QR físicos instalados ni aprobación institucional del contenido.
No hay pagos, reservas, Redis ni microservicios implementados.
