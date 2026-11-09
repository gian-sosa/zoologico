# Mejoras de fiabilidad y experiencia de uso

## Problemas corregidos

| Hallazgo | Cambio |
|---|---|
| Guardar tarifas ejecutaba seis peticiones; un fallo intermedio podía dejar valores parcialmente actualizados. | La API valida todo el lote y lo persiste mediante un único upsert. Restablecer ingreso y parqueo también usa una sola operación. Se mantienen autenticación, membresía y RLS con el JWT del administrador. |
| Un error de lectura dejaba tarifas de referencia listas para guardar. | El editor permanece bloqueado hasta cargar valores vigentes, ofrece reintento y conserva los cambios ante un fallo de guardado. |
| Lecturas antiguas podían sobrescribir la caché después de guardar. | Las lecturas simultáneas se comparten y una escritura confirmada invalida las lecturas anteriores. |
| El navegador admitía importes con más precisión que los dos decimales almacenados. | Cliente y API rechazan fracciones de céntimo; cero sigue siendo explícito. |
| Las marcas de tiempo de documentos se mostraban como fechas vacías. | Fechas de recepción en `America/Lima`, con año; las fechas sin hora conservan su día. |
| El visitante solo tenía acceso a las primeras 100 fotos. | Paginación pública, total real y navegación accesible; solo se firman las imágenes de la página cargada. |
| Comunidad podía anunciar una galería vacía tras una lectura fallida. | Error distinto del estado vacío y acción de reintento. Las actualizaciones automáticas no borran errores de subida. |
| El libro confundía fallo de conexión con servicio no habilitado. | Estado específico y reintento que conserva el formulario. Se comprueba la estructura de configuración y constancias. |
| Los destinos de acceso solo comprobaban el primer carácter; los fallos OAuth podían rechazar promesas sin mostrar ayuda. | Validación de rutas locales, caducidad del destino y errores recuperables. |
| Las anclas de React Router desmontaban el contenido del mapa. | El límite de errores se reinicia al cambiar de página, conservando búsqueda y zoom al navegar dentro de ella. |
| El panel descargaba el editor completo de fauna y la bandeja de reclamaciones al abrir el resumen. | Carga diferida por sección, con indicador local. |
| La navegación repetida dificultaba el acceso al contenido con teclado. | Enlace de salto visible al recibir foco. |
| El lector HTTP medía caracteres si recibía cadenas UTF-8. | El límite se aplica siempre a bytes. |

Los envíos HTTP de tarifas, fotos, documentos y reclamaciones tienen tiempos de espera acotados y no se reintentan automáticamente. Los mensajes de conexión interrumpida distinguen una operación no confirmada de un rechazo confirmado.

## Verificación reproducible

- `npm test`: reglas, contratos API, permisos, arquitectura, caché, redirecciones y fechas; incluye regresiones para los cambios.
- `npm run build`: TypeScript y compilación de producción.
- `npm run lint`: fuentes, API, scripts y pruebas de la aplicación; excluye herramientas de terceros alojadas en el repositorio.
- `npx playwright install chromium` y `npm run test:browser`: inicia un Vite local, ejecuta React real con servicios simulados y cierra el servidor al terminar. Prueba carga fallida/reintento, lote único, doble clic, borrador entre secciones, 205 fotos en tres páginas, error OAuth, foco y conservación de formularios/búsqueda/zoom.
- Viewports del navegador: 320, 390, 768 y 1440 px. `TEST_SCREENSHOT_DIR` guarda capturas opcionales; `PLAYWRIGHT_CHANNEL=chrome` usa Chrome instalado.
- CI incorpora los flujos de navegador y también se activa para `main` y `master`.

## Alcance

La mejora utiliza las tablas existentes y no requiere una migración. El nuevo frontend y la API de tarifas deben desplegarse juntos para utilizar `save-many`; los contratos individuales anteriores siguen disponibles.

Las verificaciones de esta revisión son locales y simuladas en las integraciones. La entrega de correo, OAuth real, permisos de una base remota y el despliegue de producción no se han certificado con estas pruebas. La validación institucional del contenido y los recursos provisionales continúa documentada en `PRODUCT.md`.
