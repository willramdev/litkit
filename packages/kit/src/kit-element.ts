import { LitElement } from 'lit';
import type { ReactiveController } from 'lit';
import { normalizeProp } from './prop.ts';
import type { ControllerFactory } from './types.ts';

export class KitElement extends LitElement {
  /**
   * Register reactive properties using Lit-compatible declarations.
   * Accepts shorthand types (String, Number, etc.) or full PropertyDeclaration objects.
   *
   * In plain ES2022+ JavaScript, assign default values inside `constructor()`
   * rather than class field initializers (class fields overwrite prototype accessors).
   *
   * Usage in a static block:
   *   static { this.props({ title: String, open: prop.boolean({ reflect: true }) }); }
   *   constructor() { super(); this.title = ''; this.open = false; }
   *
   * Usage after class definition:
   *   MyElement.props({ title: String });
   */
  static props(defs: Record<string, unknown>): void {
    for (const [name, def] of Object.entries(defs)) {
      this.createProperty(name, normalizeProp(def));
    }
  }

  // ── Controller ergonomics ────────────────────────────────────────────

  /** Register a controller from either an instance or a factory function `(host) => controller`. */
  use<T extends ReactiveController>(controllerOrFactory: T | ControllerFactory<T>): T {
    if (typeof controllerOrFactory === 'function') {
      return (controllerOrFactory as ControllerFactory<T>)(this);
    }
    return controllerOrFactory;
  }

  // ── Event ergonomics ─────────────────────────────────────────────────

  /** Dispatch a `CustomEvent` with `bubbles: true` and `composed: true` by default. */
  emit(name: string, detail?: unknown, options?: Partial<CustomEventInit>): boolean {
    return this.dispatchEvent(
      new CustomEvent(name, {
        bubbles: true,
        composed: true,
        detail,
        ...options,
      })
    );
  }
}
