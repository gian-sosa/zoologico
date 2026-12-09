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

## Incremento SDD: RF20 y autorización del personal

**Línea base:** `0d18958` (main). **Motivo:** RF20 aún remite a una prueba
SQL manual cuyo fixture de personal antecede a la jerarquía vigente.
El incremento aporta una prueba repetible, no una nueva función de negocio.

| Criterio | Dado / cuando / entonces |
|---|---|
| RF20-CA1 | Dada una hoja sintética, el rol público sin sesión no tiene permiso de lectura y una sesión sin membresía administrativa no recibe esa fila. Un colaborador tampoco la recibe. |
| RF20-CA2 | Dada la misma hoja, el Administrador General y el Administrador del Zoológico pueden leerla. El acceso se comprueba contra PostgreSQL, no solo con la visibilidad de la bandeja. |
| RF20-CA3 | El rol de servicio de la aplicación conserva la hoja original: no puede modificarla ni borrarla. Se conserva la comprobación de idempotencia existente. |
| RF20-CA4 | El contrato SQL de `manage_staff` reserva la ejecución al rol del servidor; los roles de cliente no tienen ese permiso. La autorización de negocio conserva los niveles definidos en RF27–RF30. |

**Diseño.** HU14 → RF20 → AC01 (seguridad) y AC06 (integridad).
Se mantiene ADR-004: React presenta la bandeja, las políticas de fila y los
permisos en Supabase PostgreSQL controlan el acceso; el backend Node sigue
gestionando personal mediante el RPC existente. Se adapta la suite SQL
existente: una cuenta de cada perfil con datos sintéticos; el General se
prepara antes de la migración jerárquica y los dos roles inferiores se
preparan con invitaciones e identidades de prueba. Se ejecutan las migraciones
reales necesarias en PGlite, que el proyecto ya usa. El arnés solo provee los
objetos mínimos de plataforma, no sustituye las políticas ni las funciones
del repositorio. No llama a una instancia remota, no usa datos reales y no
verifica OAuth, PostgREST ni el despliegue de producción.

**Tareas y orden.**
1. Registrar especificación, aceptación y diseño en este commit.
2. Automatizar la suite SQL y comprobar RF20-CA1–CA4; conservar los demás
   controles de regresión de la suite.
3. Cambiar código de aplicación o esquema solo si la prueba demuestra un
   incumplimiento del comportamiento especificado.
4. Ejecutar pruebas unitarias, integración, arquitectura, SQL, build y lint;
   enlazar aceptación, código, prueba y resultado en la matriz existente.
5. Abrir el PR con el orden de commits y comprobar la integración continua.
   Verificar la vista previa si el flujo existente la genera; no fusionar ni
   desplegar a producción.
