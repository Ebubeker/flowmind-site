// Homepage: nav scroll state, scroll-reveal, count-ups
document.documentElement.classList.add('js');

const nav = document.getElementById('nav');
if (nav) {
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > window.innerHeight * 0.7);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

const reduce = window.matchMedia('(prefers-reduced-motion:reduce)').matches;

function countUp(el) {
  const t = +el.dataset.target, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '', dur = 1700, s = performance.now();
  (function tick(now) {
    const p = Math.min((now - s) / dur, 1), e = 1 - Math.pow(1 - p, 3);
    el.textContent = pre + Math.floor(e * t).toLocaleString() + suf;
    if (p < 1) requestAnimationFrame(tick);
  })(s);
}

if (reduce) {
  document.querySelectorAll('.reveal').forEach(e => e.classList.add('in'));
  document.querySelectorAll('.count').forEach(e =>
    e.textContent = (e.dataset.prefix || '') + (+e.dataset.target).toLocaleString() + (e.dataset.suffix || ''));
} else {
  const io = new IntersectionObserver((es) => {
    es.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      en.target.querySelectorAll?.('.count:not(.done)').forEach(c => { c.classList.add('done'); countUp(c); });
      if (en.target.classList.contains('count') && !en.target.classList.contains('done')) { en.target.classList.add('done'); countUp(en.target); }
      io.unobserve(en.target);
    });
  }, { threshold: .25 });
  document.querySelectorAll('.reveal').forEach(e => io.observe(e));
  document.querySelectorAll('.count').forEach(e => io.observe(e));
}
