# Verificación local y trazabilidad

La [especificación](spec-rubrica.md) se registró antes de desarrollar las pruebas. Los cambios de esta rama son pruebas, comandos y documentación. No se aplican migraciones ni se alteran rutas productivas.

| Requisito | Implementación | Evidencia que genera |
| --- | --- | --- |
| RV-04 | Especificación versionada en un commit previo y esta relación de aceptación | Historial Git y comandos de verificación |
| RV-06 | `npm run test:e2e:local` | Dos flujos en Chromium: ficha publicada visible y borrador no disponible. Es navegador → API real de catálogo → SDK Supabase → adaptador local → PostgreSQL embebido |
| RV-08 | `npm run test:budget` | Manifiesto Vite de producción: JavaScript inicial ≤ 110 KiB gzip e Inicio ≤ 125 KiB gzip; la ficha y el panel conservan entradas diferidas; el panel no entra en el grafo estático de Inicio |
| RV-09 | `node scripts/verify-db-scale-local.mjs > db-scale.json` | Planes PostgreSQL con 1.000 y 25.000 solicitudes sintéticas, uso no forzado del índice de bandeja y medianas para primera página, offset fijo, página profunda y conteo |

## Repetición

En la raíz del repositorio, con Node.js 24:

```sh
npm ci
npx playwright install chromium
npm run build
npm run lint
npm test
npm run test:browser
npm run test:e2e:local
npm run test:budget
node scripts/verify-db-scale-local.mjs > db-scale.json
npm run test:coverage -- --runInBand --coverageDirectory=./coverage-rubrica
```

`TEST_SCREENSHOT_DIR` guarda las capturas del E2E y `FRONTEND_BUDGET_JSON` permite guardar el resultado del presupuesto. El E2E admite `PLAYWRIGHT_EXECUTABLE_PATH` si se dispone de Chromium compatible. Los JSON, capturas y cobertura son resultados locales; no subirlos inadvertidamente a Git.

## Interpretación

El E2E adicional valida el flujo público del catálogo. El adaptador local conecta el SDK con las funciones SQL que utiliza el catálogo; no valida el servicio administrado de Supabase ni flujos con Auth, Storage, CDN o correo. El presupuesto mide tamaño de JavaScript, no rendimiento real del visitante ni concurrencia del backend. PostgreSQL embebido permite comparar planes y observar el costo de la paginación profunda y el conteo en condiciones controladas; sus tiempos no se extrapolan a producción. Las pruebas existentes con Node siguen activas; Jest agrega casos de dominio, pero sus porcentajes no representan toda la suite.

No se ejecuta k6 ni se modifica el informe final.

## Resultados del incremento RF20 (2026-12-08, hora de Perú)

La [especificación de RF20](spec-rubrica.md#incremento-sdd-rf20-y-autorización-del-personal)
se publicó en el commit
[`12dac08`](https://github.com/gian-sosa/zoologico/commit/12dac081d875df08c5e35b681e310a47a519e483),
antes de adaptar la prueba. Al ejecutar el SQL anterior contra las migraciones
de la jerarquía vigente, se rechazó el alta del fixture administrativo por
falta de una identidad Google institucional verificada. La ejecución se detenía
antes de comprobar la lectura de reclamos. Fue un problema de la preparación
de la prueba, no un fallo confirmado del producto.

| Comando | Resultado local |
|---|---|
| `node --test tests/rf20-sql.test.mjs` | 1 suite SQL aprobada: RF20-CA1–CA4, controles previos y verificación de rollback. PostgreSQL 17.5 con PGlite en memoria. |
| `npm test` | 133/133 aprobadas; incluye RF20. |
| `npm run test:api` | 18/18 aprobadas; subconjunto de la suite general. |
| `npm run test:architecture` | 11/11 aprobadas; subconjunto de la suite general, incluida la trazabilidad. |
| `npm run build` | Compilación exitosa. |
| `npm run lint` | Sin errores; 5 advertencias en código no modificado. |

No hubo cambios en la aplicación, dependencias, esquema productivo ni flujo
de publicación. GitHub Actions ejecuta el nuevo caso dentro de su paso
`npm test`; consultar los checks del PR para ver el estado efectivo de esa
revisión. El ensayo no mide paginación, OAuth, PostgREST ni producción.
