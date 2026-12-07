# Especificación de validación aislada para La Totorilla

## Alcance

Validar los criterios 4, 6, 8 y 9 y reforzar evidencia automatizada, sin cambiar contratos HTTP, datos, políticas, despliegue ni comportamiento del sitio. Los criterios 13 (k6) y 15 (informe final) quedan excluidos.

| ID | Criterio | Aceptación observable |
| --- | --- | --- |
| RV-04 | SDD | Registrar esta especificación antes del cambio. Una implementación posterior enlaza requisito, prueba y resultado y permite reconstruir ese orden en Git. |
| RV-06 | E2E | Un navegador abre una ficha pública en la interfaz real. La petición cruza el backend real y lee un catálogo sembrado en PostgreSQL local aislado; los borradores no se muestran en la consulta pública. Documentar qué integraciones no se ejercitan. |
| RV-08 | Escalabilidad frontend/backend | Verificar presupuesto de JavaScript de la entrada y separación del código de rutas en el build; registrar resultados reproducibles y sus límites. No traducir esos resultados en concurrencia demostrada. |
| RV-09 | Escalabilidad de datos | Sembrar dos volúmenes sintéticos distintos en PostgreSQL local, registrar planes de consulta y obtener tiempos observados. Confirmar que una búsqueda crítica puede usar el índice existente, sin ejecutar migraciones remotas ni afirmar capacidad productiva. |

## Condiciones

No usar credenciales, datos ni conexiones de producción. No desplegar. Las mediciones de laboratorio no garantizan latencia ni capacidad en producción. Cualquier hallazgo que requiera cambios operativos se documenta sin aplicarlos.
