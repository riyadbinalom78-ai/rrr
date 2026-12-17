(() => {
  const root = document.documentElement;
  const system = window.matchMedia?.('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem('rba-theme'); } catch (_) { return null; } };
  const store = value => { try { localStorage.setItem('rba-theme', value); } catch (_) {} };
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = (theme, persist = false) => {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    if (meta) meta.content = theme === 'dark' ? '#18211d' : '#f4f1e8';
    if (persist) store(theme);
    document.querySelectorAll('.theme-toggle').forEach(button => {
      const next = theme === 'dark' ? 'light' : 'dark';
      button.setAttribute('aria-label', `Switch to ${next} theme`);
      button.setAttribute('title', `Switch to ${next} theme`);
      button.setAttribute('aria-pressed', String(theme === 'dark'));
      button.querySelector('.theme-icon').textContent = theme === 'dark' ? '☼' : '☾';
      button.querySelector('.theme-label').textContent = theme === 'dark' ? 'Light' : 'Dark';
    });
  };
  const mount = () => {
    const nav = document.querySelector('.nav-inner');
    const adminMeta = document.querySelector('.topbar-meta');
    const gate = document.getElementById('gate');
    const host = nav || (gate ? document.body : adminMeta || document.body);
    if (!host || document.querySelector('.theme-toggle')) return;
    const button = document.createElement('button');
    button.className = `theme-toggle${nav ? '' : adminMeta ? ' admin-theme-toggle' : ' theme-fab'}`;
    button.type = 'button';
    button.innerHTML = '<span class="theme-icon" aria-hidden="true">☾</span><span class="theme-label">Dark</span>';
    button.addEventListener('click', () => apply(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
    host.append(button);
    apply(root.dataset.theme || 'light');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
  system?.addEventListener?.('change', event => {
    if (!saved()) apply(event.matches ? 'dark' : 'light');
  });
})();
