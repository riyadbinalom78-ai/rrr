(() => {
  const root = document.documentElement;
  const system = window.matchMedia?.('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem('rba-theme'); } catch (_) { return null; } };
  const store = value => { try { localStorage.setItem('rba-theme', value); } catch (_) {} };
  const meta = document.querySelector('meta[name="theme-color"]');

  const syncControl = theme => {
    document.querySelectorAll('.theme-toggle').forEach(button => {
      const next = theme === 'dark' ? 'light' : 'dark';
      button.dataset.theme = theme;
      button.setAttribute('aria-label', `Switch to ${next} theme`);
      button.setAttribute('title', `Switch to ${next} theme`);
      button.setAttribute('aria-pressed', String(theme === 'dark'));
    });
  };

  const apply = (theme, persist = false) => {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    if (meta) meta.content = theme === 'dark' ? '#18211d' : '#f4f1e8';
    if (persist) store(theme);
    syncControl(theme);
  };

  const createButton = () => {
    const button = document.createElement('button');
    button.className = 'theme-toggle';
    button.type = 'button';
    button.dataset.theme = root.dataset.theme || 'light';
    button.setAttribute('aria-label', 'Switch to dark theme');
    button.setAttribute('title', 'Switch to dark theme');
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = '<span class="theme-icon theme-sun" aria-hidden="true">☼</span><span class="theme-knob" aria-hidden="true"></span><span class="theme-icon theme-moon" aria-hidden="true">☾</span>';
    button.addEventListener('click', () => apply(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
    return button;
  };

  const insertButton = host => {
    if (!host || host.querySelector('.theme-toggle')) return;
    const button = createButton();
    const menuButton = host.querySelector(':scope > .nav-ham, :scope > .ham-btn');
    if (menuButton) host.insertBefore(button, menuButton);
    else host.append(button);
  };

  const mount = () => {
    const nav = document.querySelector('.nav-inner');
    const adminMeta = document.querySelector('.topbar-meta');
    const gate = document.getElementById('gate');
    if (nav) insertButton(nav);
    else {
      if (gate) insertButton(gate);
      if (adminMeta) insertButton(adminMeta);
    }
    apply(root.dataset.theme || 'light');
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();

  system?.addEventListener?.('change', event => {
    if (!saved()) apply(event.matches ? 'dark' : 'light');
  });
})();
