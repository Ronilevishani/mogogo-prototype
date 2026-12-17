// Section 4: repeat the set until it always fills the screen, so the loop has no visible seam.
const SPEED = 40; // px per second
const track = document.querySelector('.marquee-track');
const set = track.querySelector('.marquee-set');

function buildLoop() {
  while (track.children.length > 1) track.lastElementChild.remove();
  const width = set.offsetWidth;
  const copies = Math.ceil(innerWidth / width) + 1;
  for (let i = 0; i < copies; i++) {
    const copy = set.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.append(copy);
  }
  track.style.setProperty('--set-width', `${width}px`);
  track.style.setProperty('--loop-time', `${width / SPEED}s`);
}
buildLoop();
let lastWidth = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== lastWidth) { lastWidth = innerWidth; buildLoop(); }
});

// The strip keeps moving under a still mouse, and CSS :hover would lag behind it,
// so check on every frame which category is really under the pointer and underline that one.
const marquee = document.querySelector('.marquee');
let pointer = null;
let hovered = null;
function trackHover() {
  const item = pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest('.marquee-set li');
  if (item !== hovered) {
    hovered?.classList.remove('is-hovered');
    item?.classList.add('is-hovered');
    hovered = item;
  }
  if (pointer) requestAnimationFrame(trackHover);
}
marquee.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const idle = !pointer;
  pointer = { x: e.clientX, y: e.clientY };
  if (idle) trackHover();
});
marquee.addEventListener('pointerleave', () => { pointer = null; });

const collections = document.querySelector('.collections');
// Section 5: the background takes the hovered image's colour and returns to green on leave.
// Colours are the collections' catalogue colours; the text turns white or near-black, whichever reads better (WCAG contrast).
const lum = h => [1, 3, 5].map(j => { const v = parseInt(h.substr(j, 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; })
  .reduce((a, v, j) => a + v * [.2126, .7152, .0722][j], 0);
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
function paint(bg) {
  collections.style.backgroundColor = bg;
  collections.style.setProperty('--fg', bg && contrast(bg, '#ffffff') < contrast(bg, '#1e1e1c') ? '#1e1e1c' : '#fff');
}
const phone = matchMedia('(hover: none) and (max-width: 760px)');
for (const card of collections.querySelectorAll('.card-img')) {
  card.addEventListener('mouseenter', () => { if (!phone.matches) paint(card.dataset.bg); });
  card.addEventListener('mouseleave', () => { if (!phone.matches) paint(''); });
}
// Phones have no hover: there, the image crossing the middle of the screen sets the colour while scrolling.
const inMiddle = new Set();
const middleWatcher = new IntersectionObserver(entries => {
  for (const e of entries) e.isIntersecting ? inMiddle.add(e.target) : inMiddle.delete(e.target);
  if (phone.matches) paint([...inMiddle][0]?.dataset.bg ?? '');
}, { rootMargin: '-50% 0px -50% 0px' });
for (const card of collections.querySelectorAll('.card-img')) middleWatcher.observe(card);

// Section 6: arrows slide between images, wrapping at both ends.
const slides = [...document.querySelectorAll('.slide')];
const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600;
let current = 0;

function go(dir) {
  for (const s of slides) for (const a of s.getAnimations()) a.finish();
  slides.forEach((s, i) => { s.hidden = i !== current; });
  const from = slides[current];
  current = (current + dir + slides.length) % slides.length;
  const to = slides[current];
  to.hidden = false;
  const timing = { duration, easing: 'cubic-bezier(.65, 0, .2, 1)' };
  to.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: 'none' }], timing);
  const out = from.animate([{ transform: 'none' }, { transform: `translateX(${dir * -100}%)` }], timing);
  out.onfinish = () => { if (slides[current] !== from) from.hidden = true; };
}
for (const b of document.querySelectorAll('.slider-nav button')) {
  b.addEventListener('click', () => go(Number(b.dataset.dir)));
}

// Swipe on touch screens
const slider = document.querySelector('.slider');
let startX = null;
slider.addEventListener('pointerdown', e => { startX = e.pointerType === 'mouse' ? null : e.clientX; });
slider.addEventListener('pointerup', e => {
  if (startX === null) return;
  const moved = e.clientX - startX;
  startX = null;
  if (Math.abs(moved) > 40) go(moved < 0 ? 1 : -1);
});
slider.addEventListener('pointercancel', () => { startX = null; });

// Menu
const menu = document.querySelector('.menu');
document.querySelector('.burger').addEventListener('click', () => menu.showModal());
menu.addEventListener('click', e => { if (e.target.closest('a, .menu-close')) menu.close(); });
menu.addEventListener('close', () => setMega(false));
matchMedia('(min-width: 961px)').addEventListener('change', e => { if (e.matches) menu.close(); });

// Mega menu: hover on wide screens, an expandable list inside the menu on phones
const mega = document.querySelector('.mega');
const products = document.querySelector('.products');
const menuProducts = document.querySelector('.menu-products > button');
const canHover = matchMedia('(hover: hover)');
const small = matchMedia('(max-width: 960px)');
const megaHome = mega.nextSibling;
let closeTimer;

function setMega(open) {
  clearTimeout(closeTimer);
  if (!open && catLinks) showSubs(null);
  mega.classList.toggle('is-open', open);
  if (open) document.querySelector('.site-head')?.classList.remove('is-hidden');
  for (const b of [products, menuProducts]) b.setAttribute('aria-expanded', open);
}
function placeMega() {
  setMega(false);
  if (small.matches) menuProducts.after(mega);
  else megaHome.before(mega);
}
placeMega();
small.addEventListener('change', placeMega);

for (const el of [products, mega]) {
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !small.matches) setMega(true); });
  el.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse' && !small.matches) closeTimer = setTimeout(setMega, 200, false);
  });
}
products.addEventListener('click', e => {
  const open = mega.classList.contains('is-open');
  setMega(canHover.matches && e.detail ? true : !open);
  if (!e.detail && !open) mega.querySelector('a').focus(); // opened from the keyboard
});
menuProducts.addEventListener('click', () => setMega(!mega.classList.contains('is-open')));
mega.addEventListener('click', e => { if (e.target.closest('a')) setMega(false); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || small.matches || !mega.classList.contains('is-open')) return;
  if (mega.contains(document.activeElement)) products.focus();
  setMega(false);
});
document.addEventListener('pointerdown', e => { if (!small.matches && !e.target.closest('.mega, .products')) setMega(false); });
mega.addEventListener('focusout', e => {
  if (!small.matches && e.relatedTarget && !e.relatedTarget.closest('.mega, .products')) setMega(false);
});


// Mega menu: sub-categories appear only while a category is hovered (as in direction 1).
// On phones, inside the menu, a tap on a category shows its list instead.
var catLinks = [...mega.querySelectorAll('.mega-catlist a')];
var subLists = [...mega.querySelectorAll('.mega-subs .mega-list')];
const subsBox = mega.querySelector('.mega-subs');
var subTimer;
function showSubs(link) {
  clearTimeout(subTimer);
  for (const a of catLinks) a.classList.toggle('is-on', a === link);
  for (const u of subLists) u.classList.toggle('is-on', !!link && u.dataset.cat === link.dataset.cat);
}
const hideSubs = () => { subTimer = setTimeout(showSubs, 150, null); };
for (const a of catLinks) {
  a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showSubs(a); });
  a.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideSubs(); });
  a.addEventListener('focus', () => showSubs(a));
  a.addEventListener('click', e => {
    if (!small.matches) return;
    e.preventDefault(); e.stopPropagation();
    showSubs(a.classList.contains('is-on') ? null : a);
    if (a.classList.contains('is-on')) a.closest('li').after(subsBox); // the list opens right under the tapped category
  });
}
subsBox.addEventListener('pointerenter', () => clearTimeout(subTimer));
subsBox.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideSubs(); });
const subsHome = mega.querySelector('.mega-cats');
small.addEventListener('change', () => { subsHome.append(subsBox); showSubs(null); });

// Header: hides on scroll down, returns after a small scroll up (or near the top, or while the mega menu is open).
const head = document.querySelector('.site-head');
// Text colour follows what is under the header: light sections get the dark ink, dark ones the cream.
// Over the hero it stays as designed (white). Collections follows its own text colour (it changes on hover).
const LIGHT = '.about, .categories, .pair, .sustain, .news';
function tone() {
  const y = 34, x = innerWidth / 2;
  const el = document.elementsFromPoint(x, y).find(e => !head.contains(e));
  const sec = el?.closest('.hero, .pair, main > section, .sustain, .news, .footer');
  let mode = '';
  if (sec && !sec.matches('.hero')) {
    if (sec.matches('.collections')) mode = getComputedStyle(sec).color === 'rgb(255, 255, 255)' ? 'on-dark' : 'on-light';
    else mode = sec.matches(LIGHT) ? 'on-light' : 'on-dark';
  }
  head.classList.toggle('on-light', mode === 'on-light');
  head.classList.toggle('on-dark', mode === 'on-dark');
}
tone();
document.querySelector('.collections').addEventListener('transitionend', tone);
let lastY = scrollY, upBy = 0;
addEventListener('scroll', () => {
  const y = scrollY, d = y - lastY; lastY = y;
  upBy = d < 0 ? upBy - d : 0;
  if (mega.classList.contains('is-open') || document.querySelector('.menu[open]')) return;
  if (y < 80 || upBy > 12) head.classList.remove('is-hidden');
  else if (d > 0) head.classList.add('is-hidden');
  tone();
}, { passive: true });
