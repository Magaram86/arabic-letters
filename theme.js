'use strict';

(() => {
  const root = document.documentElement;
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'arabic-theme';
  let preference = null;
  let transition = null;
  let button;

  try {
    const saved = localStorage.getItem(key);
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch {
    // The theme still works during the current visit.
  }

  function applyTheme() {
    const theme = preference ?? (systemTheme.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#111d1a' : '#f7f5ee';
    button?.setAttribute('aria-pressed', String(theme === 'dark'));
  }

  applyTheme();
  systemTheme.addEventListener('change', () => {
    if (!preference) applyTheme();
  });

  document.addEventListener('DOMContentLoaded', () => {
    button = document.querySelector('#theme-switch');
    if (!button) return;
    applyTheme();
    button.addEventListener('click', () => {
      if (transition) return;
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(key, preference);
      } catch {
        // Keep the new setting until the page closes.
      }

      if (document.startViewTransition && !motion.matches) {
        transition = document.startViewTransition(() => applyTheme());
        transition.finished.catch(() => applyTheme()).finally(() => { transition = null; });
      } else {
        applyTheme();
      }
    });
  });
})();
