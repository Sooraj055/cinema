/* The hero's living details: birds, fireflies, gentle depth on scroll, and quiet arrivals below. */
(() => {
  const hero = document.querySelector('[data-hero]');
  const canvas = document.querySelector('[data-dusk]');
  const title = document.querySelector('[data-fit]');
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const set = (k, v) => hero.style.setProperty(k, v);

  // Long names shrink to fit the width instead of running off the screen.
  const fit = () => {
    title.style.fontSize = '';
    const room = hero.clientWidth - 40;
    const names = [...title.querySelectorAll('.name')];
    const stacked = getComputedStyle(names[0]).display === 'block';
    const range = document.createRange();
    range.selectNodeContents(title);
    const width = stacked ? Math.max(...names.map(n => n.offsetWidth)) : range.getBoundingClientRect().width;
    if (width > room) title.style.fontSize = `${parseFloat(getComputedStyle(title).fontSize) * room / width}px`;
  };

  const ctx = canvas.getContext('2d');
  let w, h, density;
  const size = () => {
    density = Math.min(devicePixelRatio || 1, 1.5);
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = w * density;
    canvas.height = h * density;
    fit();
  };
  size();
  addEventListener('resize', size);
  document.fonts?.ready.then(fit);
  if (calm) return;

  const birds = Array.from({ length: 6 }, (_, i) => ({
    dx: [0, 26, 50, 24, 80, 58][i], dy: [0, -11, -20, 15, -31, 24][i], beat: 4.6 + (i * 37 % 10) / 8, at: i * 1.7
  }));
  const flies = Array.from({ length: 16 }, () => ({
    x: Math.random(), y: .66 + Math.random() * .28, a: Math.random() * 6.28, r: .7 + Math.random() * .9, s: .3 + Math.random() * .5
  }));
  const draw = t => {
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // A small flock heads home across the afterglow, then the sky rests.
    const pass = (t % 34) / 22;
    if (pass < 1) {
      const span = w + 260;
      const y0 = h * (.5 - pass * .1);
      ctx.strokeStyle = 'rgba(24,26,20,.72)';
      ctx.lineCap = 'round';
      birds.forEach(b => {
        const glide = Math.sin(t * .55 + b.at) > .45 ? .25 : 1;
        const flap = Math.sin(t * b.beat + b.at) * glide;
        const x = w + 90 - pass * span + b.dx, y = y0 + b.dy + Math.sin(t * .7 + b.at) * 4;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - 6.5, y - 1 - flap * 3.4);
        ctx.quadraticCurveTo(x - 2.6, y - 2.2 - flap * 1.4, x, y);
        ctx.quadraticCurveTo(x + 2.6, y - 2.2 - flap * 1.4, x + 6.5, y - 1 - flap * 3.4);
        ctx.stroke();
      });
    }
    ctx.fillStyle = '#ffd98a';
    flies.forEach(f => {
      const glow = Math.max(0, Math.sin(t * f.s * 1.6 + f.a));
      const x = f.x * w + Math.sin(t * f.s + f.a) * 16, y = f.y * h + Math.cos(t * f.s * .8 + f.a) * 11;
      ctx.globalAlpha = glow * .16;
      ctx.beginPath(); ctx.arc(x, y, f.r * 4, 0, 6.3); ctx.fill();
      ctx.globalAlpha = glow * .85;
      ctx.beginPath(); ctx.arc(x, y, f.r, 0, 6.3); ctx.fill();
    });
    ctx.globalAlpha = 1;
  };
  let raf = 0, last = 0, mx = 0, tx = 0;
  const loop = now => {
    raf = requestAnimationFrame(loop);
    if (now - last < 30 || (root.classList.contains('intro-open') && !root.classList.contains('film-rolling'))) return;
    last = now;
    draw(now / 1000);
    if (Math.abs(tx - mx) > .02) { mx += (tx - mx) * .07; set('--mx', `${mx.toFixed(2)}px`); }
  };
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (e.isIntersecting) raf = requestAnimationFrame(loop);
    hero.classList.toggle('resting', !e.isIntersecting);
  }).observe(hero);
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') tx = (.5 - e.clientX / w) * 12; });

  // Depth on scroll: titles leave first, scenery lingers. The film strip runs with the page.
  const strip = document.querySelector('.film-divider');
  let queued = false;
  const onScroll = () => {
    queued = false;
    const y = Math.max(0, scrollY);
    strip.style.setProperty('--reel', `${(-y * .35 % 21).toFixed(1)}px`);
    if (y > h) return;
    set('--sy1', `${(y * .035).toFixed(1)}px`);
    set('--sy2', `${(-y * .05).toFixed(1)}px`);
    set('--sy3', `${(y * .22).toFixed(1)}px`);
    set('--fade', Math.max(0, 1 - y / (h * .55)).toFixed(3));
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });

  // Each block below settles in once as it is reached.
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    e.target.classList.add('seen');
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.section-heading,.event-list li,.hall,.venue-copy,.count-inner,.credits h2,.family-grid>div,.bye').forEach(el => {
    if (el.matches('.event-list li,.family-grid>div')) el.style.setProperty('--wait', `${[...el.parentNode.children].indexOf(el) * .09}s`);
    el.classList.add('armed');
    seen.observe(el);
  });
})();
