// @ts-check
import { LitElement, html, css, nothing } from 'lit';
import { loadCustomization } from './shared/customize.js';

const DEFAULT_STRINGS = {
  heading: 'Verify your identity',
  instructions: 'Choose where to send your one-time recovery code.',
  submitLabel: 'Send code',
  requiredError: 'Select a delivery method before continuing.',
};

const MOCK_METHODS = [
  { id: 'sms', label: 'Mobile SMS', maskedDestination: '***-***-0142' },
  { id: 'totp', label: 'Authenticator App', maskedDestination: '6-digit TOTP' },
  { id: 'email', label: 'Backup Email', maskedDestination: 'w***@contoso.local' },
];

export class RecoveryPage extends LitElement {
  static properties = {
    methods: { state: true },
    loading: { state: true },
    submitting: { state: true },
    fieldError: { state: true },
    serverError: { state: true },
    confirmation: { state: true },
    strings: { state: true },
    footerSlot: { state: true },
  };

  static styles = css`
    :host {
      display: block;
      max-width: 34rem;
      margin: 2.5rem auto;
      padding: 1.5rem;
      font-family: var(--font-body, system-ui, sans-serif);
      color: var(--text-primary, #0f172a);
      background: var(--surface-card, #ffffff);
      border: 1px solid var(--border-subtle, #cbd5e1);
      border-radius: var(--radius-card, 8px);
    }
    h1 { margin-top: 0; font-size: 1.4rem; }
    fieldset { border: 1px solid var(--border-subtle, #cbd5e1); border-radius: 6px; padding: 0.75rem 1rem; margin: 1rem 0; }
    label.option { display: flex; gap: 0.5rem; align-items: center; margin: 0.5rem 0; cursor: pointer; }
    .alert { color: var(--color-danger, #b91c1c); background: #fef2f2; border: 1px solid currentColor; padding: 0.65rem 0.85rem; border-radius: 6px; margin: 0.75rem 0; }
    .success { color: #166534; background: #f0fdf4; border: 1px solid currentColor; padding: 0.65rem 0.85rem; border-radius: 6px; margin: 0.75rem 0; }
    .actions { display: flex; gap: 0.75rem; align-items: center; margin-top: 1rem; }
    button[type='submit'] {
      background: var(--brand-primary, #0052cc);
      color: #ffffff;
      border: 0;
      border-radius: 6px;
      padding: 0.6rem 1.15rem;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    footer { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--border-subtle, #e2e8f0); font-size: 0.9rem; color: #475569; }
  `;

  constructor() {
    super();
    this.methods = MOCK_METHODS;
    this.loading = false;
    this.submitting = false;
    this.fieldError = '';
    this.serverError = '';
    this.confirmation = '';
    this.strings = DEFAULT_STRINGS;
    /** @type {unknown} */
    this.footerSlot = nothing;
  }

  async connectedCallback() {
    super.connectedCallback();
    const custom = await loadCustomization('recovery', DEFAULT_STRINGS);
    this.strings = custom.strings;
    this.footerSlot = custom.renderSlot('recovery.footer', { html });
  }

  /** @param {SubmitEvent} e */
  async _onSubmit(e) {
    e.preventDefault();
    const formEl = /** @type {HTMLFormElement} */ (e.currentTarget);
    const data = new FormData(formEl);
    const methodId = String(data.get('methodId') || '');

    this.fieldError = '';
    this.serverError = '';
    this.confirmation = '';

    if (!methodId) {
      this.fieldError = this.strings.requiredError;
      await this.updateComplete;
      /** @type {HTMLInputElement | null} */ (
        this.renderRoot.querySelector('input[name="methodId"]')
      )?.focus();
      return;
    }

    this.submitting = true;
    try {
      await new Promise((r) => setTimeout(r, 80));
      if (data.get('simulateServerError') === 'on') {
        throw new Error('SMS gateway unavailable (503). Choose another method or contact Help Desk.');
      }
      const chosen = this.methods.find((m) => m.id === methodId);
      this.confirmation = `Verification code dispatched via ${chosen?.label ?? methodId}.`;
    } catch (err) {
      this.serverError = err instanceof Error ? err.message : 'Unable to send recovery code.';
    } finally {
      this.submitting = false;
    }
  }

  render() {
    return html`
      <main>
        <h1>${this.strings.heading}</h1>
        <p>${this.strings.instructions}</p>

        ${this.serverError ? html`<div class="alert" role="alert">${this.serverError}</div>` : nothing}
        ${this.confirmation ? html`<div class="success" role="status">${this.confirmation}</div>` : nothing}

        <form novalidate @submit=${this._onSubmit}>
          <fieldset aria-describedby=${this.fieldError ? 'method-err' : nothing}>
            <legend>Allowed delivery methods</legend>
            ${this.methods.map(
              (m) => html`
                <label class="option">
                  <input type="radio" name="methodId" value=${m.id} />
                  <span><strong>${m.label}</strong> (${m.maskedDestination})</span>
                </label>
              `,
            )}
          </fieldset>

          ${this.fieldError
            ? html`<p id="method-err" class="alert" role="alert">${this.fieldError}</p>`
            : nothing}

          <label class="option">
            <input type="checkbox" name="simulateServerError" />
            <span>Simulate server error (503)</span>
          </label>

          <div class="actions">
            <button type="submit" ?disabled=${this.submitting}>
              ${this.submitting ? 'Sending...' : this.strings.submitLabel}
            </button>
            <a href="./helpdesk.html">Open Help Desk Demo</a>
          </div>
        </form>

        <footer part="footer">${this.footerSlot}</footer>
      </main>
    `;
  }
}

if (!customElements.get('recovery-page')) {
  customElements.define('recovery-page', RecoveryPage);
}
