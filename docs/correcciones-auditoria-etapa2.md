# Auditoría: segunda etapa de correcciones

## Alcance y límites

Cambios locales de bajo impacto: dependencias afectadas por la auditoría, cierre de la sesión actual y cabeceras de seguridad graduales. Se preservan diseño, contenido, rutas, validaciones de API, tablas, políticas RLS y membresía administrativa explícita.

**Sin commit, push ni despliegue.** No se modificaron credenciales, configuración remota de Supabase Auth, firewall, backups ni variables de producción.

## Dependencias

| Paquete | Versión instalada |
| --- | --- |
| Vite | 8.2.4, rango `~8.2.4` |
| Wrangler | 4.153.0 |
| Miniflare, dependencia de Wrangler | 5.20261023.0-beta |
| Undici, dependencia transitiva | 7.30.1 |
| Sharp, deduplicado | 0.35.5 |
| source-map-js | 1.2.2 |

Se actualizó el lockfile sin ejecutar `npm audit fix --force` ni una actualización general de React/Supabase. Miniflare beta es la versión declarada por Wrangler; no se fuerza un override independiente. El volumen de eliminación del lockfile corresponde principalmente a la copia anterior de Sharp y sus binarios opcionales, ahora deduplicados.

Resultado observado de `npm audit --json`: **de seis paquetes con alertas altas a cero vulnerabilidades conocidas reportadas**. Esto no garantiza ausencia de vulnerabilidades desconocidas o fallos de configuración.

Npm avisó de scripts de instalación de esbuild/workerd sin aprobación en la política local. No se amplió esa política. Se verificaron los ejecutables instalados: esbuild 0.28.2, workerd 2026-10-23 y Wrangler 4.153.0, además de la compilación Vite. No se probó un despliegue Cloudflare.

## Cierre de sesión

- `signOutCurrentSession` usa explícitamente `{ scope: 'local' }`: no cierra sesiones de otros dispositivos.
- Se comprueban tanto los errores devueltos por el SDK como las promesas rechazadas. Si falla, se informa que no pudo confirmarse el cierre; no se afirma revocación remota.
- Una única promesa compartida impide repetir el cierre por clics concurrentes. El panel protegido muestra carga mientras se procesa.
- Las lecturas de membresía y eventos diferidos anteriores no pueden volver a conceder permisos tras el cierre.
- El error persiste en Acceso interno con reintento, incluso si el SDK conservó la sesión. No se oculta mediante una redirección automática al panel.
- El guard de administración distingue un cierre confirmado de un acceso no autorizado: el primero vuelve a Inicio; el segundo continúa redirigiendo al acceso interno. Esto evita carreras entre redirecciones del navbar y del guard.
- Se retiró la afirmación no verificada de una duración de ocho horas. No se alteraron expiración, refresh tokens, MFA o inactividad del proyecto remoto.

## Cabeceras en `vercel.json`

Se conserva el rewrite SPA existente. Para todas las rutas se preparan:

- `X-Content-Type-Options: nosniff`.
- Protección contra inclusión en marcos: `X-Frame-Options: DENY` y CSP `frame-ancestors 'none'`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy` para deshabilitar cámara/micrófono web, geolocalización, pagos y USB, funciones que la aplicación no utiliza. No elimina el selector nativo de archivos.
- CSP mínima obligatoria: `base-uri 'self'; object-src 'none'; frame-ancestors 'none'`.
- CSP más completa en **Report-Only**: scripts, conexiones y recursos no se bloquean todavía. No hay colector de reportes configurado; los avisos pueden observarse en el navegador, no se recopilan automáticamente en el servidor.

**No están activas en producción por esta entrega.** Antes de imponer la CSP completa debe validarse en un preview real de Vercel, incluyendo OAuth, imágenes firmadas y analítica; completar los orígenes necesarios y, si se requiere, un colector. La política de reporte puede generar avisos de recursos de desarrollo o del toolbar sin bloquearlos.

## Verificación local

```sh
npm test
npm run build
npm audit --json
npm ls vite wrangler miniflare undici sharp source-map-js
```

- **61 pruebas Node superadas**, incluido el helper de logout y la estructura de las cabeceras.
- Build TypeScript/Vite correcto con Vite 8.2.4.
- Regresión con **AuthProvider real**, React StrictMode y Supabase simulado: promesa única, espera y alcance local; error devuelto y rechazo; fallo con/sin `SIGNED_OUT`; reintento; autorización tardía; eventos anteriores/durante el cierre; fallo durante carga inicial; error visible y navbar a 390/1440px; opciones OAuth preservadas, sin autenticar realmente.
- Regresión de primera etapa en el nuevo servidor Vite: tarifas, 255 documentos, fallos parciales de lotes, fotos, mapa, metadatos y recuperación ante chunk fallido.
- Build servido localmente con las cabeceras configuradas: ocho rutas, formulario de documentos, fuentes, imágenes y reproducción de audio sin errores de ejecución observados.
- Fauna: 126 combinaciones ruta/ancho y los 57 cuestionarios, sobre el build actualizado con esas cabeceras y servicios externos interceptados.
- Lint focalizado sin errores: conserva cuatro advertencias existentes de Auth/Navbar. Detector de interfaz sin hallazgos. `git diff --check` correcto.

El script reproducible `scripts/verify-auth-security.mjs` requiere un servidor Vite nuevo y una instalación externa o local de Playwright con Chrome disponible. No se añadió Playwright como dependencia de producción:

```powershell
# Terminal 1
npm run dev -- --host 127.0.0.1 --port 5186 --strictPort

# Terminal 2: sustituir la ruta por una instalación existente
$env:PLAYWRIGHT_MODULE = 'file:///C:/ruta/a/playwright/index.mjs'
node scripts/verify-auth-security.mjs
```

El navegador bloquea/simula las llamadas externas y de API antes de cargar la aplicación. No se utilizaron cuentas reales ni se escribieron datos remotos. Las capturas son de Chrome con viewports emulados; no acreditan dispositivos físicos ni otros motores.

## Pendientes deliberados

Rate limiting/CAPTCHA/firewall; uniformidad de autorización entre API y RLS; expiración e inactividad verificadas en Auth; análisis antimalware/cuarentena de PDF; trazabilidad persistente; idempotencia y conciliación de documentos; tarifas transaccionales; copias/restauración y políticas institucionales de conservación. No se modifican sin una etapa específica de pruebas y configuración. Las comprobaciones privadas de Vercel anteriormente bloqueadas por 403 siguen sin verificarse.
