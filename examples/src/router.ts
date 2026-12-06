import { createRouter, defineRoutes } from '@willramdev/router'

// createRouter expects COMPILED routes, so wrap the raw definitions in
// defineRoutes() first. Each route lazy-loads its view module on demand so
// opening `/` does not pull in `@willramdev/query` or `@willramdev/forms`.
export const router = createRouter({
  routes: defineRoutes([
    { path: '/', component: 'home-view', load: () => import('./views/home-view.ts') },
    { path: '/data', component: 'data-view', load: () => import('./views/data-view.ts') },
    { path: '/form', component: 'form-view', load: () => import('./views/form-view.ts') },
  ]),
  mode: 'history',
})
