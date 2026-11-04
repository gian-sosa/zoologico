# Refinamiento de plataforma y tipografía

Fecha: 2026-11-03. Veredicto: **ship**, para el alcance local de presentación.

## Alcance y dirección

Encargo delegado: mejorar diseño y tipografía conservando navbar, footer y portada de Inicio. Se infirió la dirección del brief explícito, sin una segunda entrevista al usuario principal. Se conserva Inicio completo, no solo su portada, y todo el trabajo previo del árbol sucio.

La evaluación independiente mediante subagente no pudo ejecutarse por el límite de profundidad (1); se sustituyó por evaluación tipográfica y espacial en esta sesión antes del detector.

Modos: Operate en mapa, formularios y administración; Read en tarifas y fichas; Experience en comunidad. Se refina la identidad existente, sin sustituir paleta, fotografías, copy factual, datos ni funciones.

## Evaluación previa

- `internal-pages.css` daba al título hasta 68px/650 y reutilizaba la sans de sistema en todos los roles. Las introducciones apiladas ocupaban demasiado espacio antes de la tarea, con poca diferencia entre dato, ayuda y subtítulo.
- Los formularios tenían un contorno exterior y padding de 32px adicional a sus grupos; en móvil, reducían el ancho disponible para campos y texto. Las leyendas numeradas competían con los campos.
- El directorio usaba tres columnas con foto y texto dentro de cada tarjeta, dejando poco ancho para nombres largos. La disponibilidad era visible solo por color: su texto estaba en `sr-only`.
- Se inspeccionó el render vigente, no solo capturas históricas: `platform-before-*` conserva tarifas, mapa, ficha, comunidad, formularios e Inicio en 390 y 1440px.

## Sistema aplicado

- **Familia:** Figtree local variable normal 400–700, solo en `.internal-routes`. Sistema nativo intacto en Inicio/navbar/footer. Un subconjunto latino de 20.372 bytes, extendido condicional de 25.008 bytes, swap y fallback de sistema. Licencia OFL y procedencia junto a los archivos.
- **Roles:** título 38–56px/600; sección 28–36px/600; componente 26–30px/600; grupo 20px/600 (18px móvil); lectura 17px/1.65; etiqueta y campo 16px; ayuda 15px; estado de visita 14px. Pesos 500 en datos de visita y 600 en precios tabulares.
- **Medida:** introducción de escritorio hasta 56ch en su columna y 65ch al apilar; prosa de ficha hasta 65ch/1.75; cuestionario hasta 860px. Textos públicos existentes conservados salvo prefijos ornamentales de numeración en leyendas.
- **Estructura:** título e introducción en dos columnas sobre una regla de separación; apilados por debajo de 1024px. Tarifas de ingreso/parqueo siguen juntas en bosque; orientación permanece a la izquierda. Formularios abiertos, ayudas salvia y siguiente paso bosque. Directorio en dos columnas amplias, una por debajo de 640px, con estado textual además del borde semántico existente. Datos de ficha agrupados en una franja abierta, sin tarjetas añadidas.
- **Interacción:** no se añaden animaciones. Selección, caret, foco, reduced motion, enlaces sin subrayar y semántica de errores existentes se preservan. Campos comprobados de al menos 16px, radios de 8px y altura mínima de 52px en formularios públicos.

## Verificación agrupada del render

Script y resultados: `platform-refinement-checks.cjs` y `platform-refinement-results.json`.

- **45 combinaciones:** Inicio, entradas, explorar, vizcacha, comunidad, Mesa de Partes, Reclamaciones, acceso interno y 404 a 320, 390, 768, 1024 y 1440px. Sin overflow de documento, imágenes rotas cargadas ni excepciones JavaScript. Tipografía y tamaños de controles comprobados por estilos calculados.
- **Límite protegido:** portada de Inicio, navbar y footer comparados píxel a píxel con la línea base previa a este trabajo, idénticos en 390 y 1440px. Inicio no contiene `.internal-routes`. El resto de Inicio no se edita; las capturas completas de escritorio pueden diferir en decodificación/carga de una imagen diferida, no en la portada ni el layout.
- **Mapa:** buscar vizcacha devuelve una ficha, con estado visible; Ubicar restablece búsqueda y orienta el plano; ampliación abre diálogo nativo y Escape lo cierra. Se mantienen geometría, coordenadas, zoom, descarga y estados.
- **Formularios:** envío vacío de Mesa de Partes presenta errores reales, el enlace del resumen lleva foco al campo, `aria-invalid` se mantiene y Tab muestra foco de 3px. Nombre largo con acentos probado. Campos del representante en Reclamaciones aparecen sin overflow a 640px. El libro continúa mostrando su estado real no habilitado en este entorno.
- **Ficha:** curiosidad despliega con `aria-expanded`, respuesta de quiz conserva su siguiente paso. Fotos y avisos de recursos provisionales no se sustituyen.
- **Fallback:** bloqueo de fuentes mantiene título visible y formulario sin desbordamiento.
- **Administración:** fixture exclusivamente de navegador, sin escrituras ni autenticación real, recorre los siete tabs a 390 y 1440px: 14 comprobaciones sin overflow; se inspeccionan visualmente Resumen y Tarifas.
- Se inspeccionaron en una ronda los renders de tarifas, formulario, ficha, comunidad, mapa/directorio, libro y acceso, y se corrigieron en conjunto la precedencia de tamaños de campos/leyendas y el margen móvil de ficha antes de la última comprobación.

## Detector y pruebas

Se ejecutó una sola vez el detector manual sobre los cuatro archivos UI modificados. Resultado: sin errores ni warnings; cuatro advisories de rampa documental (20px en leyendas/ayuda/datos y 14px en estado móvil). Son roles intencionales, ahora registrados en el frontmatter de `DESIGN.md` como `internal-group` e `internal-status`; no se silenció ningún detector.

- `npm run build`: pasa.
- `npm test`: 95/95 pasan.
- `npm run lint`: termina correctamente, con advertencias preexistentes de hooks/reexports y scripts de skills; sin errores. No se modifica código ajeno para eliminarlas.
- `git diff --check`: pasa; solo avisos de conversión LF/CRLF de Git.

## Límites

Chrome local automatizado. No certifica otros navegadores, lectores de pantalla, autenticación Google real, entrega de correo ni envíos de producción. No se modifican backend, esquema, permisos, datos ni configuración de despliegue. No se generan nuevas imágenes documentales ni se borran activos existentes. La revisión termina con este informe y la actualización de `DESIGN.md` y del brief interno.
