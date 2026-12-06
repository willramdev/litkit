# No-Build Plain-JS Reference Example

Demonstrates running `litkit` in plain ES2022 JavaScript directly in the browser with **no bundler, no compiler, and no public CDN**, using a local `<script type="importmap">` over pre-bundled vendor ESM files.

## Structure

- `index.html` + `app/recovery-page.js`: Tier 1 simple self-service screen (`lit` only — zero router, query, or forms overhead).
- `helpdesk.html` + `app/helpdesk-app.js`: Tier 2 workbench screen (`@willramdev/router`, `@willramdev/query`, `@willramdev/store`).
- `custom/`: Upgrade-safe customer overlay (`theme.css`, `strings.json`, `extensions.js`). Field engineers can edit these files with any text editor and refresh the browser immediately.
- `vendor/`: Generated locally by `npm run build:vendor` (gitignored).

## Running locally

From the repository root:

```bash
npm run build
npm run build:vendor
npx vite preview --outDir examples/no-build
```

Or serve `examples/no-build/` with any static HTTP server (IIS, Python `http.server`, etc.).

> Note: `helpdesk-app.js` uses `mode: 'hash'` so it works on any static HTTP server without URL rewrite rules. For IIS virtual-directory history routing (`mode: 'history'`), configure `basePath` on `createRouter()` and exclude `.aspx`/`.axd`/`/api/`/`/vendor/`/`/custom/` from the IIS SPA fallback rule.
