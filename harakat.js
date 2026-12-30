'use strict';

const harakatShort = {
  fatha: { sign: 'َ', label: 'Фатха', sound: 'Короткое «а»', note: 'Фатха ставится над буквой. Произнесите согласный и короткий «а» слитно.' },
  kasra: { sign: 'ِ', label: 'Касра', sound: 'Короткое «и»', note: 'Касра ставится под буквой. Произнесите согласный и короткий «и» слитно.' },
  damma: { sign: 'ُ', label: 'Дамма', sound: 'Короткое «у»', note: 'Дамма ставится над буквой. Произнесите согласный и короткий «у» слитно.' },
};

const harakatMarks = {
  ...harakatShort,
  sukun: { sign: 'ْ', label: 'Сукун', sound: 'Согласный без гласного', note: 'Сукун показывает, что после согласного нет гласного. Слушайте весь слог и обратите внимание на последний звук.' },
  shadda: { sign: 'ّ', label: 'Шадда', sound: 'Удвоенный согласный', note: 'Шадда, или ташдид, удваивает согласный. Произнесите его без гласного между двумя частями. Выбранная огласовка звучит после удвоения.' },
  'tan-fatha': { sign: 'ً', label: 'Танвин «ан»', sound: 'Окончание «ан»', note: 'При связном чтении к короткому «а» добавляется звук «н». В письме часто нужен дополнительный алиф, как в примере с Ба.' },
  'tan-kasra': { sign: 'ٍ', label: 'Танвин «ин»', sound: 'Окончание «ин»', note: 'При связном чтении к короткому «и» добавляется звук «н». Знак пишется под буквой.' },
  'tan-damma': { sign: 'ٌ', label: 'Танвин «ун»', sound: 'Окончание «ун»', note: 'При связном чтении к короткому «у» добавляется звук «н». Знак пишется над буквой.' },
};

const harakatPicker = document.querySelector('#harakat-letter');
const harakatPlay = document.querySelector('#harakat-play');
const harakatPlayLabel = document.querySelector('#harakat-play-label');
const harakatMessage = document.querySelector('#harakat-message');
let harakatChoice = 'fatha';
let shaddaVowel = 'fatha';
let harakatPlayer = null;
let harakatStopTimer;
let harakatGlyphAnimation;

function harakatOptions(container, options, name, selected) {
  for (const [value, { label, sign }] of Object.entries(options)) {
    const option = document.createElement('label');
    const radio = document.createElement('input');
    const control = document.createElement('span');
    const sample = document.createElement('b');

    radio.type = 'radio';
    radio.name = name;
    radio.value = value;
    radio.checked = value === selected;
    sample.className = 'arabic';
    sample.lang = 'ar';
    sample.dir = 'rtl';
    sample.textContent = '◌' + sign;
    sample.setAttribute('aria-hidden', 'true');
    control.append(sample, label);
    option.append(radio, control);
    container.append(option);
  }
}

harakatPicker.append(...letters.map(({ symbol, name }, index) => {
  const option = new Option(`${name}  ·  ${symbol}`, index);
  return option;
}));
harakatOptions(document.querySelector('#harakat-mark-options'), harakatMarks, 'harakat-mark', harakatChoice);
harakatOptions(document.querySelector('#shadda-vowel-options'), harakatShort, 'shadda-vowel', shaddaVowel);

function harakatSelection() {
  const index = Number(harakatPicker.value);
  const mark = harakatChoice;
  const { symbol, name } = letters[index];
  const key = mark === 'shadda' ? `shadda-${shaddaVowel}` : mark;
  const clip = harakatClips[key][index];
  return { index, mark, symbol, name, key, clip };
}

function harakatGlyph(symbol, mark, clip) {
  const consonant = symbol === 'ا' ? (mark === 'kasra' ? 'إ' : 'أ') : symbol;
  if (clip?.[2]) return clip[2];
  if (mark === 'sukun') return symbol === 'ا' ? 'يَأْكُلُ' : 'أَ' + consonant + 'ْ';
  if (mark === 'shadda') {
    const ending = 'ّ' + harakatShort[shaddaVowel].sign;
    return symbol === 'ا' ? 'ء' + ending : 'أَ' + consonant + ending;
  }
  if (mark.startsWith('tan-') && symbol === 'ا') return 'ء' + harakatMarks[mark].sign;
  return consonant + harakatMarks[mark].sign + (mark === 'tan-fatha' ? 'ا' : '');
}

function stopHarakatAudio() {
  clearTimeout(harakatStopTimer);
  if (harakatPlayer) harakatPlayer.pause();
  harakatPlayer = null;
  harakatPlay.classList.remove('is-playing');
  harakatPlayLabel.textContent = 'Послушать';
  harakatMessage.hidden = true;
}

function pronounceHarakat() {
  stopHarakatAudio();
  const { key, clip } = harakatSelection();
  if (!clip) return;
  const [start, end] = clip;
  const player = new Audio(`audio/harakat/${key}.mp3?v=5#t=${start},${end}`);
  harakatPlayer = player;

  player.addEventListener('loadedmetadata', () => {
    if (harakatPlayer === player && player.currentTime < start - .04) player.currentTime = start;
  });
  player.addEventListener('playing', () => {
    if (harakatPlayer !== player) return;
    harakatPlay.classList.add('is-playing');
    harakatPlayLabel.textContent = 'Остановить';
    clearTimeout(harakatStopTimer);
    const remaining = end - Math.max(start, player.currentTime);
    harakatStopTimer = setTimeout(() => {
      if (harakatPlayer === player) stopHarakatAudio();
    }, Math.max(0, remaining) * 1000);
  });
  player.addEventListener('timeupdate', () => {
    if (harakatPlayer === player && player.currentTime >= end) stopHarakatAudio();
  });
  player.addEventListener('waiting', () => {
    if (harakatPlayer === player) clearTimeout(harakatStopTimer);
  });
  player.addEventListener('pause', () => {
    if (harakatPlayer === player) stopHarakatAudio();
  });
  player.play().catch(error => {
    if (harakatPlayer !== player) return;
    stopHarakatAudio();
    if (error.name === 'NotAllowedError') return;
    harakatMessage.textContent = 'Не удалось воспроизвести запись. Попробуйте ещё раз.';
    harakatMessage.hidden = false;
  });
}

function renderHarakat() {
  stopHarakatAudio();
  const { mark, symbol, name, clip } = harakatSelection();
  const info = harakatMarks[mark];
  const note = [info.note];
  if (symbol === 'ا') note.push('Знак ставится на хамзу. В примерах с короткими гласными алиф служит ей опорой.');
  if (!clip) note.push('Для этого сочетания пока нет отдельной записи.');

  document.querySelector('#shadda-vowels').hidden = mark !== 'shadda';
  document.querySelector('#harakat-selected-label').textContent = `${name} · ${info.label}`;
  const glyph = document.querySelector('#harakat-glyph');
  const text = harakatGlyph(symbol, mark, clip);
  if (glyph.textContent !== text) {
    glyph.textContent = text;
    harakatGlyphAnimation?.cancel();
    if (!document.querySelector('#harakat-view').hidden && !reducedMotion.matches) {
      harakatGlyphAnimation = glyph.animate(
        [{ opacity: .35, scale: .9, translate: '0 5px' }, { opacity: 1, scale: 1, translate: '0 0' }],
        { duration: 310, easing: 'cubic-bezier(.22,.75,.25,1)' },
      );
    }
  }
  document.querySelector('#harakat-reading').textContent = info.sound;
  document.querySelector('#harakat-note').textContent = note.join(' ');
  document.querySelector('#harakat-example').hidden = Boolean(clip);
  harakatPlay.hidden = !clip;

}

function openHarakat(index) {
  if (index !== undefined) harakatPicker.value = index;
  renderHarakat();
  showView('harakat', 'harakat', 'harakat-title');
}

function changeHarakat() {
  renderHarakat();
  if (autoplayCheckbox.checked && harakatSelection().clip) pronounceHarakat();
}

harakatPicker.addEventListener('change', changeHarakat);
document.querySelector('#harakat-marks').addEventListener('change', ({ target }) => {
  harakatChoice = target.value;
  changeHarakat();
});
document.querySelector('#shadda-vowels').addEventListener('change', ({ target }) => {
  shaddaVowel = target.value;
  changeHarakat();
});
harakatPlay.addEventListener('click', () => {
  if (harakatPlayer) stopHarakatAudio();
  else pronounceHarakat();
});
document.querySelector('#harakat-example').addEventListener('click', () => {
  harakatPicker.value = '1';
  renderHarakat();
  harakatPlay.focus();
  pronounceHarakat();
});
