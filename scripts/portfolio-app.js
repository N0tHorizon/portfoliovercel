(() => {
  const main = document.getElementById('view');
  const topbar = document.getElementById('topbar');
  if (!main || !topbar) return;

  const viewCache = new Map();
  const scrollPositions = new Map();
  const initializedGrids = new WeakSet();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeView = window.location.pathname.endsWith('/resume.html') ? 'resume' : 'portfolio';
  let revealObserver = null;
  scrollPositions.set(activeView, window.scrollY);

  function templateFor(view) {
    const id = view === 'resume' ? 'resumeViewTemplate' : 'portfolioViewTemplate';
    return document.getElementById(id);
  }

  function updateActiveTab(view) {
    topbar.querySelectorAll('.topbar-link[data-view]').forEach((link) => {
      const active = link.dataset.view === view;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function animateActiveTab(previousRect, nextIndicator) {
    if (!previousRect || !nextIndicator || reducedMotion.matches) return;

    const nextRect = nextIndicator.getBoundingClientRect();
    if (!nextRect.width) return;

    const previousCenter = previousRect.left + previousRect.width / 2;
    const nextCenter = nextRect.left + nextRect.width / 2;
    nextIndicator.animate(
      [
        {
          transform: `translateX(${previousCenter - nextCenter}px) scaleX(${previousRect.width / nextRect.width})`
        },
        { transform: 'translateX(0) scaleX(1)' }
      ],
      { duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' }
    );
  }

  function refreshViewInteractions(showImmediately) {
    if (revealObserver) revealObserver.disconnect();

    const targets = main.querySelectorAll('.reveal');
    if (showImmediately || !('IntersectionObserver' in window)) {
      targets.forEach((element) => element.classList.add('visible'));
    } else {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });
      targets.forEach((element) => revealObserver.observe(element));
    }

    const grid = main.querySelector('#bentoGrid');
    const spotlight = main.querySelector('#bentoSpotlight');
    if (!grid || !spotlight || initializedGrids.has(grid) || reducedMotion.matches) return;

    grid.addEventListener('mousemove', (event) => {
      const rect = grid.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      grid.style.setProperty('--sx', `${x}%`);
      grid.style.setProperty('--sy', `${y}%`);
    });
    initializedGrids.add(grid);
  }

  function switchView(view, url, pushHistory) {
    if (view === activeView) return;

    const cachedView = viewCache.get(view);
    const template = cachedView ? null : templateFor(view);
    if (!cachedView && !template) return;

    const activeIndicator = topbar.querySelector('.topbar-link.active .topbar-indicator');
    const previousRect = activeIndicator?.getBoundingClientRect();
    scrollPositions.set(activeView, window.scrollY);

    const outgoingView = document.createDocumentFragment();
    while (main.firstChild) outgoingView.appendChild(main.firstChild);
    viewCache.set(activeView, outgoingView);

    const incomingView = cachedView || template.content.cloneNode(true);
    viewCache.delete(view);
    main.appendChild(incomingView);

    activeView = view;
    updateActiveTab(view);
    animateActiveTab(previousRect, topbar.querySelector('.topbar-link.active .topbar-indicator'));
    refreshViewInteractions(true);

    if (pushHistory) history.pushState({ view }, '', url);
    window.scrollTo(0, scrollPositions.get(view) || 0);
  }

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('a[data-view]');
    if (
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) return;

    event.preventDefault();
    switchView(link.dataset.view, link.href, true);
  });

  window.addEventListener('popstate', () => {
    const view = window.location.pathname.endsWith('/resume.html') ? 'resume' : 'portfolio';
    switchView(view, window.location.pathname, false);
  });

  updateActiveTab(activeView);
  refreshViewInteractions(false);
})();
