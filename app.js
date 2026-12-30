'use strict';

const byId = id => document.getElementById(id);
const viewNames = ['home', 'cards', 'quiz', 'result', 'harakat', 'words', 'practice'];
const navSections = ['home', 'alphabet', 'harakat', 'words'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sectionNav = document.querySelector('.site-nav');
const navIndicator = sectionNav.querySelector('.nav-indicator');
let viewAnimation;
let progress = loadProgress();
let currentView = 'home';
let practice = null;

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    byId('storage-warning').hidden = true;
  } catch {
    byId('storage-warning').hidden = false;
  }
}

function alignNavIndicator() {
  const selected = sectionNav.querySelector('[aria-current="page"]');
  if (!selected) return;
  navIndicator.style.setProperty('--indicator-left', `${selected.offsetLeft + 7}px`);
  navIndicator.style.setProperty('--indicator-width', `${selected.offsetWidth - 14}px`);
}

function showView(view, section, heading) {
  if (view !== 'cards') stopLetterAudio();
  if (view !== 'harakat') stopHarakatAudio();
  const previousSection = navSections.findIndex(name => byId('open-' + name).hasAttribute('aria-current'));
  const direction = navSections.indexOf(section) - previousSection;
  currentView = view;
  for (const name of viewNames) byId(name + '-view').hidden = name !== view;
  for (const name of navSections) {
    const button = byId('open-' + name);
    if (name === section) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  alignNavIndicator();
  if (heading) byId(heading).focus({ preventScroll: true });
  window.scrollTo(0, 0);
  viewAnimation?.cancel();
  if (heading && !reducedMotion.matches) {
    const from = direction ? `translateX(${Math.sign(direction) * 24}px)` : 'translateY(17px)';
    viewAnimation = byId(view + '-view').animate(
      [{ opacity: .25, transform: from }, { opacity: 1, transform: 'none' }],
      { duration: 360, easing: 'cubic-bezier(.18,.75,.22,1)' },
    );
  }
}

function arabicText(text, tag = 'span') {
  const element = document.createElement(tag);
  element.className = 'arabic';
  element.lang = 'ar';
  element.dir = 'rtl';
  element.textContent = text;
  return element;
}

function renderHome() {
  const hard = hardLetters(progress);
  const continueButton = byId('continue-learning');
  const continueLabel = progress.quiz ? 'Продолжить тест'
    : progress.passed === LESSON_COUNT ? 'Открыть первые слова' : `Начать урок ${progress.passed + 1}`;
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '→';
  continueButton.replaceChildren(continueLabel, arrow);

  byId('mastered-count').textContent = `${progress.passed * LETTERS_PER_LESSON} из ${letters.length}`;
  byId('streak-count').textContent = currentStreak(progress.activity);
  byId('hard-list').replaceChildren(...hard.map(id => arabicText(letters[id].symbol)));
  byId('hard-empty').hidden = hard.length > 0;
  byId('review-start').hidden = hard.length === 0;
  byId('review-shortcut').hidden = hard.length === 0;
  byId('reset-progress').hidden = !progress.quiz && !progress.activity.length && !progress.passed;

  const lessons = Array.from({ length: LESSON_COUNT }, (_, lesson) => {
    const row = document.createElement('li');
    const button = document.createElement('button');
    const name = document.createElement('span');
    const status = document.createElement('span');
    const symbols = arabicText(lessonLetterIds(lesson).map(id => letters[id].symbol).join('  '));
    name.className = 'lesson-name';
    status.className = 'lesson-status';
    symbols.classList.add('lesson-letters');
    button.type = 'button';
    button.className = 'lesson-row';
    button.disabled = lesson > progress.passed;
    name.textContent = `Урок ${lesson + 1}`;
    status.textContent = lesson < progress.passed ? 'Пройден' : button.disabled ? 'Закрыт' : 'Можно начать';
    button.append(name, status, symbols);
    button.addEventListener('click', () => openLesson(lesson));
    row.style.setProperty('--lesson-order', lesson);
    row.append(button);
    return row;
  });
  byId('lesson-list').replaceChildren(...lessons);
}

function openHome(focus = true) {
  renderHome();
  showView('home', 'home', focus ? 'home-title' : null);
}

function openCards(ids = allLetterIds, index = ids[0], lesson = null) {
  setCardRange(ids, index);
  byId('study-title').textContent = lesson === null ? 'Карточки' : `Урок ${lesson + 1}`;
  byId('alphabet').hidden = lesson !== null;
  const start = byId('start-test');
  start.hidden = lesson === null;
  start.textContent = progress.quiz?.lesson === lesson ? 'Продолжить тест' : 'Начать тест · 12 вопросов';
  start.onclick = () => openQuiz(lesson, ids);
  showView('cards', lesson === null ? 'alphabet' : 'home', 'study-title');
  pronounceLetter(index, true);
}

function openLesson(lesson) {
  openCards(lessonLetterIds(lesson), undefined, lesson);
}

function openQuiz(lesson, pool) {
  if (progress.quiz && progress.quiz.lesson !== lesson) {
    if (!window.confirm('Начать новый тест? Текущий незавершённый тест будет закрыт.')) return;
    progress.quiz = null;
  }
  if (!progress.quiz) {
    progress.quiz = createQuiz(lesson, pool);
    saveProgress();
  }
  resumeQuiz();
}

function resumeQuiz() {
  renderQuiz();
  showView('quiz', 'home', 'quiz-title');
}

function fillOptions(container, options, byName, answer, correct, select) {
  container.replaceChildren(...options.map(id => {
    const { symbol, name } = letters[id];
    const button = byName ? arabicText(symbol, 'button') : document.createElement('button');
    if (!byName) button.textContent = name;
    button.type = 'button';
    button.dataset.letterId = id;
    if (answer !== null) {
      button.setAttribute('aria-disabled', 'true');
      if (id === correct) button.classList.add('correct');
      else if (id === answer) button.classList.add('incorrect');
    } else {
      button.addEventListener('click', () => select(id));
    }
    return button;
  }));
}

function describeAnswer(container, answer, correct, showClue = false) {
  container.replaceChildren();
  if (answer === null) return;
  const status = document.createElement('strong');
  status.textContent = answer === correct ? 'Верно!' : 'Правильный ответ';
  container.append(status);
  if (answer === correct) return;
  const correction = document.createElement('p');
  correction.append(arabicText(letters[correct].symbol), ' — ', letters[correct].name);
  container.append(correction);

  if (showClue) {
    const clue = dotClues.find(({ symbols }) => symbols.includes(letters[answer].symbol) && symbols.includes(letters[correct].symbol));
    if (clue) {
      const note = document.createElement('p');
      note.textContent = clue.text;
      container.append(note);
    }
  }
}

function renderQuiz() {
  const { lesson, position, question } = progress.quiz;
  const { id, byName, options, answer } = question;
  const prompt = byId('quiz-prompt');

  byId('quiz-title').textContent = lesson === null ? 'Повторение' : `Тест урока ${lesson + 1}`;
  byId('quiz-position').textContent = position < TEST_LENGTH
    ? `Вопрос ${position + 1} из ${TEST_LENGTH}` : 'Закрепление · без влияния на балл';
  byId('quiz-instruction').textContent = byName ? 'Выберите букву' : 'Выберите название буквы';
  prompt.replaceChildren(byName ? letters[id].name : arabicText(letters[id].symbol));
  prompt.classList.toggle('arabic', !byName);
  fillOptions(byId('quiz-options'), options, byName, answer, id, selected => {
    recordAnswer(progress, selected);
    saveProgress();
    renderQuiz();
    byId('quiz-next').focus();
  });
  describeAnswer(byId('quiz-feedback'), answer, id, true);

  const nextButton = byId('quiz-next');
  nextButton.hidden = answer === null;
  nextButton.textContent = quizHasNext(progress.quiz) ? 'Дальше' : 'Посмотреть результат';
}

function finishQuiz() {
  const { lesson, score } = progress.quiz;
  const passed = score >= PASS_SCORE;
  const review = lesson === null;
  if (!review && passed) progress.passed = Math.max(progress.passed, lesson + 1);
  progress.quiz = null;
  saveProgress();

  byId('result-title').textContent = review ? 'Повторение завершено' : passed ? 'Урок пройден!' : 'Попробуйте ещё раз';
  byId('result-score').textContent = `${score} из ${TEST_LENGTH}`;
  byId('result-note').textContent = review ? 'Чтобы буква ушла из списка трудных, ответьте верно три раза подряд.'
    : !passed ? 'Для следующего урока нужно набрать минимум 10 правильных ответов.'
    : lesson === LESSON_COUNT - 1 ? 'Теперь можно перейти к первым словам.' : 'Можно открыть следующий урок.';
  const nextButton = byId('result-next');
  const pool = review ? hardLetters(progress) : [];
  byId('result-home').hidden = review && !pool.length;
  if (review || !passed) {
    nextButton.textContent = review ? (pool.length ? 'Повторить ещё' : 'К урокам') : 'Вернуться к карточкам';
    nextButton.onclick = review ? () => pool.length ? openQuiz(null, pool) : openHome() : () => openLesson(lesson);
  } else {
    nextButton.textContent = lesson === LESSON_COUNT - 1 ? 'Открыть слова' : 'Следующий урок';
    nextButton.onclick = lesson === LESSON_COUNT - 1 ? openWords : () => openLesson(lesson + 1);
  }
  showView('result', 'home', 'result-title');
}

function wordStrip(word, target = -1) {
  return [...word].map((symbol, index) => {
    const span = arabicText(symbol);
    span.classList.toggle('target', index === target);
    return span;
  });
}

function renderWords() {
  byId('words-grid').replaceChildren(...words.map(({ text, translation }, index) => {
    const article = document.createElement('article');
    const toggle = document.createElement('button');
    const label = document.createElement('span');
    const strip = document.createElement('div');
    const meaning = document.createElement('p');

    article.className = 'word-card';
    toggle.type = 'button';
    toggle.className = 'word-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', `translation-${index}`);
    label.className = 'word-toggle-label';
    label.textContent = 'Показать перевод';
    toggle.append(arabicText(text), label);
    strip.className = 'letter-strip';
    strip.dir = 'rtl';
    strip.append(...wordStrip(text));
    meaning.id = `translation-${index}`;
    meaning.className = 'translation';
    meaning.hidden = true;
    meaning.textContent = translation;

    toggle.addEventListener('click', () => {
      meaning.hidden = !meaning.hidden;
      toggle.setAttribute('aria-expanded', String(!meaning.hidden));
      label.textContent = meaning.hidden ? 'Показать перевод' : 'Скрыть перевод';
    });
    article.append(toggle, strip, meaning);
    return article;
  }));
}

function openWords() {
  const unlocked = progress.passed === LESSON_COUNT;
  byId('words-content').hidden = !unlocked;
  byId('words-locked').hidden = unlocked;
  showView('words', 'words', 'words-title');
}

function preparePractice() {
  const word = practice.words[practice.position].text;
  const positions = [...word].map((symbol, index) => ({
    id: letters.findIndex(letter => letter.symbol === symbol),
    index,
  })).filter(item => item.id !== -1);
  const { id, index } = shuffled(positions)[0];
  practice.question = { word, id, index, options: choicesFor(id), answer: null };
}

function renderPractice() {
  const { word, id, index, options, answer } = practice.question;
  const ordinals = ['первой', 'второй', 'третьей', 'четвёртой', 'пятой'];
  const answered = answer !== null;
  byId('practice-position').textContent = `Слово ${practice.position + 1} из ${words.length}`;
  byId('practice-instruction').textContent = `Какая буква стоит ${ordinals[index]} справа?`;
  byId('practice-word').textContent = word;
  byId('practice-breakdown').hidden = !answered;
  if (answered) byId('practice-breakdown').replaceChildren(...wordStrip(word, index));
  fillOptions(byId('practice-options'), options, true, answer, id, selected => {
    practice.question.answer = selected;
    registerActivity(progress);
    saveProgress();
    renderPractice();
    byId('practice-next').focus();
  });
  describeAnswer(byId('practice-feedback'), answer, id, true);
  byId('practice-next').hidden = !answered;
  byId('practice-next').textContent = practice.position + 1 === words.length ? 'К списку слов' : 'Следующее слово';
}

for (const tile of document.querySelectorAll('[data-hero-letter]')) {
  let bounce;
  tile.addEventListener('click', () => {
    if (!reducedMotion.matches) {
      bounce?.cancel();
      tile.classList.add('is-bouncing');
      const tilt = tile.classList.contains('hero-tile-ta') ? '-12deg' : '12deg';
      const animation = tile.animate(
        [
          { translate: '0 4px', rotate: '0deg', scale: .94, filter: 'brightness(1)' },
          { translate: '0 -25px', rotate: tilt, scale: 1.16, filter: 'brightness(1.33)', offset: .38 },
          { translate: '0 5px', rotate: '-4deg', scale: .98, filter: 'brightness(1.08)', offset: .73 },
          { translate: '0 0', rotate: '0deg', scale: 1, filter: 'brightness(1)' },
        ],
        { duration: 630, easing: 'cubic-bezier(.22,.7,.25,1)' },
      );
      bounce = animation;
      const settle = () => {
        if (bounce === animation) tile.classList.remove('is-bouncing');
      };
      animation.finished.then(settle, settle);
    }
    pronounceLetter(Number(tile.dataset.heroLetter));
  });
}

const navResize = new ResizeObserver(alignNavIndicator);
navResize.observe(sectionNav);
for (const button of sectionNav.querySelectorAll('button')) navResize.observe(button);

byId('open-home').addEventListener('click', () => openHome());
byId('open-alphabet').addEventListener('click', () => openCards());
byId('open-harakat').addEventListener('click', () => openHarakat());
byId('card-harakat').addEventListener('click', () => openHarakat(activeIndex));
byId('open-words').addEventListener('click', openWords);
byId('result-home').addEventListener('click', () => openHome());
byId('continue-learning').addEventListener('click', () => {
  if (progress.quiz) resumeQuiz();
  else if (progress.passed === LESSON_COUNT) openWords();
  else openLesson(progress.passed);
});
for (const id of ['review-start', 'review-shortcut']) {
  byId(id).addEventListener('click', () => openQuiz(null, hardLetters(progress)));
}
byId('quiz-next').addEventListener('click', () => {
  if (!quizHasNext(progress.quiz)) {
    finishQuiz();
    return;
  }
  advanceQuiz(progress.quiz);
  saveProgress();
  renderQuiz();
  byId('quiz-instruction').focus();
});
byId('word-practice').addEventListener('click', () => {
  practice = { position: 0, words: shuffled(words), question: null };
  preparePractice();
  renderPractice();
  showView('practice', 'words', 'practice-title');
});
byId('practice-next').addEventListener('click', () => {
  practice.position += 1;
  if (practice.position === words.length) {
    openWords();
    return;
  }
  preparePractice();
  renderPractice();
  byId('practice-instruction').focus();
});
byId('reset-progress').addEventListener('click', () => {
  byId('reset-dialog').returnValue = '';
  byId('reset-dialog').showModal();
});
byId('reset-dialog').addEventListener('close', event => {
  if (event.target.returnValue !== 'reset') return;
  progress = newProgress();
  practice = null;
  saveProgress();
  openHome();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopLetterAudio();
    stopHarakatAudio();
  }
});
window.addEventListener('focus', () => {
  if (currentView === 'home') byId('streak-count').textContent = currentStreak(progress.activity);
});

renderWords();
openHome(false);
