/* Route Command — settings, identity, install tip, bookmark guide */
import { $, plural, catalog, confirmDialog, showToast, showTip, dismiss, setPill, getName, APP_VERSION, BUILD, ERROR_KEY, NAME_KEY, RECIPIENT, DEFAULT_VEHICLE_KEY } from './util.js';
import { navigateTo } from './nav.js';
import { outbox, queuedCount } from './outbox.js';
import { updateQueueBadge } from './queue.js';
import { greetingText, pickGreeting } from './fun.js';

const resetBtn         = document.getElementById('reset-btn');
const defaultVehicleEl = document.getElementById('default-vehicle');

export async function initIdentity() {
  const NAMES = await catalog('names');
  const opts = NAMES.map(n => `<option value="${n}">${n}</option>`).join('');
  const gate = document.getElementById('name-gate');
  const gateSel = document.getElementById('name-gate-select');
  const settingsSel = document.getElementById('identity-select');
  gateSel.innerHTML = '<option value="" disabled selected>Select your name</option>' + opts;
  settingsSel.innerHTML = opts;
  document.querySelectorAll('[data-recipient]').forEach(el => { el.textContent = RECIPIENT; });

  const sync = () => { settingsSel.value = getName(); updateQueueBadge(); renderGreeting(); };
  if (NAMES.includes(getName())) { sync(); showInstallTip(); } else gate.classList.remove('hidden');

  gateSel.addEventListener('change', () => { $('name-gate-error').textContent = ''; });
  document.getElementById('name-gate-submit').addEventListener('click', () => {
    if (!gateSel.value) { $('name-gate-error').textContent = 'Choose your name'; return; }
    localStorage.setItem(NAME_KEY, gateSel.value);
    sync();
    gate.classList.add('hidden');
    showInstallTip();
  });
  settingsSel.addEventListener('change', () => {
    localStorage.setItem(NAME_KEY, settingsSel.value);
    updateQueueBadge();
    renderGreeting();
    showToast(`Submitting as ${settingsSel.value} now`);
  });
}

/* Default vehicle persistence */
if (defaultVehicleEl) {
  defaultVehicleEl.addEventListener('change', () => {
    localStorage.setItem(DEFAULT_VEHICLE_KEY, defaultVehicleEl.value);
    showToast('Default vehicle saved');
    const vehicleTagEl = document.getElementById('vehicle-tag');
    if (vehicleTagEl) vehicleTagEl.value = defaultVehicleEl.value;
  });
}

/* Already installed: the install help has nothing left to offer */
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
if (isStandalone()) $('app-setup-section').classList.add('hidden');

/* Chrome/Android offers a real one-tap install: show the button only while the browser says it can */
let installEvent;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; $('install-btn').classList.remove('hidden'); });
window.addEventListener('appinstalled', () => $('app-setup-section').classList.add('hidden'));
$('install-btn').addEventListener('click', async () => {
  installEvent.prompt();
  await installEvent.userChoice;
  installEvent = null;
  $('install-btn').classList.add('hidden');   // the prompt can only be used once
});

/* One-time hint for phone users, shown the first time they get into the app */
const INSTALL_TIP_KEY = 'rc_install_tip_seen';
function showInstallTip() {
  if (isStandalone() || !matchMedia('(pointer: coarse)').matches || localStorage.getItem(INSTALL_TIP_KEY)) return;
  localStorage.setItem(INSTALL_TIP_KEY, '1');

  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.setAttribute('role', 'status');
  tip.innerHTML = `<p>Tip: install Route Command on your phone. Open <button type="button" class="tip__link">Settings → Add to home screen</button>.</p>
    <button type="button" class="tip__close" aria-label="Dismiss">×</button>`;
  tip.querySelector('.tip__link').addEventListener('click', () => { navigateTo('settings'); dismiss(tip); });
  tip.querySelector('.tip__close').addEventListener('click', () => dismiss(tip));
  showTip(tip);
  setTimeout(() => dismiss(tip), 8000);   // it's a hint, not a notice
}

$('app-version').textContent = `v${APP_VERSION} · build ${BUILD}`;
$('copy-diagnostics-btn').addEventListener('click', async () => {
  let err = null;
  try { err = JSON.parse(localStorage.getItem(ERROR_KEY)); } catch { /* treat as none */ }
  const text = [
    `Route Command v${APP_VERSION} · build ${BUILD}`,
    `Name: ${getName() || 'not set'}`,
    `Online: ${navigator.onLine ? 'yes' : 'no'}`,
    `Waiting to send: ${await queuedCount().catch(() => '?')}`,
    `Last sent: ${localStorage.getItem('rc_last_synced') || 'never'}`,
    `Last error: ${err ? `${err.at} ${err.message}` : 'none'}`,
    `Installed app: ${isStandalone() ? 'yes' : 'no'}`,
    `Browser: ${navigator.userAgent}`,
  ].join('\n');
  try { await navigator.clipboard.writeText(text); showToast('Diagnostics copied'); } catch { showToast("Couldn't copy"); }
});

if (resetBtn) {
  resetBtn.addEventListener('click', async () => {
    const unsent = await queuedCount().catch(() => 0);
    const warning = unsent
      ? `${plural(unsent, 'submission')} ${unsent === 1 ? "hasn't" : "haven't"} sent yet and will be lost. Reset anyway?`
      : 'Reset Route Command? This will clear all saved data and return to the login screen.';
    if (!await confirmDialog(warning, 'Reset', true)) return;
    localStorage.clear();
    await outbox.clear().catch(() => {});
    location.reload();
  });
}

/* Appearance. Auto and Red are the defaults, so they store nothing. */
const systemLight = matchMedia('(prefers-color-scheme: light)');
const themeBtns  = document.querySelectorAll('#theme-toggle [data-theme]');
const accentBtns = document.querySelectorAll('#accent-picker [data-accent]');

function applyTheme() {
  const choice = localStorage.getItem('rc_theme') || 'auto';
  const light = choice === 'light' || (choice === 'auto' && systemLight.matches);
  document.documentElement.classList.toggle('light', light);
  document.querySelector('meta[name=theme-color]').content = light ? '#f0f0f0' : '#0b0b0b';
  themeBtns.forEach(b => setPill(b, b.dataset.theme === choice));
}

function applyAccent() {
  const choice = localStorage.getItem('rc_accent') || 'red';
  document.documentElement.dataset.accent = choice;
  accentBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.accent === choice));
}

themeBtns.forEach(b => b.addEventListener('click', () => {
  if (b.dataset.theme === 'auto') localStorage.removeItem('rc_theme');
  else localStorage.setItem('rc_theme', b.dataset.theme);
  applyTheme();
}));
accentBtns.forEach(b => b.addEventListener('click', () => {
  if (b.dataset.accent === 'red') localStorage.removeItem('rc_accent');
  else localStorage.setItem('rc_accent', b.dataset.accent);
  applyAccent();
}));
systemLight.addEventListener('change', applyTheme);   // Auto follows the phone while the app is open
applyTheme();
applyAccent();

/* Review before sending: off is the default, so it stores nothing (js/submit.js reads rc_review) */
const reviewBtns = document.querySelectorAll('#review-toggle [data-review]');
const applyReview = () => reviewBtns.forEach(b => setPill(b, (b.dataset.review === 'on') === !!localStorage.getItem('rc_review')));
reviewBtns.forEach(b => b.addEventListener('click', () => {
  if (b.dataset.review === 'on') localStorage.setItem('rc_review', '1');
  else localStorage.removeItem('rc_review');
  applyReview();
}));
applyReview();

/* Extras. Confetti stores rc_confetti when on; jokes and greeting store rc_no_jokes / rc_no_greeting when off. */
const bindToggle = (id, attr, key, onWhen) => {
  const btns = document.querySelectorAll(`#${id} [data-${attr}]`);
  const paint = () => btns.forEach(b => setPill(b, (b.dataset[attr] === 'on') === (!!localStorage.getItem(key) === onWhen)));
  btns.forEach(b => b.addEventListener('click', () => {
    if ((b.dataset[attr] === 'on') === onWhen) localStorage.setItem(key, '1'); else localStorage.removeItem(key);
    paint();
  }));
  paint();
};
bindToggle('confetti-toggle', 'confetti', 'rc_confetti', true);
bindToggle('jokes-toggle', 'jokes', 'rc_no_jokes', false);
bindToggle('greeting-toggle', 'greeting', 'rc_no_greeting', false);
$('greeting-toggle').addEventListener('click', () => renderGreeting());

/* One random greeting per app open; it stays put while the app is open */
const greetingTemplate = pickGreeting('');
function renderGreeting() {
  const el = $('greeting');
  el.textContent = localStorage.getItem('rc_no_greeting') ? '' : greetingText(greetingTemplate, getName(), new Date().getHours());
  el.classList.toggle('hidden', !el.textContent);
}
renderGreeting();

/* ── Bookmark guide ─── */
const BOOKMARK_CONTENT = {
  ios: {
    homescreen: [
      { text: 'Open Route Command in <strong>Safari</strong> (must be Safari, not Chrome).' },
      { text: 'Tap the <strong>Share button</strong> (the box with an arrow pointing up) at the bottom of the screen.' },
      { text: 'Scroll down and tap <strong>"Add to Home Screen."</strong>' },
      { text: 'Tap <strong>"Add"</strong> in the top right. The icon will appear on your home screen.' },
    ],
    bookmark: [
      { text: 'Open Route Command in <strong>Safari</strong>.' },
      { text: 'Tap the <strong>Share button</strong> (box with arrow pointing up) at the bottom.' },
      { text: 'Tap <strong>"Add Bookmark."</strong>' },
      { text: 'Choose a location and tap <strong>"Save."</strong>' },
    ],
  },
  android: {
    homescreen: [
      { text: 'Open Route Command in <strong>Chrome</strong>.' },
      { text: 'Tap the <strong>three-dot menu</strong> (⋮) in the top right corner.' },
      { text: 'Tap <strong>"Add to Home Screen"</strong> or <strong>"Install App."</strong>' },
      { text: 'Confirm the prompt. The icon will appear on your home screen.' },
    ],
    bookmark: [
      { text: 'Open Route Command in <strong>Chrome</strong>.' },
      { text: 'Tap the <strong>three-dot menu</strong> (⋮) in the top right corner.' },
      { text: 'Tap the <strong>star icon</strong> to save a bookmark.' },
      { text: 'Edit the name if you like and tap <strong>"Save."</strong>' },
    ],
  },
};

function renderBookmarkInstructions(os, type) {
  const el    = document.getElementById('bookmark-instructions');
  if (!el) return;
  const steps = BOOKMARK_CONTENT[os]?.[type] || [];
  el.innerHTML = steps.map((s, i) => `
    <div class="bookmark-step">
      <span class="bookmark-step__num">${i + 1}</span>
      <p>${s.text}</p>
    </div>`).join('');
}

export function initBookmarkGuide() {
  let os   = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : 'android';   // iPadOS 13+ reports as Mac; rare for this app
  let type = 'homescreen';

  const osToggle   = document.getElementById('bookmark-os-toggle');
  const typeToggle = document.getElementById('bookmark-type-toggle');
  osToggle?.querySelectorAll('.pill-toggle__btn').forEach(b => setPill(b, b.dataset.os === os));
  renderBookmarkInstructions(os, type);

  osToggle?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-os]');
    if (!btn) return;
    os = btn.dataset.os;
    osToggle.querySelectorAll('.pill-toggle__btn').forEach(b => setPill(b, b.dataset.os === os));
    renderBookmarkInstructions(os, type);
  });

  typeToggle?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-btype]');
    if (!btn) return;
    type = btn.dataset.btype;
    typeToggle.querySelectorAll('.pill-toggle__btn').forEach(b => setPill(b, b.dataset.btype === type));
    renderBookmarkInstructions(os, type);
  });
}
