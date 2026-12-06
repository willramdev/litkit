// @ts-check
import { LitElement, html, css, nothing } from 'lit';
import {
  createRouter,
  defineRoutes,
  RouteController,
  SearchParamsController,
  link,
} from '@willramdev/router';
import { createQueryClient, QueryController, keepPreviousData } from '@willramdev/query';
import { createStore, storeSlice } from '@willramdev/store';

/** @typedef {{ id: string, displayName: string, samAccountName: string, locked: boolean, department: string }} Account */

/** @type {Account[]} */
const DIRECTORY = [
  { id: '101', displayName: 'Alice Rivera', samAccountName: 'arivera', locked: true, department: 'Finance' },
  { id: '102', displayName: 'Alex Kim', samAccountName: 'akim', locked: false, department: 'Security' },
  { id: '103', displayName: 'Benito Alvarez', samAccountName: 'balvarez', locked: false, department: 'Engineering' },
  { id: '104', displayName: 'Alicia Chen', samAccountName: 'achen', locked: true, department: 'Support' },
];

const uiStore = createStore({ banner: 'Connected to directory (mock)' });
const queryClient = createQueryClient({
  defaultOptions: { queries: { staleTime: 30_000 } },
});

/**
 * Simulated search API honoring AbortSignal so stale requests never overwrite newer ones.
 * @param {string} q
 * @param {AbortSignal} signal
 * @returns {Promise<Account[]>}
 */
function searchAccountsApi(q, signal) {
  return new Promise((resolve, reject) => {
    const delay = q.toLowerCase().includes('slow') ? 600 : 80;
    const timer = setTimeout(() => {
      const needle = q.toLowerCase();
      resolve(
        DIRECTORY.filter(
          (a) =>
            a.displayName.toLowerCase().includes(needle) ||
            a.samAccountName.toLowerCase().includes(needle),
        ),
      );
    }, delay);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });
}

/**
 * @param {string} id
 * @param {AbortSignal} signal
 * @returns {Promise<Account>}
 */
function fetchAccountApi(id, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const found = DIRECTORY.find((a) => a.id === id);
      if (!found) reject(new Error(`Account ${id} not found`));
      else resolve({ ...found });
    }, 60);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });
}

// Hash mode lets this static folder work on any HTTP server without IIS rewrite rules.
// For IIS virtual directory deployments, use mode: 'history' + basePath.
const router = createRouter({
  mode: 'hash',
  routes: defineRoutes([
    { path: '/', redirectTo: '/accounts' },
    { path: '/accounts', component: 'hd-accounts-view' },
    { path: '/accounts/:id', component: 'hd-accounts-view' },
    { path: '/audit', component: 'hd-audit-view' },
  ]),
});

export class HdAccountsView extends LitElement {
  static properties = {
    draftQuery: { state: true },
  };

  static styles = css`
    :host { display: block; }
    .split { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-top: 1rem; }
    input[type='search'] { width: 100%; box-sizing: border-box; padding: 0.5rem 0.7rem; font: inherit; }
    ul { list-style: none; padding: 0; margin: 0.75rem 0; display: grid; gap: 0.4rem; }
    .acct-btn { width: 100%; text-align: left; padding: 0.55rem 0.75rem; border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; cursor: pointer; font: inherit; }
    .acct-btn[aria-current='true'] { border-color: var(--brand-primary, #0052cc); background: #eff6ff; font-weight: 600; }
    .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 1rem; background: #fff; }
  `;

  constructor() {
    super();
    this.routeCtrl = new RouteController(this, router);
    this.searchCtrl = new SearchParamsController(this, router);
    this.draftQuery = this.searchCtrl.get('q') ?? '';
    this._debounceTimer = 0;

    this.searchQuery = new QueryController(
      this,
      () => {
        const q = (this.searchCtrl.get('q') ?? '').trim();
        return {
          queryKey: ['accounts', 'search', q],
          enabled: q.length >= 2,
          placeholderData: keepPreviousData,
          queryFn: ({ signal }) => searchAccountsApi(q, signal),
        };
      },
      { client: queryClient },
    );

    this.detailQuery = new QueryController(
      this,
      () => {
        const id = this.routeCtrl.params.id ?? '';
        return {
          queryKey: ['accounts', 'detail', id],
          enabled: Boolean(id),
          queryFn: ({ signal }) => fetchAccountApi(id, signal),
        };
      },
      { client: queryClient },
    );
  }

  disconnectedCallback() {
    clearTimeout(this._debounceTimer);
    super.disconnectedCallback();
  }

  /** @param {InputEvent} e */
  _onSearchInput(e) {
    this.draftQuery = /** @type {HTMLInputElement} */ (e.currentTarget).value;
    clearTimeout(this._debounceTimer);
    this._debounceTimer = window.setTimeout(() => {
      const trimmed = this.draftQuery.trim();
      if (trimmed) this.searchCtrl.set('q', trimmed);
      else this.searchCtrl.delete('q');
    }, 150);
  }

  /** @param {string} id */
  _selectAccount(id) {
    const q = this.searchCtrl.get('q');
    void router.navigate({ to: `/accounts/${id}`, query: q ? { q } : undefined });
  }

  render() {
    const q = (this.searchCtrl.get('q') ?? '').trim();
    const list = this.searchQuery.result;
    const detail = this.detailQuery.result;
    const selectedId = this.routeCtrl.params.id;

    return html`
      <div class="split">
        <section aria-label="Account search">
          <input
            type="search"
            aria-label="Search accounts"
            .value=${this.draftQuery}
            @input=${this._onSearchInput}
            placeholder="Type 'al' or 'slow' (2+ chars)..."
          />
          ${q.length < 2
            ? html`<p>Enter at least 2 characters to search.</p>`
            : list.isPending
              ? html`<p role="status">Searching...</p>`
              : list.isError
                ? html`<p role="alert">Error: ${String(list.error)}</p>`
                : list.data.length === 0
                  ? html`<p>No accounts matched "${q}".</p>`
                  : html`
                      <ul aria-busy=${list.isFetching}>
                        ${list.data.map(
                          (acct) => html`
                            <li>
                              <button
                                type="button"
                                class="acct-btn"
                                aria-current=${acct.id === selectedId ? 'true' : nothing}
                                @click=${() => this._selectAccount(acct.id)}
                              >
                                ${acct.displayName} (${acct.samAccountName})
                              </button>
                            </li>
                          `,
                        )}
                      </ul>
                    `}
        </section>

        <section class="card" aria-label="Account details">
          ${!selectedId
            ? html`<p>Select an account to inspect status.</p>`
            : detail.isPending
              ? html`<p role="status">Loading account...</p>`
              : detail.isError
                ? html`<p role="alert">${String(detail.error)}</p>`
                : html`
                    <h2>${detail.data.displayName}</h2>
                    <p><strong>Username:</strong> ${detail.data.samAccountName}</p>
                    <p><strong>Department:</strong> ${detail.data.department}</p>
                    <p><strong>Status:</strong> ${detail.data.locked ? 'Locked' : 'Active'}</p>
                  `}
        </section>
      </div>
    `;
  }
}

export class HdAuditView extends LitElement {
  render() {
    return html`
      <section>
        <h2>Audit Log</h2>
        <p>Use browser Back to return to your cached search &amp; selected account.</p>
      </section>
    `;
  }
}

export class HelpdeskApp extends LitElement {
  static styles = css`
    :host { display: block; max-width: 60rem; margin: 2rem auto; padding: 0 1.5rem; font-family: var(--font-body, system-ui, sans-serif); }
    header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 0.75rem; }
    nav { display: flex; gap: 1rem; }
    nav a { color: var(--brand-primary, #0052cc); text-decoration: none; padding: 0.3rem 0.6rem; border-radius: 4px; }
    nav a.active { background: #e0e7ff; font-weight: 600; }
    .banner { font-size: 0.85rem; color: #475569; }
  `;

  constructor() {
    super();
    this.banner = storeSlice(this, uiStore, (s) => s.banner);
  }

  render() {
    return html`
      <router-provider .router=${router}>
        <header>
          <div>
            <strong>Help Desk Console</strong>
            <div class="banner">${this.banner.value}</div>
          </div>
          <nav>
            <a ${link('/accounts', router)}>Accounts</a>
            <a ${link('/audit', router)}>Audit Log</a>
            <a href="./index.html">Recovery Page</a>
          </nav>
        </header>
        <router-outlet></router-outlet>
      </router-provider>
    `;
  }
}

for (const [tag, ctor] of [
  ['hd-accounts-view', HdAccountsView],
  ['hd-audit-view', HdAuditView],
  ['helpdesk-app', HelpdeskApp],
]) {
  if (!customElements.get(/** @type {string} */ (tag))) {
    customElements.define(/** @type {string} */ (tag), /** @type {CustomElementConstructor} */ (ctor));
  }
}
