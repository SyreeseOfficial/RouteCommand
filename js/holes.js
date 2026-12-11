/* Route Command — holes form (missing or low product) */
import { $, today, plural, getName, markInvalid, focusFirstInvalid, enterAsNext, confirmDialog } from './util.js';
import { submitForm, autosaveDraft, loadDraft, draftFilled, showDraftNote } from './submit.js';
import { createItemList, ITEM_BUTTONS_HTML } from './itemlist.js';
import { initStoreSearch, rememberStore } from './storesearch.js';
import { navigateTo } from './nav.js';

const HOLE_DRAFT_KEY = 'rc_draft_hole';
let holeList;
let storeSearch;

function createHoleItemHTML(id) {
  return `
    <div class="item-card" data-id="${id}">
      <div class="item-card__header">
        <div class="pill-toggle" role="group" aria-label="Item type">
          <button type="button" class="pill-toggle__btn pill-toggle__btn--active" aria-pressed="true" data-type-btn="retail">Retail</button>
          <button type="button" class="pill-toggle__btn" aria-pressed="false" data-type-btn="chub">Chub / Deli</button>
        </div>${ITEM_BUTTONS_HTML}
      </div>
      <div class="item-field">
        <label class="item-field__label" for="hi-${id}-name">Product</label>
        <div class="store-search-wrap">
          <input type="text" class="form-input" id="hi-${id}-name" placeholder="Search item or #…" autocomplete="off" autocorrect="off" spellcheck="false" inputmode="search" enterkeyhint="next" data-fname="name" />
          <div class="store-suggestions hidden" role="listbox" aria-label="Item suggestions"></div>
        </div>
        <p class="field-hint">Don't know the item number? Type any name or description and submit it.</p>
      </div>
      <div class="pill-toggle" role="group" aria-label="Status">
        <button type="button" class="pill-toggle__btn pill-toggle__btn--active" aria-pressed="true" data-status-btn="Out">Out</button>
        <button type="button" class="pill-toggle__btn" aria-pressed="false" data-status-btn="Low">Low</button>
      </div>
      <input type="hidden" value="Out" data-fname="status" />
      <div class="item-field hidden" data-low-only>
        <label class="item-field__label" for="hi-${id}-qtyleft">Quantity left (optional)</label>
        <input type="text" class="form-input" id="hi-${id}-qtyleft" placeholder="Units" inputmode="numeric" autocomplete="off" enterkeyhint="next" data-fname="qtyleft" />
      </div>
    </div>`;
}

/* Returns the items, or null if a field is missing or wrong (fields get highlighted). */
export function collectHoleItems(listEl = holeList.el) {
  let valid = true;
  const items = [...listEl.children].map(itemEl => {
    const f       = (n) => itemEl.querySelector(`[data-fname="${n}"]`);
    const retail  = itemEl.querySelector('.pill-toggle__btn--active').dataset.typeBtn === 'retail';
    const product = f('name').value.trim();
    const status  = f('status').value;
    const qtyLeft = status === 'Low' ? f('qtyleft').value.trim() : '';
    if (!product) valid = markInvalid(f('name'), 'Search for an item');
    if (qtyLeft && !/^[1-9]\d*$/.test(qtyLeft)) valid = markInvalid(f('qtyleft'), 'Enter a whole number, 1 or more');
    return { type: retail ? 'Retail' : 'Chub / Deli', product, status, qtyLeft };
  });
  return valid ? items : null;
}

function handleHoleSubmit(e) {
  e.preventDefault();
  const storeInput = $('hole-store-input');
  let valid = true;
  if (!storeInput.value.trim()) valid = markInvalid(storeInput, 'Choose or type a store');
  const items = collectHoleItems();
  if (!valid || !items) { focusFirstInvalid($('hole-form')); return; }

  const store = storeInput.value.trim();
  const date  = today();   // the day Submit was tapped, even if it sends later from the offline queue
  rememberStore(store);
  submitForm({
    draftKey:    HOLE_DRAFT_KEY,
    endpoint:    '/api/submit-hole',
    payload:     { salesperson: getName(), store, date, notes: $('hole-notes').value.trim(), items, timestamp: new Date().toISOString() },
    btn:         $('hole-submit-btn'),
    type:        'Holes',
    histLabel:   `${store} · ${plural(items.length, 'item')}`,
    formEl:      $('hole-form'),
    successEl:   $('hole-success-state'),
    summaryEl:   $('hole-success-summary'),
    data:        { store, date, items },
  });
}

function resetHoleForm() {
  $('hole-form').querySelector('.draft-note')?.remove();
  localStorage.removeItem(HOLE_DRAFT_KEY);
  $('hole-store-input').value = '';
  storeSearch.updateNote();
  $('hole-notes').value = '';
  holeList.reset();
  $('hole-success-state').classList.add('hidden');
  $('hole-form').classList.remove('hidden');
}

/* History's "Report again": a new report prefilled with an old one's store and items (notes start blank) */
export async function reportAgain({ store, items }) {
  const draft = loadDraft(HOLE_DRAFT_KEY);
  if (draft && draftFilled(draft) && !await confirmDialog('Replace your unsent Holes draft with this report?', 'Replace', true)) return;
  resetHoleForm();
  $('hole-store-input').value = store;
  storeSearch.updateNote();
  holeList.restore(items.map(i => ({
    type:   i.type === 'Retail' ? 'retail' : 'chub',
    values: { name: i.product, status: i.status, qtyleft: i.qtyLeft },
  })));
  $('hole-form').dispatchEvent(new Event('change'));   // save it as the draft
  navigateTo('holes');
}

export function initHoles() {
  holeList = createItemList({ listId: 'hole-items-list', countId: 'hole-items-count', buildHTML: createHoleItemHTML });
  const draft = loadDraft(HOLE_DRAFT_KEY);
  if (draft) {
    $('hole-store-input').value = draft.store || '';
    $('hole-notes').value       = draft.notes || '';
    holeList.restore(draft.items || []);
    if (draftFilled(draft)) showDraftNote($('hole-form'), resetHoleForm);
  } else {
    holeList.add();
  }
  autosaveDraft(HOLE_DRAFT_KEY, $('hole-form'), () => ({
    store: $('hole-store-input').value,
    notes: $('hole-notes').value,
    items: holeList.serialize(),
  }));

  $('add-hole-item-btn').addEventListener('click', () => { holeList.add(); holeList.focusItem(); });
  enterAsNext($('hole-form'));
  $('hole-form').addEventListener('submit', handleHoleSubmit);
  $('hole-submit-another-btn').addEventListener('click', resetHoleForm);

  storeSearch = initStoreSearch({ inputId: 'hole-store-input', boxId: 'hole-store-suggestions', onPick: () => holeList.focusItem(holeList.el.firstElementChild) });
}
