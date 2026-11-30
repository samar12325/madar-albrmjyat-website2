import { readFile } from 'node:fs/promises'
import { build } from 'rolldown'
import { esmExternalRequirePlugin } from 'rolldown/plugins'

const { dependencies } = JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8'))

await build({
  input: 'dist/main.js',
  platform: 'node',
  // Bundle the CommonJS throttler so its calls into NestJS 12 become native ESM imports.
  plugins: [
    esmExternalRequirePlugin({
      external: Object.keys(dependencies).filter((name) => name !== '@nestjs/throttler'),
    }),
  ],
  output: { file: 'dist/vercel/main.mjs', format: 'esm', sourcemap: true },
})
