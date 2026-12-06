// @ts-check
import { nothing } from 'lit';

/**
 * Loads customer overrides from `./custom/strings.json` and `./custom/extensions.js`.
 * Failures degrade gracefully to built-in defaults so a broken customer edit
 * never blocks critical recovery flows.
 *
 * @template {Record<string, string>} T
 * @param {string} section
 * @param {T} defaults
 * @returns {Promise<{ strings: T, renderSlot: (slotName: string, ctx: Record<string, unknown>) => unknown }>}
 */
export async function loadCustomization(section, defaults) {
  let strings = { ...defaults };
  /** @type {Record<string, (ctx: Record<string, unknown>) => unknown>} */
  let slots = {};

  const [stringsRes, extRes] = await Promise.allSettled([
    fetch('./custom/strings.json').then((r) => (r.ok ? r.json() : {})),
    import('../../custom/extensions.js'),
  ]);

  if (
    stringsRes.status === 'fulfilled' &&
    stringsRes.value &&
    typeof stringsRes.value[section] === 'object'
  ) {
    strings = { ...defaults, ...stringsRes.value[section] };
  }

  if (extRes.status === 'fulfilled' && extRes.value?.slots) {
    slots = extRes.value.slots;
  }

  return {
    strings,
    renderSlot(slotName, ctx) {
      const fn = slots[slotName];
      if (typeof fn !== 'function') return nothing;
      try {
        return fn(ctx);
      } catch (err) {
        console.warn(`[custom] slot "${slotName}" failed:`, err);
        return nothing;
      }
    },
  };
}
