# Primera etapa de auditoría — revisión local

Veredicto inline: **ship para revisión local**, sin despliegue y sin considerar cerrada la auditoría de seguridad.

Se preservan identidad, navegación, contenido educativo, rutas, validaciones de servidor y permisos. Las adiciones de interfaz se limitan a información de estado, recuperación, paginación y acciones ya previstas en la auditoría.

Pruebas de navegador con fixtures: tarifas vacías/cero explícito, dobles clics, 255 documentos, página 5, borrado parcial con selección estable y un refresco; recuperación del error de fotos; tabs administrativos y mapa a 320, 390, 768 y 1440px; zoom y ubicación; metadatos; barrera de error de chunk y navegación posterior. Sin errores JS inesperados. El fallo deliberado del chunk se prueba en otro contexto.

Inspección visual de capturas temporales de administración y mapa; no desbordamiento de página en los tamaños verificados. Axe no detecta el aviso `target-size` en el mapa después de separar los puntos de 24px. El gesto de desplazamiento es nativo y no se afirma verificación en hardware táctil físico.

Evidencia temporal: `C:/Users/gian/AppData/Local/Temp/opencode/hardening-results.json`, `hardening-map-390.png`, `hardening-admin-1440.png`. Guía durable y pendientes: `docs/correcciones-auditoria-etapa1.md`. Recursos derivados con manifiesto en `public/animals/provenance.json`; originales conservados. No se repara el sidecar de diseño preexistente.

Cierre: 58 pruebas de Node superadas, build correcto y detector sin hallazgos en los archivos de UI modificados. Lint con seis advertencias preexistentes, sin nuevas advertencias de esta etapa. Regresión adicional del catálogo compilado: 126 combinaciones ruta/ancho y 57 cuestionarios completos, sin errores de navegador observados. Los cambios sensibles y la publicación siguen pendientes de una etapa posterior.
