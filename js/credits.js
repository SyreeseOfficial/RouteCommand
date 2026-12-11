/* Route Command — credits form */
import { $, today, plural, getName, markInvalid, focusFirstInvalid, enterAsNext } from './util.js';
import { submitForm, autosaveDraft, loadDraft, draftFilled, showDraftNote } from './submit.js';
import { createItemList, ITEM_REMOVE_HTML, qtyFieldHTML } from './itemlist.js';
import { initStoreSearch, rememberStore } from './storesearch.js';

const CREDIT_LAST_REASON_KEY = 'rc_credit_last_reason';
const CREDIT_REASONS = ['10-Day', 'Damaged Packaging', 'Poor Quality', 'Buyback', 'Other'];

function createCreditItemHTML(id) {
  const saved = localStorage.getItem(CREDIT_LAST_REASON_KEY);
  const defaultReason = CREDIT_REASONS.includes(saved) ? saved : CREDIT_REASONS[0];
  const reasonOptions = CREDIT_REASONS.map(r => `<option value="${r}"${r === defaultReason ? ' selected' : ''}>${r}</option>`).join('');
  return `
    <div class="item-card" data-id="${id}">
      <div class="item-card__header">
        <div class="pill-toggle" role="group" aria-label="Item type">
          <button type="button" class="pill-toggle__btn pill-toggle__btn--active" aria-pressed="true" data-type-btn="retail">Retail</button>
          <button type="button" class="pill-toggle__btn" aria-pressed="false" data-type-btn="chub">Chub</button>
        </div>${ITEM_REMOVE_HTML}
      </div>
      <div data-fields-type="retail">
        <div class="item-card__row">
          <div class="item-field">
            <label class="item-field__label" for="ci-${id}-upc">UPC / Item #</label>
            <input type="text" class="form-input" id="ci-${id}-upc" placeholder="UPC" inputmode="numeric" autocomplete="off" enterkeyhint="next" data-fname="upc" />
          </div>
          ${qtyFieldHTML()}
        </div>
        <p class="field-hint">Don't know the item number? Type any name or description and submit it.</p>
      </div>
      <div class="hidden" data-fields-type="chub">
        <div class="item-field store-search-wrap--spaced">
          <label class="item-field__label" for="ci-${id}-name">Item</label>
          <div class="store-search-wrap">
            <input type="text" class="form-input" id="ci-${id}-name" placeholder="Search item or UPC…" autocomplete="off" autocorrect="off" spellcheck="false" inputmode="search" enterkeyhint="next" data-fname="name" />
            <div class="store-suggestions hidden" role="listbox" aria-label="Item suggestions"></div>
          </div>
          <p class="field-hint">Don't know the item number? Type any name or description and submit it.</p>
        </div>
        <div class="item-field">
          <label class="item-field__label" for="ci-${id}-weight">Weight (lbs)</label>
          <input type="number" class="form-input" id="ci-${id}-weight" placeholder="0.00" inputmode="decimal" step="0.01" min="0" enterkeyhint="next" data-fname="weight" />
        </div>
      </div>
      <div class="item-field">
        <label class="item-field__label" for="ci-${id}-reason">Reason</label>
        <select class="form-select" id="ci-${id}-reason" data-fname="reason">
          ${reasonOptions}
        </select>
      </div>
    </div>`;
}

const CREDIT_DRAFT_KEY = 'rc_draft_credit';
let creditList;
let storeSearch;

/* Returns the items, or null if any required field is empty (fields get highlighted). */
export function collectCreditItems(listEl = creditList.el) {
  let valid = true;
  const items = [...listEl.children].map(itemEl => {
    const type   = itemEl.querySelector('.pill-toggle__btn--active').dataset.typeBtn;
    const retail = type === 'retail';
    const f      = (n) => itemEl.querySelector(`[data-fname="${n}"]`);
    const prod   = f(retail ? 'upc' : 'name');
    const qty    = f(retail ? 'qty' : 'weight');
    if (!prod.value.trim()) valid = markInvalid(prod, retail ? 'Enter a UPC or item number' : 'Search for an item');
    if (!(parseFloat(qty.value) > 0)) valid = markInvalid(qty, retail ? 'Enter a quantity' : 'Enter the weight in lbs');
    return {
      type:    retail ? 'Retail' : 'Chub / Deli',
      product: prod.value.trim(),
      qty:     `${qty.value.trim()} ${retail ? 'units' : 'lbs'}`,
      reason:  f('reason').value,
    };
  });
  return valid ? items : null;
}

function handleCreditSubmit(e) {
  e.preventDefault();
  const storeInput = $('credit-store-input');
  let valid = true;
  if (!storeInput.value.trim()) valid = markInvalid(storeInput, 'Choose or type a store');
  const items = collectCreditItems();
  if (!valid || !items) { focusFirstInvalid($('credit-form')); return; }

  const store = storeInput.value.trim();
  const date  = today();
  rememberStore(store);
  submitForm({
    draftKey:    CREDIT_DRAFT_KEY,
    endpoint:    '/api/submit-credit',
    payload:     { salesperson: getName(), store, date, notes: $('credit-notes').value.trim(), items, timestamp: new Date().toISOString() },
    btn:         $('credit-submit-btn'),
    type:        'Credit',
    histLabel:   `${store} · ${plural(items.length, 'item')}`,
    formEl:      $('credit-form'),
    successEl:   $('credit-success-state'),
    summaryEl:   $('credit-success-summary'),
    data:        { store, date, items },
  });
}

function resetCreditForm() {
  $('credit-form').querySelector('.draft-note')?.remove();
  localStorage.removeItem(CREDIT_DRAFT_KEY);
  $('credit-store-input').value = '';
  storeSearch.updateNote();
  $('credit-notes').value = '';
  creditList.reset();
  $('credit-success-state').classList.add('hidden');
  $('credit-form').classList.remove('hidden');
}

export function initCredits() {
  creditList = createItemList({ listId: 'credit-items-list', countId: 'credit-items-count', buildHTML: createCreditItemHTML });
  const draft = loadDraft(CREDIT_DRAFT_KEY);
  if (draft) {
    $('credit-store-input').value = draft.store || '';
    $('credit-notes').value       = draft.notes || '';
    creditList.restore(draft.items || []);
    if (draftFilled(draft)) showDraftNote($('credit-form'), resetCreditForm);
  } else {
    creditList.add();
  }
  autosaveDraft(CREDIT_DRAFT_KEY, $('credit-form'), () => ({
    store: $('credit-store-input').value,
    notes: $('credit-notes').value,
    items: creditList.serialize(),
  }));

  creditList.el.addEventListener('change', (e) => {
    if (e.target.matches('[data-fname="reason"]')) localStorage.setItem(CREDIT_LAST_REASON_KEY, e.target.value);
  });

  $('add-credit-item-btn').addEventListener('click', () => { creditList.add(); creditList.focusItem(); });
  enterAsNext($('credit-form'));
  $('credit-form').addEventListener('submit', handleCreditSubmit);
  $('credit-submit-another-btn').addEventListener('click', resetCreditForm);

  storeSearch = initStoreSearch({ inputId: 'credit-store-input', boxId: 'store-suggestions', onPick: () => creditList.focusItem(creditList.el.firstElementChild) });
}
