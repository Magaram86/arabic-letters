'use strict';

(() => {
  const root = document.documentElement;
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'arabic-appearance';
  const defaults = { mode: 'system', palette: 'forest', letter: 'auto', color: '#ca7519' };
  const options = {
    mode: ['system', 'light', 'dark'],
    palette: ['forest', 'cocoa', 'ocean', 'plum'],
    letter: ['auto', 'gold', 'mint', 'sky', 'rose', 'custom'],
  };
  const settings = { ...defaults };
  let transition;

  try {
    const legacy = localStorage.getItem('arabic-theme');
    if (legacy === 'dark' || legacy === 'light') settings.mode = legacy;
    const saved = JSON.parse(localStorage.getItem(key)) || {};
    for (const [field, values] of Object.entries(options)) {
      if (values.includes(saved[field])) settings[field] = saved[field];
    }
    if (/^#[0-9a-f]{6}$/i.test(saved.color)) settings.color = saved.color;
  } catch {
    // Appearance settings still work for the current visit.
  }

  function applyTheme() {
    root.dataset.theme = settings.mode === 'system' ? (systemTheme.matches ? 'dark' : 'light') : settings.mode;
    root.dataset.palette = settings.palette;
    root.dataset.letter = settings.letter;
    root.style.setProperty('--custom-letter', settings.color);

    const canvas = getComputedStyle(root).getPropertyValue('--canvas').trim();
    if (canvas) document.querySelector('meta[name="theme-color"]').content = canvas;
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(settings));
    } catch {
      // Keep new choices until the current visit ends.
    }
  }

  applyTheme();
  systemTheme.addEventListener('change', () => {
    if (settings.mode === 'system') applyTheme();
  });

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    const dialog = document.querySelector('#appearance-dialog');
    if (!dialog) return;
    const customOption = document.querySelector('#custom-letter-option');
    const customColor = document.querySelector('#custom-letter-color');

    for (const input of dialog.querySelectorAll('input[type="radio"]')) {
      input.checked = settings[input.name] === input.value;
    }
    customColor.value = settings.color;
    customOption.hidden = settings.letter !== 'custom';

    document.querySelector('#open-appearance').addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('change', ({ target }) => {
      if (target.type !== 'radio') return;
      settings[target.name] = target.value;
      customOption.hidden = settings.letter !== 'custom';
      save();

      if (document.startViewTransition && !motion.matches) {
        transition?.skipTransition();
        transition = document.startViewTransition(applyTheme);
      } else {
        applyTheme();
      }
    });
    customColor.addEventListener('input', () => {
      settings.color = customColor.value;
      applyTheme();
    });
    customColor.addEventListener('change', save);
  });
})();
