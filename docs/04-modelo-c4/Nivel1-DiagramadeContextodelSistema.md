# C4 · Nivel 1: contexto del sistema

[Índice](../README.md) · [C2](Nivel2-DiagramadeContenedores.md) · [Actores](../01-analisis-de-sistema/01-actores.md)

Una caja representa la plataforma. Personas y servicios externos quedan fuera;
React, tablas y módulos se abren en niveles posteriores.

```mermaid
flowchart LR
    V["Visitantes, remitentes y consumidores"]
    G["Administrador General"]
    A["Administrador del Zoológico"]
    C["Colaborador"]
    SYS["Plataforma web del Zoológico La Totorilla"]
    SUP["Supabase: identidad, datos y archivos"]
    GOOGLE["Google: identidad institucional"]
    MAIL["Resend: copia por correo condicionada"]
    V -->|Información, mapa, fichas, Nosotros y formularios| SYS
    G -->|Gestión e invitación de niveles inferiores| SYS
    A -->|Gestión e invitación de colaboradores| SYS
    C -->|Bienvenida y cierre de sesión| SYS
    SYS <-->|Sesiones, persistencia y archivos| SUP
    SYS <-->|Inicio de sesión mediante Supabase Auth| GOOGLE
    SYS -. Si está configurado .-> MAIL
```

| Actor / sistema | Frontera y condición |
|---|---|
| Visitante | Información pública sin cuenta; Mesa de Partes obtiene sesión para el envío. |
| Consumidor | Hoja sin cuenta obligatoria, solo con servicio habilitado y datos válidos. |
| General | Gestión administrativa; no se crea otro general mediante la API. |
| Administrador del Zoológico | Gestión administrativa; solo puede invitar/revocar colaboradores. |
| Colaborador | Membresía reconocida, sin CRUD administrativo ni tareas especializadas implementadas. |
| Supabase | Un PostgreSQL compartido, Data API, Auth y Storage; no una BD por módulo. |
| Google | Identidad, no autorización automática por dominio. |
| Resend | Intento de envío; aceptación por proveedor no garantiza entrega. |

No existe un participante de comunidad fotográfica activo. El perfil público de
un trabajador tampoco es una cuenta administrativa. El responsable técnico
opera los proveedores fuera de los permisos de autoservicio de la web.

Vercel y Cloudflare se describen como infraestructura en C2, no como personas.
Este diagrama no certifica disponibilidad, configuración externa ni validación institucional.
