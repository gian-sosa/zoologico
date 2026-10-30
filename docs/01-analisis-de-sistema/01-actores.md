# 01 · Actores y problemática

[Índice](../README.md) · [Historias de usuario](02-historias-del-usuario.md)

## Problemática

Los visitantes del Parque Zoológico La Totorilla requieren información accesible y actualizada para planificar su recorrido, conocer las especies y localizar sus recintos. El personal necesita una forma controlada de publicar información, moderar fotografías y recibir documentos y reclamaciones. El sistema centraliza estos procesos, sin afirmar que sustituya un sistema de venta de entradas o de expedientes completo.

## Actores de negocio

| ID | Actor | Necesidad / actividad | Control |
|---|---|---|---|
| A01 | Visitante | Consultar horarios, mapa, fichas y tarifas; explorar contenido educativo. | Navegación pública. |
| A02 | Participante de comunidad | Compartir fotos y solicitar retirada de las propias. | Sesión válida, posible identidad anónima y revisión. |
| A03 | Remitente | Presentar una solicitud y PDF opcional. | Sesión válida y cuota por identidad. |
| A04 | Consumidor o representante | Registrar reclamación y conservar comprobante. | Validación de campos, condiciones legales y correo configurados. |
| A05 | Administrador autorizado | Gestionar catálogo, recintos, tarifas, fotos y bandejas privadas. | Identidad institucional **más** membresía `photo_admins`. |
| A06 | Responsable técnico | Configurar Auth, RLS, servidores y mantenimiento. | No existe un rol de autoservicio equivalente en la UI. |

Una misma persona puede desempeñar varios papeles; los actores no implican bases de datos independientes.

## Ecosistema (nivel C1 · contexto)

La plataforma se representa como **un único sistema** en C1. El **personal** es un actor operativo; realizar tareas protegidas exige la misma comprobación de autorización que al administrador. [Diagrama C1 completo](../04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md).



```mermaid
flowchart LR
  V["Visitantes · Consultan especies, recintos, mapa y tarifas"] -->|"Consultas y participación"| Z["Plataforma Web del Zoológico La Totorilla"]
  A["Administradores · Gestionan catálogo, fotos y solicitudes"] -->|"Administración autorizada"| Z
  P["Personal · Apoya la atención y los contenidos"] -->|"Operaciones según permisos"| Z
  Z <-->|"Sesiones, datos y archivos"| S["Supabase · Auth, PostgreSQL y Storage"]
  Z <-->|"Inicio de sesión OAuth"| G["Google"]
  Z -. "Correo si está habilitado" .-> R["Resend"]
```

## Servicios tecnológicos (no son actores humanos)

| Sistema | Función |
|---|---|
| Supabase Auth / Google | Sesiones y autenticación institucional mediante OAuth. |
| Supabase PostgreSQL + Storage | Persistencia, políticas de acceso y archivos. |
| Vercel | Entrega de SPA y ejecución del backend de entrada única. |
| Resend | Aceptación de solicitudes de correo para copias de reclamaciones, cuando esté configurado. |

## Accesos principales

| Operación | Público | Sesión visitante | Administrador |
|---|---|---|---|
| Consultar mapa, fichas, tarifas | Sí | Sí | Sí |
| Ver fotografías aprobadas | Sí | Sí | Sí |
| Subir fotografía / documento | No sin sesión | Sí, dentro de límites | Sí |
| Aprobar fotos, modificar tarifas o fauna | No | No | Sí, verificando membresía |
| Consultar datos privados del personal | No | No | Sí, según RLS |
| Registrar reclamación | Sí, si el servicio está habilitado | Sí | Sí |

**Relación con las capas:** los tres actores utilizan la **presentación** (SPA React), las operaciones se coordinan en la **lógica de negocio** (backend modular) y la **capa de datos** conecta con Supabase. Esta descripción es lógica: React y Node son ejecutables distintos.

**Frontera crítica:** `authenticated` también puede corresponder a una sesión anónima; nunca sustituye la autorización de personal.
