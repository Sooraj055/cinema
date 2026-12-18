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
  const frame = document.querySelector('.poster-frame');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let openingTimers = [];
  let fromReplay = false;
  let tearing = false;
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
  const finishOpening = () => {
    clearOpeningTimers();
    opening.classList.remove('is-tearing');
    document.documentElement.classList.remove('intro-open');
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
    frame.classList.remove('is-revealing');
    document.documentElement.classList.add('intro-open');
    opening.showModal();
  };
  const tearTicket = () => {
    if (tearing) return;
    tearing = true;
    if (reducedMotion.matches) {
      finishOpening();
      return;
    }
    opening.classList.add('is-tearing');
    openingTimers.push(setTimeout(() => frame.classList.add('is-revealing'), 950));
    openingTimers.push(setTimeout(finishOpening, 1950));
    setTimeout(() => frame.classList.remove('is-revealing'), 2200);
  };
  if (opening && typeof opening.showModal === 'function') {
    $$('[data-tear]', opening).forEach(button => button.addEventListener('click', tearTicket));
    opening.querySelector('[data-skip]').addEventListener('click', finishOpening);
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


