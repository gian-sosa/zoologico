# Criterio 11: implementación de caché

## Política y capas

```mermaid
flowchart LR
    MEM["SPA · catálogo público\nTTL 60 s, inFlight y revisión"]
    B["Caché HTTP del navegador\nmax-age=0 para fauna"]
    E["Vercel CDN\nclave pública canónica · s-maxage=60"]
    API["Router/Controladores Node\nno-store por defecto"]
    DB[("Supabase PostgreSQL\nRLS y RPC sin cambios")]
    ST["Supabase Storage\nmedios públicos con UUID / PDF privado"]
    MEM -->|"lectura habitual"| B
    B --> E
    E -->|"MISS o expiración"| API
    MEM -->|"refresh o guardado confirmado en esta pestaña"| API
    API --> DB
    API --> ST
```

Cloudflare conserva DNS-only [ver C10](infraestructura-c10.md). La CDN para solicitudes HTML/API del sitio es Vercel; Storage es otro origen y sus objetos tienen políticas independientes. No se agrega Redis, purga, tags, infraestructura ni configuración remota.

| Recurso/capa | Clave, TTL y aislamiento |
| --- | --- |
| Memoria React | Una copia pública válida por pestaña y TTL de 60 000 ms desde lectura exitosa. No localStorage, credenciales ni registros administrativos; deduplicación por compatibilidad de vuelo. Foco, montaje e intervalo respetan vigencia, y los metadatos automáticos de ficha comparten la lectura normal. |
| API pública fauna | Solo GET de la ruta canónica sin parámetros y su rewrite interno exacto, con ausencia de Cookie/Authorization, admiten `public, max-age=0, s-maxage=60`. `Vary: Authorization`. La API no añade caché público global. |
| Origin/API restante | `no-store` para el router y seis endpoints restantes, administración, lecturas con cabeceras de sesión, POST, errores, `refresh` y otras consultas. La matriz prueba respuestas de origen; no se enviaron cookies, tokens o URLs administrativas a Vercel. Las decisiones de autorización y RLS quedan intactas. |
| HTML y archivos Vite | Los bundles/fuentes de la compilación se nombran con hash; HTML de entrada y rutas estables no se convierten en inmutables. En el muestreo público se observó revalidación del navegador (`max-age=0, must-revalidate`) incluso en archivos versionados. Una política inmutable limitada a archivos hash verificados es una oportunidad, no un cambio desplegado. Evitar aplicar un año a toda `/assets` sin validar sus fallbacks ni a imágenes con nombres estables. |
| Medios de fauna | UUID distinto en cada subida, `upsert: false`, `cacheControl: '31536000'`. Cambiar la foto o audio cambia la URL; no se sobrescribe el objeto antiguo ni se promete su purga. |
| PDF de Mesa de Partes | Bucket privado, `cacheControl: '0'` al subir, URL firmada de 60 s solicitada con permiso; no se reutiliza como clave compartida en la aplicación. Una URL emitida funciona hasta su vencimiento según permisos/proveedor. La prueba no intenta descargar documentos reales ni acredita el comportamiento del CDN de Storage para todos los tokens. |

[Políticas de la CDN de Vercel](https://vercel.com/docs/caching/cdn-cache) · [Smart CDN de Supabase Storage](https://supabase.com/docs/guides/storage/cdn/smart-cdn). La documentación de Smart CDN describe comportamientos del proveedor; no demuestra que este proyecto tenga habilitada esa modalidad.

## Consistencia y actualización

- **Escritura confirmada, misma pestaña:** el store publica el resultado filtrado a fichas `published`. Borradores y archivados no ingresan a la vista pública. La revisión invalida lecturas anteriores; una lectura vieja tampoco borra el registro de otro vuelo al finalizar. La primera lectura que proceda durante los siguientes 60 s usa una consulta `refresh` y `no-store`. Así no vuelve a una entrada pública anterior solo porque todavía esté fresca en el edge. La ruta de lectura no se hace administrativa ni se almacena compartidamente.
- **Actualización explícita:** un clic no queda absorbido por una lectura normal todavía en curso. Reutiliza un vuelo que ya va al origen o inicia uno que lo releva. En error se marca la falta de verificación sin sustituir datos conocidos por semilla; antes de disponer de una base inicial, se conserva el fallback existente para `CATALOG_NOT_READY`.
- **Otras pestañas/clientes:** consistencia eventual, no una purga global. Una entrada existente del edge puede permanecer hasta su TTL de 60 s; luego se suma la memoria de hasta 60 s y el intervalo de revisión de hasta 60 s para una vista activa, más latencia. Presupuesto conservador **≈180 s + red** bajo reloj activo, consultas exitosas, sin supresión de timers y sin una copia reinsertada/servida vencida por el proveedor. Es una cota de diseño, no un SLA ni medición de propagación de una escritura real. Si la pestaña está suspendida u offline, no se garantiza esa cota; recuperar foco provoca evaluación de vigencia y el reintento explícito consulta al origen. Un `refresh` verifica esa lectura, no borra la entrada canónica, la memoria de otros usuarios ni la caché de Storage.
- **Si se exige inmediatez transversal**, primero definir un contrato de versiones y examinar invalidación selectiva soportada por Vercel, alcance de plan, permisos, reintentos y observabilidad. Invalidar el edge no borra automáticamente memorias de pestañas. No se probó ni se necesitó purga global. El gestor de fauna serializa sus propias mutaciones; no se acredita orden global de snapshots entre pestañas distintas.

## Evidencia y reproducción

**Línea de base:** revisión `38b697a` del criterio 10. Sus ocho pruebas focales originales aprobaban. Las pruebas nuevas detectaron tres casos en el store (refresh absorbido por vuelo normal, vuelo anterior retenido tras guardar y lectura automática capaz de retroceder a CDN viejo) y una política HTTP demasiado amplia para parámetros ajenos. Las correcciones conservan contratos y TTL; pasan cinco pruebas frontend y seis HTTP adicionales, con roles, las siete rutas, errores y dos claves de Storage. Los mocks no demuestran estados privados del CDN real.

`node scripts/verify-cache-local.mjs` ejecuta HTTP Node en loopback, router/controller reales y repositorio sintético de 3 ms, caché compartida simulada. Las llamadas son secuenciales con la misma clave. p50 por corrida; p95 desde 20 muestras y p99 desde 100, usando rango más cercano. La expiración adelanta un reloj, no espera realmente un minuto. Cada HIT evita invocación al origen y lectura al repositorio. Los ensayos antes y después preservan la efectividad del caso público normal; las correcciones apuntan a frescura y aislamiento, no a inflar el hit ratio.

| GET en cada corrida | Sin caché: origen | Caché fresca: HIT / origen | Expirada en medio: HIT / origen |
| --- | --- | --- | --- |
| 10 | 10 | 9 / 1 (90 %) | 8 / 2 (80 %) |
| 50 | 50 | 49 / 1 (98 %) | 48 / 2 (96 %) |
| 100 | 100 | 99 / 1 (99 %) | 98 / 2 (98 %) |

A 100 lecturas, el p95 local sin caché fue 3,82 ms, frente a 0,43 ms con clave fresca. El valor depende de la espera sintética y del proceso del ensayo; no estima latencia ni ahorro real en producción. El caso de actualización confirmó versión anterior visible en la clave canónica a 59 999 ms lógicos, versión nueva en variante forzada y en MISS a 60 000 ms. La respuesta administrativa del laboratorio contiene un borrador deliberado, nunca queda en una entrada cacheada.

`node scripts/verify-cache-public.mjs` observa hasta 10 GET de un host fijo; extrae recursos desde HTML/CSS publicado, usa la misma clave canónica y una consulta refresh fija (sin cabeceras para forzar MISS). `CACHE_OBSERVE_EXPIRY=1` agrega una repetición tras 65 s; tráfico ajeno o enrutamiento distinto puede renovar la entrada. No se interpreta un par HIT/MISS como tasa de producción; se preservan cabeceras sanitizadas y las limitaciones. CI mantiene las suites anteriores en `validate`, guarda `evidencia-cache-criterio-11` y usa diagnóstico público no bloqueante fuera del chequeo de despliegue.

## Corrección posterior al PR #42

La toma de producción del commit `03d120d` devolvió `no-store` y MISS en las dos consultas canónicas, a diferencia de la toma anterior. Hipótesis a verificar: Vercel puede conservar el pathname `/api/fauna` y añadir el selector `__route=fauna`, variante que no admitía la condición original. Se admite exclusivamente ese selector único en las dos rutas conocidas, sin otros parámetros, credenciales, cookies ni contexto administrativo. Se amplía el contrato HTTP para probar el rewrite híbrido y variantes negativas, incluidas claves repetidas y selectores contradictorios. No se alteran TTL, RLS, autorización, rutas públicas ni la política de los demás endpoints. El diagnóstico recoge `X-Catalog-Cache-Policy` (clasificación sin valores de credenciales o parámetros) y `X-Release-Sha` para distinguir la política del origen y la revisión observada. La recuperación efectiva de HIT en producción debe acreditarse con la revisión correctiva desplegada; un CI exitoso no es evidencia de HIT.
