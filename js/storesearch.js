/* Route Command — store search box shared by Credits and Holes */
import { $, catalog } from './util.js';
import { searchStores, runSearch, showSuggestions, hideSuggestions, pickSuggestion, suggestionKeydown } from './itemlist.js';

/* Last 3 stores sent to, offered when the field is focused and empty (72 stores is too many to browse) */
const RECENT_STORES_KEY = 'rc_recent_stores';
const recentStores = () => { try { return JSON.parse(localStorage.getItem(RECENT_STORES_KEY)) || []; } catch { return []; } };
export async function rememberStore(store) {
  if (!(await catalog('stores')).includes(store)) return;   // typed one-offs and typos aren't worth suggesting
  localStorage.setItem(RECENT_STORES_KEY, JSON.stringify([store, ...recentStores().filter(s => s !== store)].slice(0, 3)));
}

/* `onPick` runs after a suggestion is tapped. Returns updateNote, for when the form sets the value itself. */
export function initStoreSearch({ inputId, boxId, onPick }) {
  const input = $(inputId);
  const box   = $(boxId);

  /* A store that isn't in the list goes to the sheet as typed: say so, once the rep has left the field */
  const note = document.createElement('p');
  note.className = 'field-hint';
  input.closest('.store-search-wrap').insertAdjacentElement('afterend', note);
  const updateNote = async () => {
    const val = input.value.trim();
    note.textContent = val && !(await catalog('stores')).includes(val) ? 'Not in the store list. Sending as typed.' : '';
  };

  const showRecent = () => { const r = recentStores(); if (r.length && !input.value.trim()) showSuggestions(input, box, r); };
  input.addEventListener('focus', showRecent);
  input.addEventListener('input', () => {
    note.textContent = '';   // re-checked when the rep leaves the field, not mid-word
    if (input.value.trim()) runSearch(input, box, searchStores, 'No match. Check the spelling or use the exact store name'); else showRecent();
  });
  input.addEventListener('change', updateNote);
  updateNote();
  box.addEventListener('click', (e) => {
    const hit = e.target.closest('.store-suggestion');
    if (!hit) return;
    pickSuggestion(input, box, hit.dataset.value);
    onPick();
  });
  input.addEventListener('keydown', (e) => suggestionKeydown(e, input, box));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.store-search-wrap')) hideSuggestions(box);
  });
  return { updateNote };
}
