# 01 · Actores, problemática y alcance

[Índice](../README.md) · [Historias](02-historias-del-usuario.md) · [Requisitos](03-requisitos-funcionales.md)

## Problema que aborda la implementación

Los visitantes necesitan consultar horarios, tarifas, ubicación, especies y
recintos desde un teléfono, antes y durante su recorrido. El zoológico necesita
mantener sus fichas, disponibilidad y perfiles del equipo sin editar código,
recibir documentos y consultar reclamaciones de forma controlada.
La gestión de accesos requiere distinguir niveles de responsabilidad sin
conceder privilegios solo por tener correo institucional.

Esta formulación describe el alcance del producto; no sustituye un acta de
levantamiento, una validación institucional ni un estudio de impacto.

## Actores actuales

| ID | Actor | Necesidad y permiso efectivo |
|---|---|---|
| A01 | Visitante | Consultar portada, tarifas, mapa, fichas y Nosotros sin cuenta. |
| A03 | Remitente de documentos | Enviar datos y PDF opcional; el cliente obtiene una sesión anónima si hace falta. No tiene acceso a la bandeja privada. |
| A04 | Consumidor o representante | Registrar e imprimir una reclamación cuando el servicio esté habilitado. No se exige cuenta. |
| A05 | Administrador del Zoológico | Gestionar fauna, recintos, tarifas, perfiles y bandejas; invitar/revocar únicamente colaboradores. |
| A06 | Responsable técnico | Mantener configuración, migraciones y secretos fuera del navegador. No es un permiso concedido automáticamente por la interfaz. |
| A07 | Administrador General | Funciones administrativas e invitación/revocación de administradores del zoológico y colaboradores; no puede crear otro general desde la API. |
| A08 | Colaborador | Acceder a una pantalla de bienvenida y cerrar sesión. No tiene CRUD administrativo ni tareas operativas especializadas implementadas. |

**A02, participante de fotos de visitantes, está retirado.** Se conserva su ID
histórico sin atribuirle funcionalidades actuales.

## Identidad no equivale a autorización

Los roles de negocio son `administrador_general`, `administrador_zoologico` y
`colaborador`; `visitante` es el estado de UI sin permisos de personal.
`authenticated` es un rol técnico de Supabase y también puede incluir sesiones
anónimas. No reemplaza la membresía de `photo_admins` ni la jerarquía.

Las invitaciones requieren correo `@unsch.edu.pe`; la activación verifica
identidad Google y correo confirmado en el servidor y en la base. Las
operaciones protegidas vuelven a comprobar el permiso.

## Servicios externos

| Sistema | Función |
|---|---|
| Google y Supabase Auth | Identidad y sesión OAuth; no conceden por sí solos una membresía. |
| Supabase PostgreSQL y Storage | Datos compartidos, RLS, RPC y archivos públicos/privados según bucket. |
| Vercel | Sitio público de referencia y ejecución de la API Node. |
| Cloudflare | DNS del dominio; existe además una integración Workers Builds, sin atribuirle por ello la ejecución del backend Node. |
| Resend | Intento de envío de la copia de reclamación, condicionado a configuración. |

## Alcance excluido

No hay compra o reserva de entradas, pagos electrónicos, galería de visitantes,
gestión completa de expedientes, envío de respuestas a reclamaciones desde la
bandeja ni funciones especializadas para colaboradores. Una URL por especie
no prueba que exista un QR físico instalado.

La [vista C1](../04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md) representa
estos actores y fronteras sin confundirlos con componentes del código.
