/* Route Command — the fun bits: loading jokes, confetti, custom greeting. All opt-in or blank by default. */

const JOKES = [
  'Counting beef sticks…', 'Slicing salami…', 'Weighing provolone…', 'Warming up the van…',
  'Checking the walk-in…', 'Stacking pallets…', 'Sharpening the slicer…', 'Chasing a cheese wheel…',
  'Sniffing pepperoni…', 'Taping the box twice…', 'Asking the forklift…', 'Fluffing the lettuce…',
  'Dusting off invoices…', 'Dialing in the case…', 'Bribing the printer…', 'Rolling the dolly…',
  'Pickling paperwork…', 'Reading fine print…', 'Cooling the cooler…', 'Waking the server…',
  'Herding receipts…', 'Folding paperwork…', 'Marinating the data…', 'Ringing the counter bell…',
  'Untangling the route…', 'Checking it twice…', 'Smoking the brisket…', 'Trimming the fat…',
  'Finding good mustard…', 'Loading the truck…', 'Stamping it official…', 'Sending a pigeon…',
  'Polishing the tongs…', 'Peeling the label…', 'Counting by fives…', 'Spinning the Susan…',
  'Grating parmesan…', 'Tying apron strings…', 'Looking busy…', 'Rounding up pickles…',
  'Squaring the corners…', 'Cutting the ribbon…', 'Wrangling the wrap…', 'Plugging in the scale…',
  'Zeroing the scale…', 'Finding a pen…', 'Letting dough rest…', 'Shaking the ketchup…',
  'Counting crates…', 'Buttering up the server…',
];

/* A random joke, never the one just shown */
export function pickJoke(last, list = JOKES) {
  let j;
  do j = list[Math.floor(Math.random() * list.length)]; while (j === last);
  return j;
}

/* Rotate jokes inside a busy button until the returned stop() is called. Returns a no-op when jokes are off. */
export function runJokes(btn, fallback) {
  if (localStorage.getItem('rc_no_jokes')) { btn.innerHTML = `<span class="spinner" aria-hidden="true"></span>${fallback}`; return () => {}; }
  let last = '';
  const show = () => { last = pickJoke(last); btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span class="joke"></span>`; btn.lastChild.textContent = last; };
  show();
  const t = setInterval(show, 3000);
  return () => clearInterval(t);
}

const GREETINGS = [
  '{timeofday}, {name}. Let\'s roll.', 'Hey {name}, ready to roll?', 'Good {timeofday}, {name}.', 'Welcome back, {name}.',
  'Look who showed up. Hi, {name}.', '{name}! The route awaits.', 'Let\'s get it, {name}.', '{timeofday} already? Let\'s go, {name}.',
  'Back at it, {name}.', 'Hey {name}. Keep it rolling.', 'Route Command is ready, {name}.', 'Big {timeofday} energy, {name}.',
  'Another day, another route, {name}.', 'Good to see you, {name}.', 'Hi {name}. Coffee first?', '{name} in the building.',
  'Let\'s make this a good one, {name}.', 'Rise and route, {name}.', 'Ready when you are, {name}.', 'Hello {name}. Beef sticks won\'t count themselves.',
  'Make it a good {timeofday}, {name}.', 'Boots on, {name}. Let\'s go.', '{timeofday}, {name}. You got this.', 'Hey {name}, the van is waiting.',
  'Nice to see you, {name}.', 'All set, {name}. Let\'s roll.', 'Time to move some product, {name}.', 'Hi {name}. Let\'s knock it out.',
  'Keep it simple today, {name}.', '{name}, the office is counting on you. No pressure.',
];

/* A random greeting template, never the one just shown */
export const pickGreeting = (last) => pickJoke(last, GREETINGS);

/* "{timeofday}, {name}. Let's roll." -> "Morning, Syreese. Let's roll." Blank template = no greeting. */
export function greetingText(template, fullName, hour) {
  const t = (template || '').trim();
  if (!t) return '';
  const timeofday = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
  return t.replace(/\{name\}/gi, fullName.split(' ')[0] || 'there').replace(/\{timeofday\}/gi, timeofday);
}

/* Red and gold burst from the bottom centre; skipped when the phone asks for less motion. */
export function confetti() {
  if (!localStorage.getItem('rc_confetti') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:1000';
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('i');
    const size = 6 + Math.random() * 6;
    p.style.cssText = `position:absolute;left:50%;bottom:20%;width:${size}px;height:${size * 0.5}px;background:${Math.random() < 0.5 ? '#c8102e' : '#d4af37'}`;
    const a = (Math.random() - 0.5) * Math.PI * 0.9, v = 250 + Math.random() * 350;
    p.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${Math.sin(a) * v}px,${-Math.cos(a) * v}px) rotate(${Math.random() * 720}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${Math.sin(a) * v * 1.3}px,${-Math.cos(a) * v * 0.4 + 300}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 },
    ], { duration: 1400 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 2200);
}
