# Modelo C4 · Nivel 1: Contexto del sistema

[Índice](../README.md) · [C2 · Contenedores](Nivel2-DiagramadeContenedores.md)

## Objetivo

Mostrar **Zoológico La Totorilla como un solo sistema**, indicando sus usuarios y dependencias externas. **No** mostrar React, módulos, tablas, endpoints ni carpetas en C1: corresponden a niveles más profundos.

## Diagrama de contexto (Mermaid)

```mermaid
flowchart LR
    V["Visitante<br/>consulta fauna, mapa y tarifas"] -->|"Navega y consulta"| Z["Plataforma web<br/>Zoológico La Totorilla"]
    P["Participante / remitente<br/>fotos y documentos"] -->|"Presenta contenidos"| Z
    C["Consumidor / representante<br/>reclamaciones"] -->|"Presenta hoja"| Z
    A["Personal autorizado<br/>gestión y moderación"] -->|"Administra"| Z
    Z -->|"Sesiones, datos y archivos"| S["Supabase<br/>servicios gestionados"]
    S -->|"OAuth institucional"| G["Google Identity"]
    Z -. "Copias por correo<br/>si está configurado" .-> M["Resend"]
```

## Explicación de las relaciones

| Elemento | Qué aporta | Restricción |
|---|---|---|
| Visitantes | Información educativa y de visita; rutas públicas por especie. | El QR físico por cada especie se verifica fuera del software. |
| Participantes/remitentes | Fotografías y solicitudes con adjuntos. | Sesión y políticas de cuotas/privacidad. |
| Consumidor/representante | Hoja de reclamación imprimible. | Validación y configuración institucional habilitada. |
| Administrador | Gestión de fauna, recintos, tarifas, fotos y bandejas. | Identidad institucional y membresía explícita. |
| Supabase | Auth, PostgreSQL y Storage. | El equipo configura las políticas y el esquema, no administra el servicio completo. |
| Google | Autenticación federada del personal. | OAuth no concede automáticamente permisos de administrador. |
| Resend | Solicita envío de copia de la hoja. | Integración condicionada; aceptación no equivale a entrega. |

## Qué queda fuera del contexto

La plataforma **no** incluye venta online de entradas, facturación, pasarela de pagos, una red de microservicios ni colas Redis. Vercel se explicará en C2 como plataforma de despliegue, no como actor de negocio.

**Frase para la exposición:** «En C1 mostramos quién utiliza la plataforma y de qué sistemas depende; no nos interesa todavía cómo están implementados sus componentes internos».
