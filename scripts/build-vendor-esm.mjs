import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { build } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)

const outDir = path.resolve(rootDir, 'dist/vendor')
const noBuildVendorDir = path.resolve(rootDir, 'examples/no-build/vendor')

const entries = {
  lit: require.resolve('lit'),
  kit: path.resolve(rootDir, 'packages/kit/dist/kit.js'),
  'kit-context': path.resolve(rootDir, 'packages/kit/dist/context.js'),
  http: path.resolve(rootDir, 'packages/http/dist/http.js'),
  store: path.resolve(rootDir, 'packages/store/dist/store.js'),
  router: path.resolve(rootDir, 'packages/router/dist/router.js'),
  query: path.resolve(rootDir, 'packages/query/dist/query.js'),
  forms: path.resolve(rootDir, 'packages/forms/dist/forms.js'),
}

for (const [name, file] of Object.entries(entries)) {
  if (!fs.existsSync(file)) {
    throw new Error(`Missing build input for vendor entry "${name}": ${file}. Run "npm run build" first.`)
  }
}

await build({
  root: rootDir,
  configFile: false,
  mode: 'production',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  resolve: {
    conditions: ['production', 'browser', 'module', 'import', 'default'],
    alias: {
      '@willramdev/kit/context': path.resolve(rootDir, 'packages/kit/dist/context.js'),
      '@willramdev/kit': path.resolve(rootDir, 'packages/kit/dist/kit.js'),
    },
    dedupe: [
      'lit',
      '@lit/reactive-element',
      'lit-html',
      'lit-element',
      '@tanstack/query-core',
      '@tanstack/form-core',
    ],
  },
  build: {
    outDir,
    emptyOutDir: true,
    copyPublicDir: false,
    minify: true,
    sourcemap: true,
    target: 'es2022',
    lib: {
      entry: entries,
      formats: ['es'],
    },
    rollupOptions: {
      preserveEntrySignatures: 'exports-only',
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
      },
    },
  },
})

const importMap = {
  imports: {
    lit: './vendor/lit.js',
    '@willramdev/kit': './vendor/kit.js',
    '@willramdev/kit/context': './vendor/kit-context.js',
    '@willramdev/http': './vendor/http.js',
    '@willramdev/store': './vendor/store.js',
    '@willramdev/router': './vendor/router.js',
    '@willramdev/query': './vendor/query.js',
    '@willramdev/forms': './vendor/forms.js',
  },
}

fs.writeFileSync(
  path.join(outDir, 'importmap.json'),
  JSON.stringify(importMap, null, 2) + '\n',
  'utf8',
)

// Self-check all emitted JS files for bare specifiers and [litkit] dev warnings.
const jsFiles = []
function collectJs(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) collectJs(full)
    else if (entry.name.endsWith('.js')) jsFiles.push(full)
  }
}
collectJs(outDir)

const importRe = /(?:import|export)\s+(?:[^"']*?\s+from\s+)?["']([^"']+)["']/g
const bareSpecifiers = []
const warningLeaks = []

for (const file of jsFiles) {
  const code = fs.readFileSync(file, 'utf8')
  const rel = path.relative(outDir, file).replaceAll('\\', '/')

  for (const match of code.matchAll(importRe)) {
    const spec = match[1]
    if (!spec.startsWith('./') && !spec.startsWith('../') && !spec.startsWith('/')) {
      bareSpecifiers.push({ rel, spec })
    }
  }

  if (code.includes('[litkit]')) {
    warningLeaks.push(rel)
  }
}

if (bareSpecifiers.length > 0) {
  console.error('FAIL: bare module specifiers found in vendor ESM output:', bareSpecifiers)
  process.exit(1)
}
if (warningLeaks.length > 0) {
  console.error('FAIL: [litkit] dev warnings leaked into vendor ESM output:', warningLeaks)
  process.exit(1)
}

// Mirror dist/vendor -> examples/no-build/vendor
fs.rmSync(noBuildVendorDir, { recursive: true, force: true })
fs.cpSync(outDir, noBuildVendorDir, { recursive: true })

console.log('\nVendor ESM bundle sizes (dist/vendor/):')
for (const file of jsFiles.sort()) {
  const buf = fs.readFileSync(file)
  const gz = zlib.gzipSync(buf).length
  const rel = path.relative(outDir, file).replaceAll('\\', '/')
  console.log(
    `  ${rel.padEnd(36)} ${(buf.length / 1024).toFixed(2).padStart(7)} KB raw | ${(gz / 1024).toFixed(2).padStart(6)} KB gz`,
  )
}
console.log(`\nCopied vendor ESM to ${path.relative(rootDir, noBuildVendorDir)}`)
