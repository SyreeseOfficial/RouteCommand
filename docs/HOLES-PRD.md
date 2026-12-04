# PRD: Holes (shelf and service case gap reporting)

Temporary spec for one feature. Delete this file after the feature ships and `PRD.md` / `CHANGELOG.md` are updated.

## 1. Goal

Let someone standing in a store report missing or low product in a few taps, so the information reaches Ian in a spreadsheet. What Ian does with it (order changes, showing stores proof) happens outside the app.

- **Users:** sales writers, drivers, demo reps.
- **Typical report:** one store, 1 to 3 products.
- **Success:** a one-product report takes store, product, submit. No other required fields.

A "hole" is any of: a missing retail item, a retail item running low, or a chub missing (or low) in the service case.

## 2. Navigation

- New tab **Holes**, second in the sidebar and phone menu: Credits, **Holes**, Donations, Receipts, History, Settings.
- Credits stays the default tab.
- URL `/holes`, page title "Holes · Route Command", new icon in the same line style as the others.

## 3. Form

Looks and behaves like Credits. Header: "Holes". Subtitle: "Report missing or low product to Ian." (name comes from `data-recipient`).

```
Store            [ Search store…              ]

Hole items                              1 item
┌──────────────────────────────────────────────┐
│ [Retail | Chub / Deli]              ⧉    ✕   │
│ Product        [ Search item or #…        ]  │
│ [Out | Low]                                  │
│ Quantity left (optional)  [      ]  ← Low only
└──────────────────────────────────────────────┘
[ + Add another item ]

Notes (optional) [                             ]

[            Submit holes                      ]
```

### Fields

| Field | Required | Behavior |
|---|---|---|
| Store | Yes | Same as Credits: search the store list, last 3 stores on empty focus (list shared with Credits), unlisted names allowed with the "Sending as typed" note. |
| Retail / Chub / Deli | Yes | Toggle per item. Default **Retail**. |
| Product | Yes | One search box for both types, over the existing `donationItems` list (name or item number). Unlisted text is allowed and sent as typed. |
| Out / Low | Yes | Toggle per item. Default **Out**. |
| Quantity left | No | Shown only when Low. Blank by default. Whole number, 1 or more, counted in units for both types. Cleared and not sent when Out. |
| Notes | No | One box for the whole report. |

Not on the form: date (recorded automatically at submit), reporter name (from the saved identity), photos, cause or reason.

### Item cards

Same as Credits: add, duplicate, remove with Undo, item count, remove hidden when only one item. Duplicate keeps Retail/Chub and Out/Low, and blanks product and quantity.

### Speed

- Picking a store moves focus to the first product box.
- Keyboard "next" moves between fields, as in Credits.
- Minimum 48px touch targets.

### Validation

- Missing store: "Choose or type a store".
- Missing product: "Search for an item".
- Quantity left, if filled, must be a whole number of 1 or more. Mark it invalid; do not silently change it.
- First invalid field gets focus.

## 4. UI and UX style

**Rule: Holes looks and behaves like the Credits tab.** A person who knows Credits should need no explanation. If this document and the Credits tab disagree on a visual detail, copy Credits. The only differences are the ones listed in section 3.

### Layout (same markup and classes as Credits)

| Part | Use |
|---|---|
| Page header | `view__header`, `view__title`, `view__sub` |
| Form container | `form-card` with `form-grid` |
| Fields | `form-group`, `form-label`, `form-label--optional`, `form-input`, `form-textarea` |
| Store search | `store-search-wrap`, `store-suggestions` |
| Item cards | `item-card`, `item-card__header`, `item-field`, `item-field__label` |
| Toggles | `pill-toggle` for both Retail / Chub / Deli and Out / Low |
| Add item | `btn btn--outline btn--full btn--add-item` |
| Submit | `submit-bar` with `btn btn--red btn--full` |
| Success screen | `success-state`, same icons and buttons |

With no date field, Store has no neighbor on its row, so it takes the full width.

### Look

- Colors, fonts, spacing, corners and shadows come from the existing variables and classes in `style.css`. No new hex values.
- Dark and light mode both work with no Holes-specific theme rules.
- History type label color: `--color-text`, since gold, red and blue are taken.
- Nav icon: inline SVG symbol, 24px grid, 2px stroke, `currentColor`, like the others.

### Interaction

- Same tap, hover, focus and transition behavior as Credits. No new animations; reduced-motion settings keep working.
- Same phone and desktop layouts, including the submit bar.
- Same wording style: short labels, sentence case ("Submit holes", "Add another item").
- Same accessibility: a label on every input, `aria-pressed` on toggles, visible focus, 48px touch targets.
- Showing or hiding Quantity left must not move focus.

## 5. Code reuse (YAGNI)

Reuse existing code wherever possible. Build only what this document asks for.

| Need | Reuse |
|---|---|
| Item add, duplicate, remove, undo, count | `createItemList`, `ITEM_BUTTONS_HTML` (`js/itemlist.js`) |
| Store search, recent stores, "Sending as typed" note | The code in `js/credits.js`. Move it to a shared place and pass in the field IDs; do not copy it. |
| Product search and suggestions | The existing `data-fname="name"` search in `createItemList` |
| Submit, success screen, errors | `submitForm` |
| Drafts | `autosaveDraft`, `loadDraft`, `draftFilled`, `showDraftNote` |
| Offline queue | `outbox`, `queue.js`, unchanged if possible |
| Validation and keyboard | `markInvalid`, `focusFirstInvalid`, `enterAsNext` |

- No new libraries, frameworks or build steps.
- No generic "form builder" or other abstraction for future tabs.
- Share code only when Holes actually needs it. Do not refactor unrelated parts of Credits or Donations.
- New CSS only if no existing class does the job.
- Nothing from "Not in version 1" gets groundwork.

One catch: `createItemList` treats `.pill-toggle__btn--active` / `data-type-btn` as the Retail / Chub toggle. The second toggle (Out / Low) needs its own data attribute and must be included in draft save, restore and duplicate.

## 6. After submit

- Success screen like Credits: checkmark, title "Holes reported", "Ian has your hole report.", summary (store, then each item: type, product, Out or Low, quantity left if given).
- Buttons: "Report another" (completely blank form) and "View in history".
- Offline: the existing "Saved offline" screen, and the report sends later.
- Sending the same product and store again is accepted. No duplicate warning.

## 7. Drafts, offline, history

Reuse the existing Credits machinery:

- Draft autosave with "Draft restored · Clear". The draft keeps Out/Low and quantity left.
- Offline queue and retry.
- History entry: type "Holes", label `Store · N items`, expandable details, Copy details, Retry, delete. It gets its own type color from existing CSS variables.

### New: "Report again"

- A button on Holes rows in History.
- Opens the Holes form filled with that report's store and items (type, product, Out/Low, quantity left). Notes start blank.
- The user removes fixed items, adjusts the rest, and submits. It is a new report with a new timestamp; the old row is unchanged.
- If a filled Holes draft exists, ask before replacing it.
- Limit: History holds only the last 15 submissions of all types, on that phone.

## 8. Data Ian receives (backend is a later phase)

**One row per product** in a Holes spreadsheet:

| Timestamp | Date | Reporter | Store | Type | Product | Status | Qty left | Notes | Done | Submission ID (hidden) |
|---|---|---|---|---|---|---|---|---|---|---|

- Type: `Retail` or `Chub / Deli`. Status: `Out` or `Low`.
- Date is the local day the user tapped Submit, even if the report sent later from the offline queue.
- Done is a checkbox for Ian.
- Alerts: same as Credits. `CreditCode.gs` sends none itself; if Ian has a notification set on the Credits sheet, set the same on this one.
- Proof for stores: Ian filters the sheet by store. Nothing extra in the app.

Payload the front end sends to `/api/submit-hole`:

```json
{
  "salesperson": "Name",
  "store": "QFC 819 Bothell",
  "date": "YYYY-MM-DD",
  "timestamp": "ISO 8601",
  "notes": "",
  "submissionId": "added by submitForm",
  "items": [
    { "type": "Retail", "product": "278 Ovengold Turkey", "status": "Low", "qtyLeft": "2" }
  ]
}
```

## 9. Scope

### Phase 1: front end (build first)

- `index.html`: view, nav entries, icon.
- New `js/holes.js`, modeled on `js/credits.js`; share the store search instead of copying it.
- `js/itemlist.js`: reuse `createItemList`. Store Out/Low so drafts and duplicate keep it. Do not name the quantity field `qty`: the existing handler forces that field to at least 1.
- `js/nav.js`, `app.js`: register the view.
- `js/summary.js`, `js/history.js`: Holes summary and "Report again".
- `style.css`: only what is new, using existing variables.
- Tests for item collection and summary.

Until Phase 2 exists, submitting cannot succeed, so **do not release Phase 1 to staff on its own.**

### Phase 2: backend (later, guided setup)

- New Google Sheet and `HoleCode.gs`, deployed by hand.
- Route in `netlify/functions/submit.mjs` and env var `GAS_URL_HOLE`.
- Syreese gets step-by-step spreadsheet setup instructions, like Credits.

### Not in version 1

Photos, cause field, suggested order quantities, store history screen, duplicate warnings, new alerts, reports or dashboards.

## 10. Done when

1. Holes tab appears second on desktop and phone, in light and dark mode.
2. A one-item report needs only store, product, submit.
3. Out hides quantity left; Low shows it, optional.
4. Draft survives a reload.
5. An offline submit queues and sends on reconnect (needs Phase 2).
6. History shows the report; "Report again" refills the form.
7. Each product lands as its own sheet row (needs Phase 2).
8. `npm test` and `npm run build` pass; Credits and Donations behave as before.

## 11. Check before building

- Product list: judged "mostly" complete for retail and service case. Free typing covers misses; add products to `data.json` as they show up.
