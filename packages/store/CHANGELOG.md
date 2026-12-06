# @willramdev/store

## 2.0.0

### Minor Changes

- v2.0.0 hardening, plain-JS alignment, and no-build vendor ESM packaging:

  - **Breaking (`@willramdev/kit`)**: Removed `queryState` (use `SearchParamsController` from `@willramdev/router`) and legacy `experimentalDecorators` (`@watch`, `@bind`, `@debounce`, `@throttle`, and decorator overloads on `listen`/`clickOutside`). Exported all controller classes (`ComputedController`, `PersistedStateController`, `ListenController`, `MediaQueryController`, `ResizeObserverController`, `IntersectionObserverController`, `ClickOutsideController`) for direct use on plain `LitElement`, and documented `constructor()` initialization for `KitElement.props()`.
  - **Breaking (`@willramdev/router`)**: Removed broken TC39 `@route()` decorator (kept `RoutableElement`). Fixed nested `beforeEnter`/`beforeLeave` guard chains and `popstate` guard redirects, made `stripBasePath()` case-insensitive on `/` segment boundaries for IIS virtual directories, fixed `isActive()` segment-boundary matching, prevented `<router-outlet>` from stealing focus on search-param-only updates (with lazy `load()` timing and `[data-route-focus]` support), added `part="link"` to `<router-link>`, and deduplicated `SearchParamsController` updates while preserving multi-value array params.
  - **Store / Query / Forms hardening**: Re-synced `StoreSliceController` on reconnect and added a `storeSlice(store, selector)` factory overload; balanced `MutationController` client mount/unmount across reconnects, avoided redundant `QueryController.result` re-syncs, and made `<lit-query-client-provider>` registration idempotent; fixed `BindDirective` reconnect listeners and surfaced `_form` server errors via `form.formErrors`.
  - **Tooling & examples**: Added `npm run build:vendor` (`dist/vendor/`) for zero-build ESM + import-map deployments, lazy-loaded `examples/` routes with DEV-gated devtools, and added `examples/no-build/` plain-JS examples.

## 1.2.0

## 1.1.0
