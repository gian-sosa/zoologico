# Protocolo exploratorio de usabilidad: criterio 7

**Estado: preparado; sin participantes, observaciones ni puntajes registrados.** Este protocolo corresponde a C7-CA4, AC04 y EQ-04. Los informes de Playwright, axe y Lighthouse no reemplazan las sesiones con personas. La muestra es exploratoria y no representa a toda la población.

## Preparación de las sesiones

- Reclutar a **seis visitantes potenciales** y **cuatro personas con tareas de administración o experiencia equivalente**. Preferir variedad de familiaridad digital y, para el grupo visitante, al menos tres sesiones en teléfono físico. Repartir dispositivos según los usos habituales del grupo, sin cambiar durante una sesión.
- Usar una revisión identificada del **entorno de ensayo**, con datos ficticios, integración de identidad simulada y estados iniciales restaurables. Verificar antes las tarjetas y los textos con un ensayo técnico que no cuenta como sesión. Preparar dos identidades de prueba de rol administrador, contraseñas o enlaces de prueba si el entorno los necesita, y una reclamación, solicitud y ficha de ensayo predeterminadas.
- El personal prueba con el rol administrador del zoológico en ensayo. No se piden cuentas personales, no se examina OAuth real y no se prueba ningún envío, cambio o escritura en producción. Mesa de Partes y Libro entran en el recorrido solo con un formulario servido por el entorno de ensayo; no hay entrega real de documentos, correo ni notificaciones.
- Registrar revisión, fecha, ámbito y perfil de dispositivo sin identificadores. Usar códigos aleatorios o secuenciales `V01–V06` y `P01–P04`; no registrar nombres, correos, identificadores institucionales, IP, voz o pantalla. Obtener consentimiento voluntario previamente mediante la modalidad institucional aplicable; separar cualquier constancia de consentimiento de la planilla. Se puede abandonar sin consecuencias. Guardar los registros en un espacio restringido fuera de Git, publicar solo agregados y notas redactadas y eliminar los datos crudos según el plazo informado y acordado.
- Reservar 20–30 minutos. Usar el mismo guion y los mismos datos iniciales para el mismo grupo. Restablecer vista, sesión y entorno entre personas. Alternar el orden de tareas independientes si se mantiene la situación inicial; no alterar el orden de requisitos previos.

## Guion y tareas

**Inicio:** «Evaluamos el sitio, no tus habilidades. Completa cada tarea como lo harías normalmente. Puedes decir en voz alta qué esperas que ocurra. Si no sabes cómo seguir, avísame. No uses información ni cuentas reales». Leer el objetivo, no decir dónde hacer clic ni confirmar si cada paso es correcto durante el intento. La persona facilitadora conserva una clave de respuestas derivada de los datos de la revisión probada.

| Tarea | Perfil | Consigna neutral | Resultado verificable |
|---|---|---|---|
| V1 | Visitante | Quieres ver al puma antes de ir. Busca su ficha, indica si se puede visitar y dónde lo comprobarías. | Encuentra la ficha correcta y reconoce el estado mediante texto, no solo color. |
| V2 | Visitante | Al entrar al parque quieres ubicar el recinto señalado en la tarjeta de tarea. Encuéntralo e identifica la especie indicada. | Abre el croquis y localiza recinto y especie correctos; se anota si usa zoom o alternativa sin arrastrar. |
| V3 | Visitante | Planificas una visita con un adulto y una moto. ¿Cuánto cuesta cada concepto? | Identifica las dos tarifas vigentes en el entorno; no confunde categorías. |
| V4 | Visitante | Necesitas enviar una solicitud sobre una visita educativa. Registra la solicitud con la ficha de datos ficticios. | Envía en Mesa de Partes de ensayo y reconoce la confirmación. Sin archivos reales. |
| V5 | Visitante | Quieres dejar constancia de un problema ocurrido en una visita ficticia. Usa la tarjeta y conserva el número de la hoja. | Completa el Libro en ensayo, ve la constancia y encuentra el número. |
| P1 | Personal | Con la identidad de ensayo ya iniciada, cambia un aviso público de la ficha de prueba sin alterar su publicación. | Encuentra la ficha correcta, guarda el aviso y confirma que persiste tras recargar. |
| P2 | Personal | Se actualizará un único precio. Aplica en ensayo el valor de la tarjeta y comprueba que quedó guardado. | Cambia solo la tarifa objetivo; reconoce confirmación y valor correcto. |
| P3 | Personal | Busca la solicitud y la hoja de reclamación indicadas en la tarjeta. Indica los asuntos y si es posible consultar la constancia. | Encuentra ambos registros sintéticos en sus respectivas bandejas. |
| P4 | Personal | Termina tu turno. Deja el navegador sin acceso al panel de ensayo. | Cierra sesión y el panel deja de mostrar su contenido; no se prueba autorización de producción. |

Para V4 y V5 entregar por escrito únicamente datos sintéticos y no guiar sobre validaciones. Si el sistema generara una entrega real, cancelar antes de enviar y registrar la causa como tarea no iniciada; repetir solo tras corregir el entorno.

**Registro de tareas:** iniciar cronómetro al concluir la lectura y detenerlo cuando se alcance el resultado o se cierre la tarea (máximo 180 s por tarea). Registrar `exito_sin_ayuda`, `exito_con_ayuda`, `fallo`, `bloqueo` o `no_iniciada`. Pedir que exprese qué espera antes de intervenir; cualquier indicación orientadora, incluso una sola pista, invalida el éxito sin ayuda. Contar como error cada acción incorrecta que haga retroceder o corregir, incluida una validación disparada por un campo incorrecto, pero no el simple tiempo de búsqueda. Clasificar `bloqueo` si un problema observado de interfaz o acceso en el entorno impide continuar razonablemente; si median tiempo agotado, abandono o resultado incorrecto sin ese impedimento, clasificar `fallo`. No recodificar un primer intento tras enseñar la solución. Registrar notas cortas sin citas identificables.

## SUS validado en español

Después de **todas** las tareas, y antes de debatir la interfaz, entregar los diez ítems de la [versión española validada, anexo multimedia 2](https://humanfactors.jmir.org/2020/4/e21161/#app2). Si el enlace abre el artículo, ir a «Multimedia Appendix 2» y descargar el cuestionario en DOCX. Usar sus ítems en su orden, sin reformularlos; respuestas de 1 (totalmente en desacuerdo) a 5 (totalmente de acuerdo). Pedir que valore el recorrido usado y no una tarea aislada; no sugerir respuestas.

Puntuación individual: a cada ítem impar se le resta 1 a la respuesta; en cada ítem par se resta la respuesta de 5. Sumar las diez contribuciones y multiplicar por 2,5. El resultado está entre 0 y 100, **no es un porcentaje**. No imputar faltantes: la sesión con SUS incompleto queda fuera del promedio; reportar la cantidad de SUS válidos y la falta de respuestas.

Sevilla-Gonzalez, M. D. R., Moreno Loaeza, L., Lazaro-Carrera, L. S., Bourguet Ramirez, B., Vázquez Rodríguez, A., Peralta-Pedrero, M. L., & Almeda-Valdes, P. (2020). Spanish version of the System Usability Scale for the assessment of electronic tools: Development and validation. *JMIR Human Factors, 7*(4), e21161. https://doi.org/10.2196/21161

## Planilla y cálculo reproducible

1. Copiar la [plantilla de visitante](plantilla-usabilidad-c7-visitante.json) o la [de personal](plantilla-usabilidad-c7-personal.json) para cada sesión en un directorio privado fuera del repositorio. Cambiar `codigo`, identificar `fecha` (AAAA-MM-DD), `revision` (SHA de 7 a 40 caracteres hexadecimales) y `dispositivo` (`telefono`, `tableta` o `escritorio`). Los contenidos iniciales son campos vacíos, no respuestas ni resultados.
2. Completar una entrada por tarea asignada. Para una tarea iniciada, anotar segundos, errores y ayudas (recuentos enteros no negativos). Para `no_iniciada`, dejar los tres campos en `null` y registrar el motivo sin identificar a nadie. Las respuestas SUS son diez números o `null` cuando la persona no responde.
3. Ejecutar con Node.js desde la raíz del repositorio:

   ```sh
   node scripts/c7-sus.mjs /ruta/privada/sesiones/*.json > /ruta/privada/resumen-c7.json
   ```

El resumen imprime agregados por tarea, tiempo mediano de los éxitos sin ayuda, errores observados, número de tareas asistidas, bloqueos y SUS válidos/promedio por grupo y total. El éxito sin ayuda se divide entre tareas **iniciadas**, no entre participantes, y las no iniciadas se informan por separado. La meta global exige seis visitantes, cuatro integrantes de personal, diez SUS completos y todas las tareas previstas iniciadas. Con menos evidencia se muestran cifras parciales cuando existen, pero las metas siguen **no evaluables**. No extrapolar diferencias pequeñas entre perfiles.

## Tabla para la monografía

**Tabla X**  
*Evaluación exploratoria de usabilidad de la plataforma La Totorilla*

| Indicador | Numerador/denominador o unidad | Meta de C7-CA4 | Resultado |
|---|---|---|---|
| Sesiones incluidas | Visitantes y personal | 6 visitantes y 4 de personal | Pendiente de reclutamiento |
| Éxito sin ayuda | Éxitos sin ayuda/tareas iniciadas (%) | ≥ 90 % | No medido |
| Bloqueos | Tareas con bloqueo (n) | 0 | No medido |
| SUS general y por perfil | Media en puntos 0–100 (n válido) | General ≥ 80 puntos | No medido |
| Tiempo | Mediana en segundos por tarea (éxitos sin ayuda) | Descriptivo | No medido |
| Errores y asistencia | Errores observados y tareas asistidas (n) | Descriptivo | No medido |

*Nota.* Protocolo exploratorio. Registrar revisión probada, fecha, entorno, número de tareas iniciadas y no iniciadas, y SUS incompletos. Los objetivos son metas, no resultados. No incluir códigos individuales ni archivos de sesión en la monografía o Git.
