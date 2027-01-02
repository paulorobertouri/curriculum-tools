(() => {
  const style = document.createElement('style');
  style.textContent = `
    .cross-site-nav { position: fixed; z-index: 90; right: 1rem; bottom: 1rem; display: flex; align-items: center; gap: 0.35rem; max-width: calc(100vw - 2rem); padding: 0.35rem; border: 1px solid rgba(148,163,184,.28); border-radius: 999px; background: rgba(5,8,22,.92); box-shadow: 0 12px 40px rgba(0,0,0,.35); backdrop-filter: blur(16px); }
    .cross-site-nav a { display: inline-flex; min-height: 2.5rem; align-items: center; justify-content: center; padding: 0.55rem 0.75rem; border-radius: 999px; color: #dbeafe; text-decoration: none; font-size: 0.75rem; font-weight: 800; white-space: nowrap; }
    .cross-site-nav a:hover, .cross-site-nav a:focus-visible { background: rgba(96,165,250,.18); color: #fff; outline: 2px solid #93c5fd; outline-offset: 2px; }
    .cross-site-nav .current { background: rgba(255,255,255,.09); color: #fff; }
    @media (max-width: 640px) { .cross-site-nav { left: 0.5rem; right: 0.5rem; bottom: 0.5rem; justify-content: space-between; border-radius: 12px; } .cross-site-nav a { flex: 1; min-height: 2.75rem; padding-inline: 0.35rem; } }
  `;
  document.head.appendChild(style);

  const nav = document.createElement('nav');
  nav.className = 'cross-site-nav';
  nav.setAttribute('aria-label', "Paulo's project network");
  const path = location.pathname;
  const links = [
    ['Profile', '/', 'profile'],
    ['CV Tools', '/curriculum-tools/', 'curriculum'],
    ['Image AI', '/ai-image-detector/', 'detector'],
    ['Blog', '/blog/en/', 'blog'],
  ];
  links.forEach(([label, href, key]) => {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    const active =
      key === 'profile'
        ? path === '/'
        : path.startsWith(key === 'blog' ? '/blog/' : href);
    if (active) {
      link.className = 'current';
      link.setAttribute('aria-current', 'page');
    }
    nav.appendChild(link);
  });
  document.body.appendChild(nav);
})();
