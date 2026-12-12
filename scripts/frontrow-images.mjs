// Pre-encode responsive variants so browsing never has to start an image worker.
import { readdir, mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const root = 'public/frontrow'
for (const size of [96, 400, 960]) {
  const dir = root + '/' + size
  await mkdir(dir, { recursive: true })
  for (const file of (await readdir(root)).filter(name => name.endsWith('.jpeg'))) {
    await sharp(root + '/' + file).rotate()
      .resize({ width: size, withoutEnlargement: true })
      .webp({quality: size === 96 ? 76 : 82})
      .toFile(dir + '/' + file.replace(/\.jpeg$/, '.webp'))
  }
}
