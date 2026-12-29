(() => {
  const $ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const header = document.querySelector('header');
  const links = $('nav a');
  let last = scrollY;

  // Header: works without any library
  const onScroll = () => {
    const y = scrollY;
    if (!reduce && Math.abs(y - last) > 6) header.classList.toggle('away', y > last && y > 120);
    if (Math.abs(y - last) > 6) last = y;
    let current;
    links.forEach(a => { if (document.querySelector(a.hash).getBoundingClientRect().top < innerHeight * .45) current = a; });
    if (innerHeight + y >= root.scrollHeight - 4) current = links[links.length - 1];
    links.forEach(a => a.classList.toggle('on', a === current));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const loader = document.querySelector('.loader');
  const done = () => root.classList.remove('loading');
  if (reduce || !window.gsap || !window.ScrollTrigger) return done();
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('motion');

  if (window.Lenis) {
    const lenis = new Lenis();
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $('a[href^="#"]').forEach(link => link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      const target = document.querySelector(link.hash);
      e.preventDefault();
      history.pushState(null, '', link.hash);
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      lenis.scrollTo(target);
    }));
  }

  const split = el => {
    el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i).map(line => line.trim().split(/\s+/).filter(Boolean).map(w => `<span class="w">${w}</span>`).join(' ')).join('<br>');
    return $('.w', el);
  };
  const when = (el, start = 'top 85%') => ({ trigger: el, start, once: true });

  // Hero
  const hero = gsap.timeline({ paused: true });
  hero.from('.hero>.fl', { scale: 0, rotation: -100, opacity: 0, transformOrigin: '50% 50%', duration: 1, stagger: .12, ease: 'back.out(1.4)' })
    .from('.photo', { y: -140, rotation: 9, opacity: 0, duration: .9, ease: 'back.out(1.6)' }, .15)
    .from(split(document.querySelector('h1')), { y: 24, opacity: 0, stagger: .08, duration: .5 }, .45);
  $('.hero>.fl').forEach((f, i) => gsap.to(f, {
    y: (i % 2 ? -1 : 1) * (touch ? 30 : 90), ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  }));

  // Loader, first visit only
  if (loader && root.classList.contains('loading') && performance.now() < 2800) {
    loader.style.animation = 'none';
    try { localStorage.setItem('bloomed', '1'); } catch (e) {}
    gsap.timeline({ onComplete: () => { done(); hero.play(); } })
      .from('.loader ellipse', { scale: 0, svgOrigin: '0 0', stagger: .05, duration: .4, ease: 'back.out(2)' })
      .from('.loader circle', { scale: 0, svgOrigin: '0 0', duration: .3 }, .5)
      .to(loader, { opacity: 0, duration: .35 }, '+=.15');
  } else { done(); hero.play(); }

  // About: words grouped by the line they sit on
  const words = split(document.querySelector('#about .list>p'));
  const tops = [...new Set(words.map(w => w.offsetTop))];
  gsap.from(words, { y: 16, opacity: 0, duration: .5, delay: i => tops.indexOf(words[i].offsetTop) * .12, scrollTrigger: when('#about .list') });
  $('#about .list div').forEach(row => gsap.from(row, { x: -40, opacity: 0, duration: .7, scrollTrigger: when(row, 'top 90%') }));

  // Skills
  gsap.timeline({ scrollTrigger: when('.boxes') })
    .from('.box', { y: 50, opacity: 0, stagger: .12, duration: .6 })
    .from('.box', { borderColor: 'transparent', stagger: .12, duration: .6 }, .35);

  // Education vine
  $('.vine>div').forEach(item => ScrollTrigger.create({
    trigger: item, start: 'top 72%', end: 'bottom 72%',
    onUpdate: s => item.style.setProperty('--g', s.progress),
    onToggle: s => { if (s.isActive) item.classList.add('on'); },
    onLeave: () => { item.classList.add('on'); item.style.setProperty('--g', 1); },
    onLeaveBack: () => item.classList.remove('on')
  }));

  // Work: deal the cards
  $('figure').forEach((card, i) => {
    gsap.from(card, {
      x: touch ? 0 : 160 - i * 120, y: 120, rotation: i % 2 ? -14 : 14, opacity: 0, duration: .8, ease: 'power3.out',
      scrollTrigger: when(card, 'top 90%'),
      onComplete: () => { gsap.set(card, { clearProps: 'transform,translate,rotate,scale,opacity' }); card.classList.add('dealt'); }
    });
    if (touch) ScrollTrigger.create({ trigger: card, start: 'top 55%', end: 'bottom 45%', toggleClass: { targets: card, className: 'active' } });
  });

  // Services
  ScrollTrigger.create({ ...when('.petals', 'top 75%'), onEnter: () => document.querySelector('.petals').classList.add('open') });

  // Contact chat
  const chat = document.querySelector('.chat');
  const bubbles = $(':scope>p', chat);
  const buttons = $('.reply a', chat);
  const typing = document.createElement('div');
  typing.className = 'typing';
  typing.setAttribute('aria-hidden', 'true');
  typing.innerHTML = '<i></i><i></i><i></i>';
  chat.append(typing);
  gsap.set(bubbles, { opacity: 0 });
  gsap.set(buttons, { opacity: 0, scale: .6 });
  const talk = gsap.timeline({ scrollTrigger: when(chat, 'top 75%') });
  bubbles.slice(0, 2).forEach(b => talk
    .set(typing, { top: () => b.offsetTop, opacity: 1 })
    .to(typing, { opacity: 0, duration: .1 }, '+=.6')
    .fromTo(b, { y: 12 }, { y: 0, opacity: 1, duration: .3 }));
  talk.to(buttons, { opacity: 1, scale: 1, stagger: .12, duration: .4, ease: 'back.out(2)', clearProps: 'all' })
    .to(bubbles[2], { opacity: 1, duration: .3 });
  chat.addEventListener('focusin', () => talk.progress(1));

  addEventListener('load', () => ScrollTrigger.refresh());
})();
