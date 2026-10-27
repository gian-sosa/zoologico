# Segunda etapa de auditoría — cierre local

Veredicto inline: **apto para revisión local, sin despliegue**. No se reemplaza la identidad ni se cambian estilos o permisos. El cambio de UI consiste en estados reales de cierre de sesión y recuperación de errores.

AuthProvider real bajo StrictMode con Supabase simulado: errores devueltos/rechazados, con y sin evento de salida, reintento, concurrencia, autorización tardía y redirecciones. El guard conserva el acceso interno para visitantes y coordina la salida confirmada a Inicio. Navbar móvil/escritorio y opciones OAuth comprobados sin autenticación real.

Inspección visual de error de cierre en Acceso interno a 390 y 1440px: contenido legible, reintento visible, sin desbordamiento; se conservan tipografía, paleta y navbar compartido. Evidencia temporal: `C:/Users/gian/AppData/Local/Temp/opencode/security-logout-error-390.png` y `security-logout-error-1440.png`. No se generaron activos de diseño ni se repararon sidecars preexistentes.

Build y 61 pruebas Node correctos; detector sin hallazgos en UI; lint focalizado sin errores, con advertencias existentes. Las cabeceras se probaron localmente en ocho rutas compiladas, no en Vercel. Detalle de alcance, regresiones y pendientes en `docs/correcciones-auditoria-etapa2.md`.
