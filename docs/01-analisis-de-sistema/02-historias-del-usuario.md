# 02 · Historias de usuario y alcance vigente

[Índice](../README.md) · [Actores](01-actores.md) · [Especificación verificable](03-requisitos-funcionales.md)

Se conservan los IDs anteriores para no perder trazabilidad. **Implementado**
indica código y pruebas en el alcance declarado, no aprobación institucional ni
garantía de una integración externa.

| ID | Como usuario quiero… | Aceptación resumida | RF |
|---|---|---|---|
| HU01 | Consultar información y tarifas para planificar la visita. | Información pública; tarifas base identificables si falla la consulta. | RF01, RF02 |
| HU02 | Localizar especies y recintos en el mapa. | Buscar por nombre/número, usar zoom y conservar el contexto al navegar por anclas. | RF03, RF04 |
| HU03 | Abrir la ficha de una especie. | Mostrar ficha publicada; no exponer borradores ni inventar especies desconocidas. | RF05 |
| HU04 | Escuchar recursos y responder cuestionarios. | Recurso disponible y retroalimentación del quiz; reproducción real pendiente de ensayo por dispositivo. | RF06, RF07 |
| HU07 | Iniciar sesión como personal autorizado. | Google institucional más membresía/invitación vigente; sin autoalta por dominio. | RF11, RF27, RF29 |
| HU08 | Actualizar o restablecer tarifas. | Validación completa del lote y persistencia con JWT/RLS; no convertir vacío en cero. | RF12 |
| HU10 | Presentar un documento con PDF opcional. | Validar campos/consentimiento, cuota y archivo; no anunciar recepción completa antes de confirmar. | RF15 |
| HU11 | Consultar, descargar y eliminar documentos autorizados. | Bandeja paginada y URL temporal privada; borrado solo administrativo. | RF16, RF17 |
| HU12 | Registrar una reclamación o queja. | Servicio habilitado, datos válidos e idempotencia; sin cuenta obligatoria. | RF18 |
| HU13 | Imprimir mi hoja y obtener copia cuando corresponda. | Hoja persistida aunque falle el correo; estado de envío explícito. | RF19 |
| HU14 | Consultar reclamaciones como administrador. | Lectura autorizada; no promete enviar respuestas ni marcar atención completa. | RF20 |
| HU15 | Abrir una ficha mediante su URL/QR. | URL pública estable; cobertura física de QR no acreditada. | RF21 |
| HU16 | Crear, editar, publicar, archivar o eliminar fichas. | Validación, autorización y conflicto ante versión obsoleta. | RF22 |
| HU17 | Gestionar recintos y disponibilidad. | Asociaciones válidas y efectos correctos de mantenimiento en la visita. | RF23 |
| HU18 | Asociar imágenes y audio al catálogo. | Formato/tamaño válidos y subida autorizada. | RF24 |
| HU19 | Conocer al equipo del zoológico. | Nombre, ocupación, biografía y foto en Nosotros; error distinto de vacío. | RF25 |
| HU20 | Administrar perfiles del equipo. | Crear/editar/eliminar con permisos; reintentar sin repetir la foto subida. | RF26 |
| HU21 | Invitar personal de nivel inferior. | General invita administrador o colaborador; administrador solo colaborador. | RF28 |
| HU22 | Activar mi invitación al iniciar sesión con Google. | Identidad verificada e invitación vigente de 14 días; el rol no lo elige el cliente. | RF29 |
| HU23 | Revocar un acceso o invitación inferior. | Transacción y auditoría; no revocar nivel igual/superior ni al propio actor. | RF30 |
| HU24 | Ver mi acceso y cerrar mi sesión local. | Colaborador sin CRUD; cierre de sesión con confirmación y errores visibles. | RF27, RF31 |

## Historias retiradas, no reutilizadas

HU05 (subir fotos de visitantes), HU06 (solicitar su retirada) y HU09
(moderación fotográfica) dejaron de formar parte del producto. Sus RF08–RF10
y RF13–RF14 están retirados. Nosotros no es una galería de visitantes.

## Relación funcional

```mermaid
flowchart LR
    V["Visitantes"] --> PUBLIC["Información, mapa, fichas y Nosotros"]
    V --> DOC["Mesa de Partes y reclamaciones condicionadas"]
    G["General y administrador del zoológico"] --> CRUD["Fauna, tarifas, equipo y bandejas"]
    G --> STAFF["Invitar y revocar niveles inferiores"]
    C["Colaborador"] --> SESSION["Bienvenida y cierre de sesión"]
```

La [matriz SDD](03-requisitos-funcionales.md#trazabilidad-rf--implementación--verificación)
detalla qué código y prueba respaldan cada RF y qué comprobaciones siguen siendo manuales.
