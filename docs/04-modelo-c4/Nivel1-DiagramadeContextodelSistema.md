# Modelo C4 · Nivel 1: Contexto del sistema

[Índice](../README.md) · [C2 · Contenedores](Nivel2-DiagramadeContenedores.md)

## Propósito

Identificar **personas y sistemas externos** que interactúan con la **Plataforma Web del Zoológico La Totorilla**. En C1 se dibuja **una sola caja para el sistema**; no se incorporan React, Node.js, tablas ni módulos internos. El diagrama mantiene el criterio visual de las láminas: usuarios a la izquierda, plataforma al centro y dependencias externas a la derecha.

## Diagrama C1 · Contexto (Mermaid para GitHub)

```mermaid
flowchart LR
  subgraph PERSONAS["Usuarios del sistema"]
    VIS["Visitantes<br/>Consultan especies, recintos, mapa y tarifas"]
    ADM["Administrador autorizado<br/>Gestiona catálogo, fotos, tarifas y bandejas"]
    PER["Personal del zoológico<br/>Apoya la atención y actualización de información"]
  end
  SYS["PLATAFORMA WEB<br/>Zoológico La Totorilla<br/>Consulta, participación, documentos y reclamaciones"]
  subgraph EXTERNOS["Sistemas externos"]
    SUP["Supabase<br/>Autenticación, PostgreSQL y Storage"]
    GOOG["Google<br/>Proveedor OAuth institucional"]
    RES["Resend<br/>Copia por correo, si está configurado"]
  end
  VIS -->|"Consulta información / participa"| SYS
  ADM -->|"Administra y modera"| SYS
  PER -->|"Realiza funciones autorizadas"| SYS
  SYS <-->|"Sesiones, datos y archivos"| SUP
  SYS <-->|"Inicio de sesión con Google"| GOOG
  SYS -. "Correo opcional" .-> RES
  classDef main fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a
  classDef ext fill:#f3e8ff,stroke:#8b5cf6,color:#581c87
  class SYS main
  class SUP,GOOG,RES ext
```

## Actores y relaciones

| Elemento | Interacción | Condición |
|---|---|---|
| Visitante | Consulta el croquis, especies, recintos, horarios, tarifas, fichas y fotos aprobadas. | Mayoritariamente público; fotos y documentos requieren sesión. |
| Administrador | Gestiona fichas/recintos, modera fotografías, actualiza tarifas y revisa bandejas. | Identidad y membresía administrativa explícita (no basta el correo). |
| Personal del zoológico | Apoya la atención y puede operar funciones administrativas habilitadas. | No existe un rol autónomo «personal» con permisos universales: las operaciones protegidas requieren autorización. |
| Supabase | Auth, PostgreSQL, Storage y RLS/RPC. | Plataforma externa, no otra aplicación propia. |
| Google | OAuth de inicio de sesión institucional. | Se usa a través de la configuración de identidad; no concede por sí solo permisos. |
| Resend | Copias de reclamaciones por correo. | **Código de integración presente**, funcionamiento condicionado a variables de entorno y servicio habilitado. |

## Límite de C1

- No mostrar los cinco módulos dentro de la caja: corresponden a **C3**.
- No presentar Vercel como actor de negocio: el despliegue se explica en **C2**. Analytics y Speed Insights son herramientas de observabilidad que pueden mencionarse en C2.
- No mostrar pasarela de pagos, servicios de entrega física, Redis o microservicios: no están implementados.
- El nivel C1 **no demuestra** que la plataforma esté en producción: representa el contexto del código.

> **Para exponer:** «En C1 vemos al Zoológico La Totorilla como un solo sistema: quién lo usa, qué obtiene y de qué servicios externos depende, sin entrar todavía en sus tecnologías o componentes internos».
