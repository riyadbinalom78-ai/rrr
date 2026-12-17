(() => {
  const button = document.getElementById('hamBtn');
  const menu = document.getElementById('mobileMenu');
  if (!button || !menu) return;
  button.setAttribute('aria-controls', 'mobileMenu');
  button.setAttribute('aria-expanded', String(menu.classList.contains('open')));
  menu.setAttribute('role', 'navigation');
  menu.setAttribute('aria-label', 'Mobile navigation');
  button.addEventListener('click', () => {
    requestAnimationFrame(() => button.setAttribute('aria-expanded', String(menu.classList.contains('open'))));
  });
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) button.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      menu.classList.remove('open');
      button.setAttribute('aria-expanded', 'false');
      button.focus();
      const icon = document.getElementById('hamIcon');
      if (icon) icon.className = 'fa-solid fa-bars';
    }
  });
})();
