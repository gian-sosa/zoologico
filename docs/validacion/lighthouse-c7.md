# Lighthouse: medición reproducible de laboratorio (C7-CA3)

## Alcance y reproducción

Se miden Inicio (`/`), el directorio y croquis de Explorar (`/explorar`),
y el tarifario de Entradas (`/entradas`). Son navegaciones iniciales; no
certifican vistas autenticadas ni todos los estados de los formularios.
La suite específica de interfaz verifica esos estados por separado.

Con Node.js 24, en la raíz del repositorio:

```sh
npm ci
npx playwright install --with-deps chromium
node scripts/verify-lighthouse-c7.mjs
```

El script compila una distribución de producción nueva en una carpeta temporal
y la sirve en localhost. Usa el catálogo, los recintos y las tarifas del
PostgreSQL desechable de la suite E2E; no carga archivos `.env` ni usa
cuentas de producción. El navegador desactiva la resolución DNS externa y
el cliente de persistencia del backend solo admite el servidor local. En
particular, esta vista previa no dispone de los scripts de telemetría que
provee el alojamiento de producción; si aparecen en el diagnóstico, no
se atribuyen al tráfico real del sitio.

El perfil móvil usa los ajustes predeterminados de Lighthouse, incluido
el *throttling* simulado. Escritorio usa su preset oficial. Se realizan
en serie tres navegaciones por combinación (18 muestras en total).
`PLAYWRIGHT_EXECUTABLE_PATH` o `CHROME_PATH` permiten seleccionar un
Chromium local; para comparar revisiones se debe mantener la misma versión
de Chrome, Lighthouse y un entorno de ejecución comparable. Puede usarse
`LIGHTHOUSE_SOURCE_ROOT` para apuntar a otro checkout con sus dependencias,
`LIGHTHOUSE_LABEL` para etiquetar la revisión y `LIGHTHOUSE_OUTPUT` para
separar los resultados. No sobrescribir una corrida anterior si se quiere
conservar su evidencia.

## Lectura de resultados

- Cada combinación ruta/perfil contiene tres archivos HTML y tres JSON
  completos que genera Lighthouse. El resumen `resumen.json` conserva
  cada puntuación, las métricas y las medianas de los tres valores.
- Se informan rendimiento, accesibilidad, buenas prácticas y SEO. La meta
  orientativa es 90/100 por categoría; no es un bloqueo de CI. Un error
  del navegador o una navegación incompleta no se declara medición aprobada.
- LCP, CLS, FCP y TBT son mediciones de laboratorio. TBT no es INP. Los
  resultados no reemplazan los datos de campo ni una revisión manual de
  accesibilidad. Una puntuación alta no certifica conformidad WCAG.
- Los reportes no se versionan junto al código; conservarlos como
  artefactos o en el expediente de evidencias con su revisión y fecha.

Consulta la [documentación de Lighthouse](https://developer.chrome.com/docs/lighthouse/overview/)
y la [diferencia entre datos de laboratorio y campo](https://web.dev/articles/lab-and-field-data-differences).
