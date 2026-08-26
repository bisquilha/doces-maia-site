(function () {
  'use strict';

  /* ============================================================
     Scroll-cinema: uma única variável `progress` (0 a 1) comanda
     o vídeo (e, quando existir, a barra/coração da cena). Ver
     .agents/skills/scroll-cinema/SKILL.md na raiz do projeto Lab
     para o porquê de cada detalhe abaixo — todos vieram de
     armadilhas reais. Generalizado pra rodar em mais de uma cena
     na mesma página (hero + cenas contidas).
     ============================================================ */

  function initScrollScene(opts) {
    var wrapper = document.getElementById(opts.wrapperId);
    var video = document.getElementById(opts.videoId);
    var loader = opts.loaderId ? document.getElementById(opts.loaderId) : null;
    var footerbar = opts.footerbarId ? document.getElementById(opts.footerbarId) : null;
    var progressFill = opts.progressFillId ? document.getElementById(opts.progressFillId) : null;
    var heartClipRect = opts.heartClipRectId ? document.getElementById(opts.heartClipRectId) : null;
    if (!wrapper || !video) return;

    var duration = 0;
    var ready = false;
    var target = 0;
    var ticking = false;

    // Lê o estado atual E escuta o evento. Em servidor local o
    // loadedmetadata pode disparar antes do listener existir — a
    // duração fica 0 pra sempre nos vídeos que carregam rápido.
    if (video.readyState >= 1 && video.duration) duration = video.duration;

    // Safari/iOS: setar currentTime sozinho não redesenha o frame se o
    // vídeo nunca tiver sido "aceso" com play() — fica congelado (ou nem
    // aparece). Chamar play()+pause() imediatamente resolve os dois
    // problemas de uma vez: força o iOS a começar a carregar os dados
    // (preload="auto" sozinho é ignorado no iOS) e habilita o currentTime
    // a redesenhar depois. É seguro porque o vídeo já está muted.
    function primeVideo() {
      video.muted = true; // reforça via JS — alguns iOS só respeitam o play() programático assim
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      video.pause();
    }
    primeVideo();

    function markReady() {
      if (ready) return;
      ready = true;
      duration = video.duration || 0;
      primeVideo(); // repete: no primeiro disparo o vídeo pode não ter tido dados suficientes ainda
      video.classList.add('is-ready');
      if (loader) loader.classList.add('is-gone');
      if (footerbar) footerbar.classList.add('is-visible');
      applyProgress();
    }
    video.addEventListener('loadedmetadata', function () { duration = video.duration; });
    video.addEventListener('canplaythrough', markReady);
    setTimeout(markReady, 6000); // rede lenta: mostra assim mesmo

    function computeProgress() {
      var rect = wrapper.getBoundingClientRect();
      var scrollable = wrapper.offsetHeight - window.innerHeight;
      var p = scrollable > 0 ? -rect.top / scrollable : 0;
      target = Math.min(1, Math.max(0, p));
    }

    function applyProgress() {
      ticking = false;
      if (duration) video.currentTime = target * duration;

      if (progressFill) progressFill.style.width = (target * 100) + '%';
      if (heartClipRect) {
        var filled = target * 24;
        heartClipRect.setAttribute('y', 24 - filled);
        heartClipRect.setAttribute('height', filled);
      }
    }

    function onScroll() {
      computeProgress();
      // Painéis de preview embutidos (iframe oculto) não entregam
      // requestAnimationFrame — aplica direto nesse caso.
      if (document.hidden) { applyProgress(); }
      else if (!ticking) { ticking = true; requestAnimationFrame(applyProgress); }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  initScrollScene({
    wrapperId: 'top',
    videoId: 'sc-video',
    loaderId: 'sc-loader',
    footerbarId: 'sc-footerbar',
    progressFillId: 'sc-progress-fill',
    heartClipRectId: 'heart-clip-rect'
  });

  initScrollScene({
    wrapperId: 'cup-scene',
    videoId: 'cup-video',
    loaderId: 'cup-loader'
  });

  /* ============================================================
     Nav — muda de transparente pra sólida depois do hero
     ============================================================ */
  var nav = document.getElementById('nav');
  function onNavScroll() {
    if (window.scrollY > window.innerHeight * 0.6) nav.classList.add('is-scrolled');
    else nav.classList.remove('is-scrolled');
  }
  window.addEventListener('scroll', onNavScroll, { passive: true });
  onNavScroll();

  /* ============================================================
     Reveal-on-scroll — decorativo, desligado por completo se
     prefers-reduced-motion (a skill proíbe colapsar o hero, mas
     reveals de seção são o "só o que se move sozinho" que pode
     cortar).
     ============================================================ */
  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealEls = document.querySelectorAll('.reveal');

  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (entry.isIntersecting) {
          var el = entry.target;
          setTimeout(function () { el.classList.add('is-visible'); }, (i % 3) * 90);
          io.unobserve(el);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }
})();
