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

// Section 5: the background takes the hovered image's colour and returns to green on leave.
const collections = document.querySelector('.collections');
for (const card of collections.querySelectorAll('.card-img')) {
  card.addEventListener('mouseenter', () => { collections.style.backgroundColor = card.dataset.bg; });
  card.addEventListener('mouseleave', () => { collections.style.backgroundColor = ''; });
}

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

document.querySelector('.newsletter form').addEventListener('submit', e => e.preventDefault());
