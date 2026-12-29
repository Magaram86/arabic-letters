'use strict';

const card = document.querySelector('#letter-card');
const details = document.querySelector('#letter-details');
const cardAction = document.querySelector('#card-action');
const mainLetter = document.querySelector('#main-letter');
const letterName = document.querySelector('#letter-name');
const letterForms = document.querySelector('#letter-forms');
const joiningNote = document.querySelector('#joining-note');
const positionLabel = document.querySelector('#position-label');
const positionBar = document.querySelector('#position-bar');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const announcement = document.querySelector('#announcement');
const alphabetGrid = document.querySelector('#alphabet-grid');

let activeIndex = 0;
let currentCardIds = allLetterIds;
const cardMotion = matchMedia('(prefers-reduced-motion: reduce)');
let letterAnimation;

const alphabetButtons = letters.map(({ symbol }, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'arabic';
  button.lang = 'ar';
  button.dir = 'rtl';
  button.textContent = symbol;
  button.addEventListener('click', () => {
    openCards(allLetterIds, index);
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'center' });
  });
  return button;
});
alphabetGrid.append(...alphabetButtons);

function setCardExpanded(expanded) {
  details.hidden = !expanded;
  card.setAttribute('aria-expanded', String(expanded));
  cardAction.textContent = expanded ? 'Скрыть название и формы' : 'Показать название и формы';
}

function setCardRange(ids, index) {
  currentCardIds = ids;
  showLetter(index, false);
}

function showLetter(index, announce = true) {
  const oldButton = alphabetButtons[activeIndex];
  activeIndex = index;
  const { symbol, name, joinsNext } = letters[index];

  if (announce && !cardMotion.matches) {
    letterAnimation?.cancel();
    letterAnimation = mainLetter.animate(
      [{ opacity: 0.25, transform: 'translateY(12px) scale(.93)' }, { opacity: 1, transform: 'none' }],
      { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
  }
  oldButton.removeAttribute('aria-current');
  alphabetButtons[index].setAttribute('aria-current', 'true');
  mainLetter.textContent = symbol;
  letterName.textContent = name;
  joiningNote.hidden = joinsNext;

  const tatweel = 'ـ';
  const forms = joinsNext
    ? [['В начале', symbol + tatweel], ['В середине', tatweel + symbol + tatweel], ['В конце', tatweel + symbol]]
    : [['Отдельно', symbol], ['В середине и конце', tatweel + symbol]];

  letterForms.replaceChildren(...forms.map(([label, sample]) => {
    const form = document.createElement('div');
    const caption = document.createElement('dt');
    const arabic = document.createElement('dd');
    caption.textContent = label;
    arabic.className = 'arabic';
    arabic.lang = 'ar';
    arabic.dir = 'rtl';
    arabic.textContent = sample;
    form.append(caption, arabic);
    return form;
  }));

  const offset = currentCardIds.indexOf(index);
  const position = `Буква ${offset + 1} из ${currentCardIds.length}`;
  positionLabel.textContent = position;
  positionBar.max = currentCardIds.length;
  positionBar.value = offset + 1;
  previous.disabled = offset === 0;
  next.disabled = offset === currentCardIds.length - 1;
  setCardExpanded(false);
  playLetterButton.setAttribute('aria-label', `Произношение буквы ${name}`);
  if (announce) {
    announcement.textContent = position;
    pronounceLetter(index, true);
  }
}

card.addEventListener('click', () => setCardExpanded(details.hidden));

previous.addEventListener('click', () => {
  showLetter(currentCardIds[currentCardIds.indexOf(activeIndex) - 1]);
  if (previous.disabled) next.focus({ preventScroll: true });
});

next.addEventListener('click', () => {
  showLetter(currentCardIds[currentCardIds.indexOf(activeIndex) + 1]);
  if (next.disabled) previous.focus({ preventScroll: true });
});

showLetter(0, false);
