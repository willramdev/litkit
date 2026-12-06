import { LitElement, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import type { Router, RouteMatch, MatchedRoute, RouteDefinition } from "../router-core/types.ts";
import { watchRouter } from "./router-context.ts";
import { define } from "../define.ts";
import { devWarnOnce } from "../internal/dev.ts";

const pendingRouteLoads = new WeakMap<RouteDefinition, Promise<unknown>>();

/**
 * `<router-outlet>` renders the component matched for its depth into light DOM.
 *
 * It resolves its `Router` from an explicit `.router` property or, failing that,
 * from an ancestor `<router-provider>` context. On navigation errors it dispatches
 * a bubbling, composed `router-error` CustomEvent.
 *
 * Registered via the idempotent `define()` wrapper, so the analyzer cannot
 * statically resolve the tag name — `@tag` supplies it (D-11).
 *
 * @tag router-outlet
 * @attr {boolean} managefocus - Move focus to the freshly-rendered route element after navigation (default true; Lit lowercases the attribute)
 * @fires router-error - CustomEvent{ detail: { type, error, route } } dispatched on a render/load error (bubbles, composed)
 * @prop {Router} router - Explicit router (else resolved from `<router-provider>` context)
 */
export class RouterOutlet extends LitElement {
  @property({ attribute: false })
  router?: Router;

  @state()
  private _match: RouteMatch | null = null;

  @state()
  private _error: unknown = null;

  private _unsubscribe?: () => void;
  private _previousRouter?: Router;
  private _contextRouter?: Router;
  private _stopWatching?: () => void;
  private _connecting = false;
  private _depth = 0;
  private _renderedElement: HTMLElement | null = null;
  private _renderedTagName: string | null = null;

  get depth(): number {
    return this._depth;
  }

  get effectiveRouter(): Router | undefined {
    if (this.router) return this.router;
    const parent = this.findParentOutlet();
    if (parent) return parent.effectiveRouter;
    return this._contextRouter;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._depth = this.computeDepth();
    // Follow the provided router: one that arrives after this outlet connects,
    // or replaces the current one, re-subscribes and re-renders the outlet.
    this._connecting = true;
    this._stopWatching = watchRouter(this, (router) => {
      this._contextRouter = router;
      if (!this._connecting && !this.router) this.subscribeToRouter();
    });
    this._connecting = false;
    this.subscribeToRouter();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._stopWatching?.();
    this._stopWatching = undefined;
    this._contextRouter = undefined;
    this._unsubscribe?.();
    this._unsubscribe = undefined;
    this._renderedElement = null;
    this._renderedTagName = null;
  }

  override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("router") && this.router !== this._previousRouter) {
      this._previousRouter = this.router;
      this.subscribeToRouter();
    }
  }

  @property({ type: Boolean })
  manageFocus = true;

  private subscribeToRouter(): void {
    this._unsubscribe?.();
    this._error = null;

    const router = this.effectiveRouter;
    if (!router) {
      devWarnOnce(
        "router-outlet-no-router",
        "<router-outlet>: no Router was found — nothing will render. " +
          "Wrap the outlet in a <router-provider> or set its .router property.",
      );
      this._match = null;
      return;
    }

    this._match = router.current;
    this._unsubscribe = router.subscribe((match) => {
      this._error = null;
      const isPathChange =
        this._match !== null && match !== null && this._match.pathname !== match.pathname;
      this._match = match;
      if (isPathChange && this.manageFocus) {
        this._pendingFocus = true;
      }
    });
  }

  private _pendingFocus = false;

  override updated(changed: Map<string, unknown>): void {
    super.updated(changed);
    if (this._pendingFocus && this.hasRenderedTarget()) {
      this._pendingFocus = false;
      this.moveFocus();
    }
  }

  private hasRenderedTarget(): boolean {
    const entry = this._match?.matched[this._depth];
    if (!entry) return false;
    if (entry.route.component) {
      return Boolean(
        this._renderedElement &&
          this._renderedTagName === entry.route.component &&
          this._renderedElement.isConnected,
      );
    }
    return Boolean(entry.route.render && this.firstElementChild);
  }

  private moveFocus(): void {
    const root = this._renderedElement;
    let target: HTMLElement | null = null;
    if (root) {
      target =
        (root.querySelector('[data-route-focus]') as HTMLElement | null) ??
        (root.shadowRoot?.querySelector('[data-route-focus]') as HTMLElement | null) ??
        root;
    } else {
      target = this.firstElementChild as HTMLElement | null;
    }
    if (!target) return;

    if (!target.hasAttribute("tabindex")) {
      target.setAttribute("tabindex", "-1");
    }
    target.focus();
  }

  private computeDepth(): number {
    const parent = this.findParentOutlet();
    return parent ? parent._depth + 1 : 0;
  }

  private findParentOutlet(): RouterOutlet | null {
    let node: Node | null = this.parentNode;
    while (node) {
      if (node instanceof RouterOutlet) {
        return node;
      }
      if (node instanceof ShadowRoot) {
        node = node.host;
      } else {
        node = node.parentNode;
      }
    }
    return null;
  }

  override render() {
    if (this._error) {
      return nothing;
    }

    const match = this._match;
    if (!match) return nothing;

    const entry = match.matched[this._depth];
    if (!entry) return nothing;

    try {
      const route = entry.route;

      if (route.render) {
        this._renderedElement = null;
        this._renderedTagName = null;
        return route.render(match);
      }

      if (route.component) {
        return this.renderComponent(entry, match);
      }
    } catch (err) {
      this.handleRenderError(err, entry);
    }

    return nothing;
  }

  private renderComponent(entry: MatchedRoute, match: RouteMatch) {
    const route = entry.route;
    const tagName = route.component;
    if (!tagName) {
      return nothing;
    }

    if (!customElements.get(tagName)) {
      this._renderedElement = null;
      this._renderedTagName = null;
      if (route.load) {
        this.ensureRouteLoaded(route, entry);
        return nothing;
      }

      console.warn(
        `[router-outlet] Custom element "${tagName}" is not defined. ` +
          `Ensure it is registered before navigation, or use the route's load() hook.`,
      );
      return nothing;
    }

    const el = this.getOrCreateElement(tagName, match);
    return html`${el}`;
  }

  private ensureRouteLoaded(route: RouteDefinition, entry: MatchedRoute): void {
    const pendingLoad =
      pendingRouteLoads.get(route) ??
      route.load?.().then(
        () => {
          pendingRouteLoads.delete(route);
          this.requestUpdate();
        },
        (err) => {
          pendingRouteLoads.delete(route);
          this.handleRenderError(err, entry);
        },
      );

    if (pendingLoad) {
      pendingRouteLoads.set(route, pendingLoad);
    }
  }

  private getOrCreateElement(tagName: string, match: RouteMatch): HTMLElement {
    if (this._renderedElement && this._renderedTagName === tagName) {
      this.injectRouteProps(this._renderedElement, match);
      return this._renderedElement;
    }

    const el = document.createElement(tagName);
    this.injectRouteProps(el, match);

    this._renderedElement = el;
    this._renderedTagName = tagName;
    return el;
  }

  private injectRouteProps(el: HTMLElement, match: RouteMatch): void {
    const record = el as unknown as Record<string, unknown>;
    record.route = match;
    record.params = match.params;
    record.query = match.query;
  }

  private handleRenderError(err: unknown, entry: MatchedRoute): void {
    this._error = err;
    console.error("[router-outlet] Render error:", err);
    this.dispatchEvent(
      new CustomEvent("router-error", {
        detail: { type: "render", error: err, route: entry.route },
        bubbles: true,
        composed: true,
      }),
    );
  }

  override createRenderRoot() {
    return this;
  }
}

define("router-outlet", RouterOutlet);

/** Helper type for elements with injected route properties. */
export interface RoutableElement {
  route?: RouteMatch;
  params?: Record<string, string>;
  query?: Record<string, string | string[]>;
  router?: Router;
}

declare global {
  interface HTMLElementTagNameMap {
    "router-outlet": RouterOutlet;
  }
}
