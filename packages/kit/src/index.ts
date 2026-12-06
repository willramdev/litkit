// Core
export { KitElement } from './kit-element.ts';
export { prop, normalizeProp } from './prop.ts';
export { define } from './define.ts';
export { emit } from './emit.ts';

// Derived state
export { computed, ComputedController } from './computed.ts';

// State
export { persistedState, PersistedStateController } from './persisted-state.ts';

// Controllers
export {
  listen,
  ListenController,
  mediaQuery,
  MediaQueryController,
  resizeObserver,
  ResizeObserverController,
  intersectionObserver,
  IntersectionObserverController,
  clickOutside,
  ClickOutsideController,
} from './controllers/index.ts';

// Context (also available framework-neutral from `@willramdev/kit/context`)
export {
  ContextProviderEvent,
  ContextRequestEvent,
  consume,
  createContext,
  provide,
  requestContext,
  subscribeContext,
} from './context/index.ts';
export type {
  ConsumeOptions,
  Context,
  ContextCallback,
  ContextConsumer,
  ContextProvider,
  ContextType,
  ContextValue,
  UnknownContext,
} from './context/index.ts';

// Types
export type { ControllerFactory } from './types.ts';
