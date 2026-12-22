(() => {
  const W = window.WEDDING;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const get = path => path.split('.').reduce((o, k) => o == null ? o : o[k], W);

  $$('[data-w]').forEach(el => {
    const value = get(el.dataset.w);
    el.textContent = value ?? '';
    el.hidden = value == null || value === '';
  });
  document.title = `${W.bride} & ${W.groom} · Talkies`;
  const list = document.querySelector('[data-events]');
  const template = document.querySelector('template[data-event]');
  W.events.forEach(event => {
    const row = template.content.cloneNode(true);
    $$('[data-e]', row).forEach(el => { el.textContent = event[el.dataset.e] || ''; });
    list.append(row);
  });

  const where = `${W.venue}, ${W.address}`;
  $$('[data-maps]').forEach(link => {
    link.href = W.mapsUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(where);
  });
  const start = new Date(W.start);
  const valid = !Number.isNaN(start.getTime());
  const utc = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  $$('[data-calendar]').forEach(link => {
    if (!valid) { link.hidden = true; return; }
    const end = new Date(+start + (W.durationHours || 2) * 3600000);
    link.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      `&text=${encodeURIComponent(`Wedding of ${W.bride} & ${W.groom}`)}` +
      `&dates=${utc(start)}/${utc(end)}&location=${encodeURIComponent(where)}`;
    link.target = '_blank';
    link.rel = 'noopener';
  });
  const tick = () => {
    const remaining = valid ? start - Date.now() : 0;
    $$('[data-count-wrap]').forEach(el => { el.hidden = remaining <= 0; });
    $$('[data-count="days"]').forEach(el => { el.textContent = Math.max(0, Math.ceil(remaining / 86400000)); });
  };
  tick();
  setInterval(tick, 15000);

  $$('[data-credit]').forEach(link => {
    link.href = W.credit.url;
    link.textContent = `${W.credit.text} ${W.credit.name}`;
    link.target = '_blank';
    link.rel = 'noopener';
  });

  const opening = document.querySelector('[data-opening]');
  const replay = document.querySelector('[data-replay]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let openingTimers = [];
  let fromReplay = false;
  let tearing = false;
  let tornAt = 0;
  const hasOpened = () => {
    try { return sessionStorage.getItem('talkies-opening-seen') === '1'; }
    catch { return false; }
  };
  const rememberOpening = () => {
    try { sessionStorage.setItem('talkies-opening-seen', '1'); }
    catch { /* The invitation still works without session storage. */ }
  };
  const clearOpeningTimers = () => {
    openingTimers.forEach(clearTimeout);
    openingTimers = [];
  };
  const confetti = opening?.querySelector('.paper-confetti');
  let confettiFrame = 0;
  const stopConfetti = () => {
    cancelAnimationFrame(confettiFrame);
    confettiFrame = 0;
    const context = confetti?.getContext('2d');
    if (context) context.clearRect(0, 0, confetti.width, confetti.height);
  };
  const throwPaper = () => {
    if (!confetti || reducedMotion.matches) return;
    stopConfetti();
    const context = confetti.getContext('2d');
    if (!context) return;
    const width = opening.clientWidth;
    const height = opening.clientHeight;
    const density = Math.min(devicePixelRatio || 1, 2);
    confetti.width = width * density;
    confetti.height = height * density;
    context.scale(density, density);
    const colors = ['#efb934', '#f0dfb9', '#b73526', '#e76a40', '#90b89a'];
    const particles = Array.from({ length: 110 }, (_, index) => {
      const left = index % 2 === 0;
      const scale = Math.min(height / 800, 1.35);
      return {
        x: width * (left ? .08 : .92) + (Math.random() - .5) * 30,
        y: height * (.88 + Math.random() * .08),
        vx: (left ? 1 : -1) * (70 + Math.random() * 270) * scale,
        vy: -(490 + Math.random() * 560) * scale,
        gravity: (680 + Math.random() * 250) * scale,
        delay: Math.random() * .5,
        angle: Math.random() * Math.PI,
        spin: (Math.random() - .5) * 16,
        size: 5 + Math.random() * 7,
        color: colors[index % colors.length]
      };
    });
    let start;
    const draw = now => {
      if (start == null) start = now;
      const elapsed = (now - start) / 1000;
      context.clearRect(0, 0, width, height);
      let active = false;
      particles.forEach(particle => {
        const t = elapsed - particle.delay;
        if (t < 0) { active = true; return; }
        const x = particle.x + particle.vx * t + Math.sin(t * 5 + particle.angle) * 12;
        const y = particle.y + particle.vy * t + .5 * particle.gravity * t * t;
        if (y > height + 20 && t > .8) return;
        active = true;
        context.save();
        context.translate(x, y);
        context.rotate(particle.angle + particle.spin * t);
        context.scale(1, .25 + .75 * Math.abs(Math.cos(t * 8 + particle.angle)));
        context.globalAlpha = Math.min(1, Math.max(0, (2.3 - elapsed) * 2));
        context.fillStyle = particle.color;
        const size = particle.size;
        context.beginPath();
        context.moveTo(-size / 2, -size / 3);
        context.quadraticCurveTo(0, -size / 2, size / 2, -size / 3);
        context.lineTo(size / 2, size / 3);
        context.quadraticCurveTo(0, size / 2, -size / 2, size / 3);
        context.closePath();
        context.fill();
        context.restore();
      });
      if (active && elapsed < 2.4) confettiFrame = requestAnimationFrame(draw);
      else stopConfetti();
    };
    confettiFrame = requestAnimationFrame(draw);
  };
  const stage = window.TalkiesLanding?.(opening);
  const root = document.documentElement;
  const finishOpening = () => {
    clearOpeningTimers();
    stopConfetti();
    root.classList.remove('film-rolling');
    root.classList.add('hero-enter');
    opening.classList.remove('is-tearing', 'is-lit');
    stage?.stop();
    root.classList.remove('intro-open');
    if (opening.open) opening.close();
    tearing = false;
    rememberOpening();
    const focusTarget = fromReplay ? replay : document.querySelector('#couple');
    focusTarget.focus({ preventScroll: true });
  };
  const showOpening = (isReplay = false) => {
    if (!opening || typeof opening.showModal !== 'function' || opening.open) return;
    clearOpeningTimers();
    fromReplay = isReplay;
    tearing = false;
    opening.classList.remove('is-tearing');
    root.classList.remove('hero-enter', 'film-rolling');
    scrollTo({ top: 0, behavior: 'instant' });
    root.classList.add('intro-open');
    opening.showModal();
    stage?.start();
  };
  const tearTicket = () => {
    if (tearing) return;
    tearing = true;
    tornAt = performance.now();
    if (reducedMotion.matches) {
      finishOpening();
      return;
    }
    opening.classList.add('is-tearing');
    stage?.tear();
    root.classList.add('film-rolling');
    openingTimers.push(setTimeout(throwPaper, 250));
    openingTimers.push(setTimeout(() => root.classList.add('hero-enter'), 2450));
    openingTimers.push(setTimeout(finishOpening, 3420));
  };
  if (opening && typeof opening.showModal === 'function') {
    $$('[data-tear]', opening).forEach(button => button.addEventListener('click', tearTicket));
    opening.querySelector('[data-skip]').addEventListener('click', finishOpening);
    // A second tap during the show goes straight to the invitation.
    opening.addEventListener('click', () => {
      if (tearing && performance.now() - tornAt > 700) finishOpening();
    });
    opening.addEventListener('cancel', event => {
      event.preventDefault();
      finishOpening();
    });
    replay.addEventListener('click', () => showOpening(true));
    if (!hasOpened()) showOpening();
  } else if (replay) {
    replay.hidden = true;
  }

  const ticket = document.querySelector('.ticket');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        ticket.classList.add('ticket-open');
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    observer.observe(ticket);
  }

  const audio = W.music ? new Audio(W.music) : null;
  const music = document.querySelector('[data-music]');
  music.hidden = !audio;
  if (audio) {
    audio.loop = true;
    music.addEventListener('click', () => {
      if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
    });
    const sync = () => music.setAttribute('aria-pressed', String(!audio.paused));
    audio.addEventListener('play', sync);
    audio.addEventListener('pause', sync);
    document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); });
  }
})();


