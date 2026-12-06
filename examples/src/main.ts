// Side-effect bootstrap. Only the router and app shell load eagerly; each route
// view module (and its heavy dependencies like query-core / form-core) loads on
// demand via the route's `load()` hook in ./router.ts.
import '@willramdev/router' // registers <router-provider>, <router-outlet>, <router-link>
import './app.ts' // registers <examples-app>

document.body.appendChild(document.createElement('examples-app'))
