/* BACKEER — Powers of Ten. No dependencies. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Header ---------- */
  const header = $('.header');
  const heroStage = $('.hero-stage');
  const onScrollHeader = () => {
    header.classList.toggle('is-scrolled', scrollY > 8);
    if (heroStage) header.classList.toggle('on-video', scrollY < heroStage.offsetHeight - header.offsetHeight);
  };
  addEventListener('scroll', onScrollHeader, { passive: true });
  addEventListener('resize', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- Hero video: respect reduced motion, pause off-screen ---------- */
  const heroVideo = $('.hero-video');
  if (heroVideo) {
    if (reduced) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
    else {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) heroVideo.play().catch(() => {}); else heroVideo.pause();
      }).observe(heroVideo);
    }
  }

  const menuBtn = $('.menu-btn');
  menuBtn.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  $$('.nav a').forEach(a => a.addEventListener('click', () => {
    document.body.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
  }));

  /* ---------- Live scale bar ---------- */
  const scale = $('.scale');
  const sBar = $('.scale-bar'), sUnit = $('.scale-unit'), sSec = $('.scale-sec');
  let curKey = '';
  const setScale = (unit, sw, name) => {
    const key = unit + '|' + name;
    if (key === curKey) return;
    curKey = key;
    sBar.style.setProperty('--sw', unit ? sw : 0);
    scale.classList.add('is-swap');
    setTimeout(() => {
      sUnit.textContent = unit || '';
      sSec.textContent = name || '';
      scale.classList.remove('is-swap');
    }, reduced ? 0 : 180);
  };

  const navLinks = $$('.nav a');
  const scaled = $$('[data-name]');
  const scaleIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const sec = el.closest('section') || el;
      navLinks.forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + sec.id ? 'true' : 'false'));
      if (el.id === 'how') { setScale(hiwScales[hiwCur], hiwSw[hiwCur], el.dataset.name); return; }
      setScale(el.dataset.scale || '', +el.dataset.sw || 40, el.dataset.name);
    });
  }, { rootMargin: '-48% 0px -48% 0px' });
  scaled.forEach(el => scaleIO.observe(el));

  /* ---------- Publications: Learn more toggle ---------- */
  const pubsBtn = $('.pubs-toggle');
  if (pubsBtn) {
    const panel = $('#pub-panel'), sec = pubsBtn.closest('section'), lbl = $('.lbl', pubsBtn);
    const links = () => $$('a', panel);
    links().forEach(a => a.tabIndex = -1);
    pubsBtn.addEventListener('click', () => {
      const open = pubsBtn.getAttribute('aria-expanded') !== 'true';
      pubsBtn.setAttribute('aria-expanded', open);
      panel.classList.toggle('is-open', open);
      sec.classList.toggle('is-open', open);
      lbl.textContent = open ? 'Show less' : 'Learn more';
      links().forEach(a => a.tabIndex = open ? 0 : -1);
    });
  }

  /* ---------- Reveal ---------- */
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); } });
  }, { threshold: 0.2 });
  $$('.rv, .ranges, .converge').forEach(el => revealIO.observe(el));

  /* ---------- Fiber cursor: tip = hotspot, slight bend while moving ---------- */
  const fc = $('.fiber-cursor');
  if (fc && matchMedia('(pointer: fine)').matches && !reduced) {
    document.documentElement.classList.add('has-fiber');
    const fiber = $('.fc-fiber', fc);
    let lx = 0, ly = 0, bend = 0, target = 0, linkWas = false, raf = 0;
    const draw = () => {
      raf = 0;
      bend += (target - bend) * 0.25;           // ease the bend back to straight
      target *= 0.6;
      fiber.setAttribute("d", `M9 12 Q${(10.3 + bend).toFixed(2)} 17 12.9 21.7`);
      if (Math.abs(bend) > 0.02 || Math.abs(target) > 0.02) raf = requestAnimationFrame(draw);
    };
    addEventListener('pointermove', e => {
      const x = e.clientX, y = e.clientY;
      fc.style.setProperty('--x', x + 'px');
      fc.style.setProperty('--y', y + 'px');
      // very slight natural bend (max ~1.2px) from vertical movement
      target = Math.max(-1.4, Math.min(1.4, -(x - lx) * 0.08));
      lx = x; ly = y;
      if (!raf) raf = requestAnimationFrame(draw);
      fc.classList.remove('is-out');
      const t = e.target;
      const link = !!t.closest('a, button, [role="tab"], summary, label');
      fc.classList.toggle('is-link', link);
      if (link && !linkWas) { fc.classList.remove('ping'); void fc.getBoundingClientRect(); fc.classList.add('ping'); }
      linkWas = link;
      fc.classList.toggle('is-dark', !!t.closest('.hero-stage, .traction, figure.dark, .header.on-video'));
    }, { passive: true });
    document.addEventListener('pointerleave', () => fc.classList.add('is-out'));
    addEventListener('blur', () => fc.classList.add('is-out'));
  }

  /* ---------- How it works: six stages, chosen by click or arrow keys (no scroll hijack) ---------- */
  const hiwSteps = $$('.hiw-step');
  const hiwImgs = $$('.hiw-img');
  const hiwCapN = $('.hiw-cap-n'), hiwCapT = $('.hiw-cap-t'), hiwMedia = $('#hiw-media');
  const hiwScales = ['1 m', '1 cm', '100 µm', '10 nm', '10 nm', 'ΔI'];
  const hiwSw = [64, 40, 56, 44, 44, 30];
  const warm = i => { const im = hiwImgs[i]; if (im && im.loading === 'lazy') im.loading = 'eager'; };
  let hiwCur = 0;
  const hiwSelect = (i, focus) => {
    if (i === hiwCur || !hiwImgs[i]) return;
    const im = hiwImgs[i];
    // never fade to a blank frame: if the image is still loading, keep the current one until it is ready
    if (!im.complete || !im.naturalWidth) {
      warm(i);
      hiwSteps.forEach((b, k) => b.setAttribute('aria-busy', k === i));
      im.addEventListener('load', () => { hiwSteps[i].removeAttribute('aria-busy'); hiwSelect(i, focus); }, { once: true });
      return;
    }
    hiwCur = i;
    hiwSteps.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    hiwImgs.forEach((im, k) => { im.classList.toggle('is-on', k === i); im.setAttribute('aria-hidden', k !== i); });
    hiwCapN.textContent = hiwImgs[i].dataset.n;
    hiwCapT.textContent = hiwImgs[i].dataset.cap;
    hiwMedia.setAttribute('aria-labelledby', hiwSteps[i].id);
    setScale(hiwScales[i], hiwSw[i], 'How it works');
    warm(i + 1);
    if (focus) hiwSteps[i].focus({ preventScroll: true });
  };
  hiwSteps.forEach((b, i) => {
    b.addEventListener('click', () => hiwSelect(i));
    b.addEventListener('mouseenter', () => warm(i));
    b.addEventListener('keydown', e => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!k) return;
      e.preventDefault();
      hiwSelect((hiwCur + k + hiwSteps.length) % hiwSteps.length, true);
    });
  });
  // preload every stage once the section is near, so no stage ever flashes blank
  if (hiwImgs.length) new IntersectionObserver(([e], o) => {
    if (e.isIntersecting) { hiwImgs.forEach((_, k) => warm(k)); o.disconnect(); }
  }, { rootMargin: '400px 0px' }).observe($('#how'));

  /* ---------- Applications: one figure, switched per biomarker ---------- */
  const markers = $$('.marker');
  const card = $('.app-card');
  const fig = $('.app-fig'), figImg = $('.app-fig img'), figCap = $('.app-fig figcaption');
  const select = i => {
    const b = markers[i];
    markers.forEach((m, k) => { m.setAttribute('aria-selected', k === i); m.tabIndex = k === i ? 0 : -1; });
    // on phones the tabs scroll sideways: bring the chosen one into view
    const row = b.parentElement;
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - row.offsetLeft - 16, behavior: reduced ? 'auto' : 'smooth' });
    fig.classList.add('is-swapping'); card.classList.add('is-swapping');
    setTimeout(() => {
      figImg.src = b.dataset.img;
      figImg.alt = b.dataset.alt;
      figImg.classList.toggle('cover', b.dataset.fit === 'cover');
      figCap.textContent = b.dataset.cap;
      $$('.app-meta dd').forEach(dd => {
        const v = b.dataset[dd.dataset.k];
        if (dd.dataset.k === 'pub' && b.dataset.doi) {
          dd.innerHTML = '';
          const a = document.createElement('a');
          a.href = 'https://doi.org/' + b.dataset.doi; a.target = '_blank'; a.rel = 'noopener'; a.textContent = v;
          dd.appendChild(a);
        } else dd.textContent = v;
      });
      const done = () => { fig.classList.remove('is-swapping'); card.classList.remove('is-swapping'); };
      figImg.complete ? done() : figImg.addEventListener('load', done, { once: true });
    }, reduced ? 0 : 220);
  };
  markers.forEach((m, i) => {
    m.addEventListener('click', () => select(i));
    m.addEventListener('keydown', e => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!k) return;
      e.preventDefault();
      const n = (i + k + markers.length) % markers.length;
      select(n); markers[n].focus();
    });
  });
  // warm the cache so switching biomarkers is instant
  addEventListener('load', () => setTimeout(() => markers.forEach(m => { const i = new Image(); i.src = m.dataset.img; }), 600));
  $$('[data-select]').forEach(a => a.addEventListener('click', () => select(+a.dataset.select)));
})();
