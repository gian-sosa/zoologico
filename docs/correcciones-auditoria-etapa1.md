# Auditoría: primera etapa de correcciones

> Continuación: `docs/correcciones-auditoria-etapa2.md` documenta las dependencias, el cierre de sesión y las cabeceras preparados posteriormente. Los pendientes de este documento reflejan el cierre de la primera etapa, no el estado acumulado.

## Alcance

Correcciones de menor riesgo autorizadas tras la auditoría. No se modifican tablas, políticas RLS, permisos, endpoints del servidor, credenciales ni configuración de producción. No se ejecuta un despliegue.

| Incidencia | Cambio |
| --- | --- |
| #8 | Pruebas del mapa compatibles con todas las fichas y comando unificado `npm test`. |
| #3 | Las tarifas vacías o no finitas se rechazan; `0` explícito sigue representando GRATIS. Se bloquea el doble guardado. |
| #14 | Mesa de Partes paginada de 50 en 50 con orden estable y conteo total, sin límite oculto de 200 documentos. |
| #16 | Inicio y Entradas avisan cuando muestran valores de referencia y permiten reintentar la consulta. |
| #17 | Lotes limitados a una selección inicial confirmada, bloqueo inmediato de acciones concurrentes, resultados parciales y un refresco al finalizar. |
| #18 | Lecturas versionadas, descarte de respuestas antiguas y limpieza de errores de lectura cuando se recupera la conexión. Los fallos de escritura no se ocultan al refrescar. |
| #20 | Directorio con ficha y ubicación, puntos de al menos 24px y escala mínima que evita su solapamiento. Zoom y desplazamiento conservados. |
| #21, parcial | Imágenes WebP y miniaturas; originales preservados. Eliminada la hoja de Google Fonts anterior; las fuentes actuales continúan siendo locales. |
| #22 | Barreras de error global y por ruta con recarga explícita, sin bucles de reintento. |
| #23, parcial | Título y descripción por ruta y ficha. No se modifica el estado HTTP 404 ni se introduce SSR/SSG. |

El resumen administrativo distingue fichas educativas de especies taxonómicamente confirmadas, y totales de documentos/fotos de la cantidad cargada en una página.

## Verificación

```sh
npm test
npm run build
```

La suite completa reúne pruebas de `tests/` y `server/`; los servicios se prueban con Supabase y peticiones de escritura simulados. No hace falta una clave privada para ejecutarla.

Resultado local: **58 pruebas superadas y compilación correcta**. El lint del código conserva seis advertencias preexistentes (Auth, Navbar y AnimalSound), sin nuevos hallazgos en los cambios. El detector mecánico sobre las superficies modificadas no devuelve hallazgos.

La comprobación de navegador usa un perfil administrativo ficticio y respuestas interceptadas, no una cuenta real. Incluye un conjunto de 255 documentos, acceso a la página 5, eliminación de 50 IDs con un fallo parcial, bloqueo de clics repetidos y comprobación de un solo refresco por lote. También verifica recuperación del tarifario, moderación, metadatos, zoom, ubicación y recuperación ante un chunk fallido. Los controles se prueban en Chrome con viewports emulados; esto no acredita uso en un dispositivo físico ni otros motores.

La regresión de fauna sobre el build local verifica además 126 combinaciones de ruta/ancho, los 57 cuestionarios completos y su reinicio, curiosidades, recintos compartidos, reproducción/pausa del audio y rutas desconocidas. Sin errores de ejecución observados en esa comprobación.

## Recursos

```sh
npm run optimize:animals
```

Regenera tres imágenes y tres miniaturas desde los PNG existentes. Las imágenes grandes pasan de aproximadamente 2,1–2,3 MB a 66–93 KB y las miniaturas a 13–17 KB. No elimina originales ni cambia las rutas personalizadas que se configuren posteriormente. El manifiesto de procedencia incluye el hash de cada original.

## Pendientes deliberados

Continúan pendientes las actualizaciones de dependencias vulnerables, rate limiting/CAPTCHA, cabeceras de producción, unificación de autorización, expiración/cierre de sesiones, análisis de PDF, idempotencia y conciliación de documentos, auditoría persistente y operaciones transaccionales de tarifas. Requieren una etapa separada de pruebas y, en algunos casos, configuración o migraciones.

Los archivos nuevos aún deben revisarse, versionarse y desplegarse con autorización. El Libro de Reclamaciones requiere los datos legales y la configuración del responsable. Esta entrega no afirma haber corregido esos problemas de producción.
