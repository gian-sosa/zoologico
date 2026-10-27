import sharp from 'sharp'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const output = new URL('../public/animals/', import.meta.url)
await mkdir(output, { recursive: true })
const manifest = []
for (const name of ['vizcacha', 'alpaca', 'vicuna']) {
  const source = new URL(`../public/${name}.png`, import.meta.url)
  const input = await readFile(source)
  await sharp(input).rotate().resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82, effort: 6 }).toFile(fileURLToPath(new URL(`${name}.webp`, output)))
  await sharp(input).rotate().resize({ width: 320, height: 320, fit: 'cover', withoutEnlargement: true })
    .webp({ quality: 78, effort: 6 }).toFile(fileURLToPath(new URL(`${name}-thumb.webp`, output)))
  manifest.push({ source: `/public/${name}.png`, sourceSha256: createHash('sha256').update(input).digest('hex'), outputs: [`/public/animals/${name}.webp`, `/public/animals/${name}-thumb.webp`] })
}
await writeFile(new URL('provenance.json', output), JSON.stringify({ note: 'Derivados de los recursos existentes. Originales conservados; no implica validación de origen, licencia o identificación de la especie.', process: 'Sharp: autorotación, WebP hasta 1280px y miniatura centrada de 320px, sin metadatos originales.', images: manifest }, null, 2) + '\n')
console.log('Generadas tres imágenes WebP y tres miniaturas; PNG originales conservados.')
