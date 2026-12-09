# Criterio 10: dominio, DNS y CDN

**Fecha de observación:** 9 de diciembre de 2026 (UTC). **Proyecto:** Zoológico La Totorilla, revisión productiva observada `6c4d9a9`. **Host principal:** `https://www.zoototorilla.lat`. Las verificaciones son lecturas puntuales; no se modificaron Cloudflare, Vercel, Supabase, registrador, políticas TLS ni datos.

## Resolución y entrega

```mermaid
flowchart LR
    U["Navegador del visitante"]
    R["Resolutor recursivo"]
    P["Delegación .lat"]
    C["Cloudflare: DNS autoritativo<br/>A raíz / CNAME www · DNS-only"]
    V["Vercel: TLS, CDN y hosting"]
    A["SPA React y recursos estáticos"]
    N["API Node modular"]
    S["Supabase: Auth, PostgreSQL y Storage"]
    U -. "1 · consulta DNS" .-> R
    R -. "resuelve la delegación" .-> P
    P -. "NS" .-> C
    C -. "destino de resolución" .-> R
    U -->|"2 · HTTPS directo a Vercel"| V
    V --> A
    V --> N
    A -->|"HTTPS a servicios habilitados"| S
    N --> S
```

Cloudflare responde DNS; **no hay proxy naranja** para estos dos registros. El tráfico web termina en Vercel, sin pasar por Cloudflare como proxy de esta zona. Supabase no es un CDN interpuesto para el HTML o los bundles, aunque sirve sus propios objetos y API. Workers Builds, si aparece en otro check, no prueba que el dominio apunte a un Worker. Este modelo coincide con [la explicación de DNS-only de Cloudflare](https://developers.cloudflare.com/dns/proxy-status/) y con [la recomendación de Vercel de usar www con CNAME y redirigir la raíz](https://vercel.com/docs/domains/working-with-domains/deploying-and-redirecting).

| Dato | Raíz | www |
| --- | --- | --- |
| Estado Cloudflare | Zona activa | Misma zona |
| Registro web configurado | A → `216.198.79.1` | CNAME → `b0518fc16b6d2429.vercel-dns-017.com` |
| Proxy / TTL configurado | Solo DNS / Auto (`ttl=1` en el API) | Solo DNS / Auto (`ttl=1` en el API) |
| Vercel proyecto `zoologico` | Verificado; redirección 308 a www | Verificado; principal, sin redirección a otro host |
| Coincidencia | A incluido entre los destinos rank 1; sin conflicto | CNAME coincide con rank 1; sin conflicto |
| IP IPv4 vista al resolver | `216.198.79.1` | Resolución vía CNAME; no se configuran A propios de www |

Los resolutores DoH Cloudflare, Google y Quad9 devolvieron los mismos NS (`carrera.ns.cloudflare.com`, `ernest.ns.cloudflare.com`), A y destino CNAME. Los TTL recursivos son valores observados y pueden decrementar; Auto no significa un segundo. Confirmación independiente de delegación: [RDAP del registro .lat](https://rdap.centralnic.com/lat/domain/zoototorilla.lat), servicio publicado en el [bootstrap RDAP de IANA](https://data.iana.org/rdap/dns.json). La zona tiene DNSSEC deshabilitado y RDAP indica que la delegación no está firmada; no se observó DS. No se observaron CAA en los nombres consultados; su ausencia no prueba error ni invalida el certificado. No se consultaron ni editaron registros de correo.

## HTTP, HTTPS y navegación

Prueba representativa: `/fauna/alpaca?evidencia=c10`. Se conservan la ruta y el parámetro. No se observó un bucle.

| Entrada | Respuesta observada |
| --- | --- |
| HTTP raíz | 308 a HTTPS raíz, 308 a HTTPS www, 200 |
| HTTP www | 308 a HTTPS www, 200 |
| HTTPS raíz | 308 a HTTPS www, 200 |
| HTTPS www | 200 directo |

La combinación HTTP raíz tiene dos saltos por escalamiento a HTTPS y normalización de host. No se cambió la configuración para reducir un salto de una entrada no canónica. En el reporte de shell se distingue un `200 Connection established` del proxy de egress del HTTP real. En HTTPS fueron visibles HSTS (`max-age=63072000`), CSP, política CSP Report-Only, `X-Content-Type-Options: nosniff` y `Referrer-Policy: strict-origin-when-cross-origin`. HSTS observado no implica preload. No se cambió HSTS, CSP ni la política SSL. El ajuste Cloudflare «Full» es de su proxy y **no acredita el certificado del sitio DNS-only**.

- Chromium público: Inicio, Explorar y Alpaca cargaron directamente con HTTP 200 y contenido React visible. `canonical` y `og:url` renderizados coinciden con www y su ruta; el HTML de entrada de la SPA declara la raíz por defecto antes de ejecutar React. El alias histórico `/animales/alpaca` devolvió documento 200 y React navegó a `/fauna/alpaca`; no fue un 308 de infraestructura.
- El **QR original de Alpaca** se decodificó sin modificarlo: `https://www.zoototorilla.lat/fauna/alpaca`. Se verificó ese QR y su ficha, no una lista inventada de códigos impresos.
- No hubo eventos de contenido mixto en CDP ni avisos de consola en tres vistas, con métodos ajenos a lectura y orígenes ajenos al alcance bloqueados. No se verificaron pantallas con sesión ni descarga de archivos privados.
- `/api/fauna` devolvió JSON de catálogo público; la auditoría guarda solo tamaños, estructura y recuentos. `/api/claims` solo consulta si el formulario público está disponible; no hace un envío. Analytics y Speed Insights se verifican por disponibilidad de scripts, no por series de usuarios. No se iniciaron sesiones, formularios, OAuth ni correo. El código OAuth usa `window.location.origin` para el retorno; la allowlist efectiva de Supabase/Auth y el callback en Google no se verificaron con privilegios de consola.
- El entorno local usa un intermediario TLS y su certificado **no** se reporta como el del servidor. El job separado hace conexión TLS directa verificando nombre y cadena de ambos hosts; los resultados observados (emisor, SAN, fechas y cadena o motivo de indisponibilidad) están en su JSON. Un estado parcial de conectividad no equivale a certificado fallido.

## Evidencia de CDN

Se extrajeron las referencias del HTML publicado, no de nombres inventados. JS, CSS e imagen recibieron 200 y sus MIME correctos. Encabezados `X-Vercel-Id` y `X-Vercel-Cache` permiten identificar la entrega observada; no se atribuye el `Server: envoy` del entorno local al CDN. `Age`, `Content-Encoding`, longitudes declaradas y tamaños se reportan por recurso. Los encabezados identifican el borde que atendió una solicitud, no prueban pruebas geográficas múltiples ni una tasa de aciertos. [Vercel CDN](https://vercel.com/docs/cdn) · [Vercel CDN Cache](https://vercel.com/docs/caching/cdn-cache).

## Reproducción y alcance

- `node scripts/verify-public-domain.mjs`: JSON y Markdown en `artifacts/domain` o `DOMAIN_REPORT_DIR`. Hasta 26 peticiones web GET, 27 DNS DoH y dos conexiones TLS con tiempos acotados. Solo se permiten ambos hosts en HTTP y destinos del HTML en rutas y tipos esperados. No hay cookies, credenciales, escrituras, reintentos automáticos ni bypass de caché. Ante una indisponibilidad transitoria, se conserva estado parcial y se puede repetir una vez por separado.
- `node --test tests/domain-delivery.test.mjs`: cuatro pruebas offline (redirecciones, invalidaciones de destino, recursos y DNS binario). El job `validate` mantiene todas las suites y el nombre exigido por Vercel.
- `production-smoke.yml` conserva su comprobación estricta de revisión/API y añade evidencia, sin convertir fallos parciales de DNS en bloqueos del despliegue. El job separado de diagnóstico en PRs internos y ejecución manual publica `evidencia-dominio-criterio-10`. No publica una revisión ni cambia infraestructura. El análisis de invalidación/caché exhaustiva se reserva para el criterio 11.
