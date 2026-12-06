# @willramdev/router

## 2.0.0

### Major Changes

- v2.0.0 hardening, plain-JS alignment, and no-build vendor ESM packaging:

  - **Breaking (`@willramdev/kit`)**: Removed `queryState` (use `SearchParamsController` from `@willramdev/router`) and legacy `experimentalDecorators` (`@watch`, `@bind`, `@debounce`, `@throttle`, and decorator overloads on `listen`/`clickOutside`). Exported all controller classes (`ComputedController`, `PersistedStateController`, `ListenController`, `MediaQueryController`, `ResizeObserverController`, `IntersectionObserverController`, `ClickOutsideController`) for direct use on plain `LitElement`, and documented `constructor()` initialization for `KitElement.props()`.
  - **Breaking (`@willramdev/router`)**: Removed broken TC39 `@route()` decorator (kept `RoutableElement`). Fixed nested `beforeEnter`/`beforeLeave` guard chains and `popstate` guard redirects, made `stripBasePath()` case-insensitive on `/` segment boundaries for IIS virtual directories, fixed `isActive()` segment-boundary matching, prevented `<router-outlet>` from stealing focus on search-param-only updates (with lazy `load()` timing and `[data-route-focus]` support), added `part="link"` to `<router-link>`, and deduplicated `SearchParamsController` updates while preserving multi-value array params.
  - **Store / Query / Forms hardening**: Re-synced `StoreSliceController` on reconnect and added a `storeSlice(store, selector)` factory overload; balanced `MutationController` client mount/unmount across reconnects, avoided redundant `QueryController.result` re-syncs, and made `<lit-query-client-provider>` registration idempotent; fixed `BindDirective` reconnect listeners and surfaced `_form` server errors via `form.formErrors`.
  - **Tooling & examples**: Added `npm run build:vendor` (`dist/vendor/`) for zero-build ESM + import-map deployments, lazy-loaded `examples/` routes with DEV-gated devtools, and added `examples/no-build/` plain-JS examples.

### Patch Changes

- Updated dependencies
  - @willramdev/kit@2.0.0

## 1.2.0

### Minor Changes

- 10a43ca: feat: router, query and forms now pass their router, client and form through kit's context (the web-components Context Protocol) instead of three private event protocols.

  - New exports: `routerContext` (router), `queryClientContext` (query) and `formContext` (forms). Read or provide them with kit's `consume`/`provide`/`requestContext`, or with `@lit/context`. They are `Symbol.for` keys, so separately bundled or duplicated copies of a package still find each other.
  - Router follows its provider: `<router-outlet>`, `<router-link>`, `RouteController` and `SearchParamsController` now pick up a router that is set after they connect (or a `<router-provider>` defined later) and follow a replaced `.router`. A `<router-provider>` without a router no longer throws when asked; it doesn't answer until one is set.
  - `<lit-form>` keeps providing its form after it is moved in the DOM.
  - `QueryController` and `MutationController` still look the client up once when they connect and throw if none is found.
  - kit: new `subscribeContext(target, context, callback)` — a low-level subscription for library controllers that never registers a controller, re-renders or warns. `consume()` is now built on it.
  - Router, query and forms now depend on `@willramdev/kit`.
  - Deprecated, still working in 1.x, removed in 2.0: `LIT_ROUTER_REQUEST`, `LIT_QUERY_CLIENT_REQUEST`, `LIT_FORM_REQUEST` and the events they name (the provider elements still answer them), and `attachRouterProvider`, `attachQueryClientProvider` and `attachFormProvider` (use `provide()`). `requestRouter`, `requestQueryClient` and `requestFormContext` remain supported.

### Patch Changes

- Updated dependencies [10a43ca]
- Updated dependencies [a70e430]
  - @willramdev/kit@1.2.0

## 1.1.0

### Minor Changes

- 295ef1d: Add dev-only, production-stripped warnings to `@willramdev/router`.

  `define()` now emits a single `[litkit]`-prefixed `console.warn` when a _different_
  custom-element constructor is registered under an already-taken tag (a
  same-constructor idempotent re-call stays silent). `defineRoutes()` now warns once
  per issue, at config-load time, for three invalid route configs: a route with no
  path and no children (can never match), a duplicate route name (only the first is
  resolvable by name), and `redirectTo` set together with `component`/`render` (a
  route cannot both redirect and render). The route-config checks live in the
  framework-neutral `router-core` layer.

  All warnings are gated behind esm-env's `DEV` export — the same dead-code-eliminated
  mechanism as `@willramdev/kit`, duplicated per-package (not shared) to preserve the
  acyclic internal dependency graph — so a consumer's production build strips every
  warning to zero.
