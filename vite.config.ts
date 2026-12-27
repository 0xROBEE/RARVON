import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createReadStream, existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { creditsDevServer, licenseReport, workerLicenses } from './scripts/licensePlugin.ts'
import type { ModelLicense } from './scripts/licensePlugin.ts'
import { aiAssets } from './scripts/aiAssetsPlugin.ts'

function aiModelLicenses(): ModelLicense[] {
  const lock = resolve(import.meta.dirname, 'ai-models.lock.json')
  if (!existsSync(lock)) return []
  const data = JSON.parse(readFileSync(lock, 'utf8')) as Record<string, { revision: string; license: string }>
  return Object.entries(data).map(([id, m]) => ({ id, license: m.license, revision: m.revision }))
}

const ocrPackages: string[] = ['tesseract.js', 'tesseract.js-core']

function ocrAssets(): Plugin {
  const nm = resolve(import.meta.dirname, 'node_modules')
  const files = new Map<string, string>()
  files.set('ocr/worker.min.js', join(nm, 'tesseract.js/dist/worker.min.js'))
  for (const f of readdirSync(join(nm, 'tesseract.js-core'))) {
    if (/^tesseract-core.*lstm\.wasm\.js$/.test(f)) files.set(`ocr/core/${f}`, join(nm, 'tesseract.js-core', f))
  }
  const dataDir = join(nm, '@tesseract.js-data')
  if (existsSync(dataDir)) {
    for (const lang of readdirSync(dataDir)) {
      const src = join(dataDir, lang, '4.0.0_best_int', `${lang}.traineddata.gz`)
      if (existsSync(src)) {
        files.set(`ocr/lang/${lang}.traineddata.gz`, src)
        ocrPackages.push(`@tesseract.js-data/${lang}`)
      }
    }
  }

  return {
    name: 'bench-ocr-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\//, '')
        const src = files.get(path)
        if (!src) return next()
        res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'application/octet-stream')
        createReadStream(src).pipe(res)
      })
    },
    generateBundle() {
      for (const [fileName, src] of files) this.emitFile({ type: 'asset', fileName, source: readFileSync(src) })
    },
  }
}

function benchPwa(): Plugin {
  return {
    name: 'bench-pwa',
    apply: 'build',
    generateBundle(_options, bundle) {
      for (const f of Object.keys(bundle)) if (/^assets\/ort-wasm-simd-threaded\..*\.wasm$/.test(f)) delete bundle[f]
      const files = Object.keys(bundle).filter((f) => f.startsWith('assets/') && !f.endsWith('.map') && !f.endsWith('.woff')).sort()
      const ocr = Object.keys(bundle).filter((f) => f.startsWith('ocr/')).sort()
      const hash = (list: string[]) => createHash('sha256').update(list.join('|')).digest('hex').slice(0, 12)
      const template = readFileSync(resolve(import.meta.dirname, 'src/sw-template.js'), 'utf8')
      const source = template
        .replace("'__VERSION__'", JSON.stringify(hash(files)))
        .replace('__PRECACHE__', JSON.stringify(files.map((f) => `/${f}`)))
        .replace('__OCR_VERSION__', hash(ocr.map((f) => `${f}:${(bundle[f] as { source?: { length: number } }).source?.length ?? 0}`)))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

function seoFiles(siteUrl: string): Plugin {
  return {
    name: 'bench-seo',
    apply: 'build',
    async generateBundle() {
      const origin = siteUrl.replace(/\/$/, '')
      const robots = ['User-agent: *', 'Allow: /', ...(origin ? [`Sitemap: ${origin}/sitemap.xml`] : [])].join('\n') + '\n'
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
      if (!origin) return
      const { tools, categories, actionMeta } = await import('./src/lib/toolRegistry.ts')
      const paths = [
        '/', '/about', '/privacy',
        ...categories.map((c) => `/tools/${c.slug}`),
        ...actionMeta.map((a) => `/${a.value}`),
        ...tools.filter((t) => t.status !== 'coming-soon').map((t) => `/tools/${t.category}/${t.slug}`),
      ]
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${origin}${p}</loc></url>`).join('\n')}
</urlset>
`
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: xml })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ocrAssets(), aiAssets(), benchPwa(), licenseReport(() => [...ocrPackages, 'onnxruntime-web'], aiModelLicenses), creditsDevServer(), seoFiles(loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL ?? '')],
  worker: {
    format: 'es',
    plugins: () => [workerLicenses()],
  },
}))
