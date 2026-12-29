'use strict';

const LESSON_COUNT = 7;
const LETTERS_PER_LESSON = 4;
const TEST_LENGTH = 12;
const PASS_SCORE = 10;
const REPEAT_GAP = 3;
const STORAGE_KEY = 'arabic-from-letters-v1';
const allLetterIds = letters.map((_, index) => index);

function lessonLetterIds(lesson) {
  const start = lesson * LETTERS_PER_LESSON;
  return allLetterIds.slice(start, start + LETTERS_PER_LESSON);
}

function integerBetween(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function localDay(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function dayBefore(day) {
  const [year, month, date] = day.split('-').map(Number);
  return localDay(new Date(year, month - 1, date - 1, 12));
}

function newProgress() {
  return { passed: 0, stats: {}, activity: [], quiz: null };
}

function validLetterId(id) {
  return integerBetween(id, 0, letters.length - 1);
}

function validQuiz(quiz, passed) {
  if (quiz === null) return true;
  if (!quiz || !Array.isArray(quiz.pool) || !quiz.pool.length) return false;
  const { lesson, pool, position, score, repeats, question, planned } = quiz;
  if (!pool.every(validLetterId) || new Set(pool).size !== pool.length
    || !Array.isArray(planned) || planned.length !== TEST_LENGTH || !planned.every(id => pool.includes(id))) return false;
  if (lesson !== null && (!integerBetween(lesson, 0, Math.min(passed, LESSON_COUNT - 1))
    || pool.join() !== lessonLetterIds(lesson).join())) return false;
  if (!integerBetween(position, 0, TEST_LENGTH + REPEAT_GAP - 1)
    || !integerBetween(score, 0, Math.min(position + 1, TEST_LENGTH))
    || !Array.isArray(repeats) || repeats.length > REPEAT_GAP
    || !repeats.every(repeat => repeat && pool.includes(repeat.id)
      && integerBetween(repeat.at, position + 1, Math.min(position + REPEAT_GAP, TEST_LENGTH + REPEAT_GAP - 1)))) return false;
  return Boolean(question && pool.includes(question.id) && typeof question.byName === 'boolean'
    && Array.isArray(question.options) && question.options.length === 4
    && question.options.every(validLetterId) && new Set(question.options).size === 4
    && question.options.includes(question.id)
    && (question.answer === null || question.options.includes(question.answer)));
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !integerBetween(saved.passed, 0, LESSON_COUNT)
      || !Array.isArray(saved.activity) || !saved.activity.every(day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day))
      || !saved.stats || typeof saved.stats !== 'object' || Array.isArray(saved.stats)
      || !Object.entries(saved.stats).every(([id, stat]) => allLetterIds.some(index => String(index) === id)
        && stat && integerBetween(stat.errors, 1, Number.MAX_SAFE_INTEGER) && integerBetween(stat.correct, 0, 3))) {
      return newProgress();
    }
    return { ...saved, quiz: validQuiz(saved.quiz, saved.passed) ? saved.quiz : null };
  } catch {
    return newProgress();
  }
}

function currentStreak(activity, today = localDay()) {
  const days = new Set(activity);
  let day = days.has(today) ? today : dayBefore(today);
  let streak = 0;
  while (days.has(day)) {
    streak += 1;
    day = dayBefore(day);
  }
  return streak;
}

function registerActivity(progress, today = localDay()) {
  if (!progress.activity.includes(today)) progress.activity.push(today);
}

function hardLetters(progress) {
  return allLetterIds.filter(id => progress.stats[id]?.correct < 3)
    .sort((left, right) => progress.stats[right].errors - progress.stats[left].errors);
}

function shuffled(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function choicesFor(id, candidates = allLetterIds) {
  const group = similarLetters.find(group => group.includes(letters[id].symbol)) || '';
  const otherIds = candidates.filter(other => other !== id);
  const preferred = otherIds.filter(other => group.includes(letters[other].symbol));
  const others = otherIds.filter(other => !group.includes(letters[other].symbol));
  return shuffled([id, ...[...shuffled(preferred), ...shuffled(others)].slice(0, 3)]);
}

function prepareQuestion(quiz) {
  const repeat = quiz.repeats.find(item => item.at === quiz.position);
  quiz.repeats = quiz.repeats.filter(item => item !== repeat);
  const fresh = quiz.pool.filter(id => id !== quiz.question?.id);
  const id = repeat?.id ?? quiz.planned[quiz.position] ?? shuffled(fresh.length ? fresh : quiz.pool)[0];
  const options = choicesFor(id);

  // The key moves between questions while distractors remain shuffled.
  const oldSlot = quiz.question?.options.indexOf(quiz.question.id);
  if (options.indexOf(id) === oldSlot) {
    const newSlot = (oldSlot + 1 + Math.floor(Math.random() * 3)) % 4;
    [options[oldSlot], options[newSlot]] = [options[newSlot], options[oldSlot]];
  }

  quiz.question = { id, options, byName: quiz.position % 2 === 1, answer: null };
}

function createQuiz(lesson, pool) {
  const planned = [];
  for (let pair = 0; pair < TEST_LENGTH / 2; pair += pool.length) {
    const bySymbol = shuffled(pool);
    const byName = shuffled(pool);
    for (let index = 0; index < pool.length && planned.length < TEST_LENGTH; index += 1) {
      planned.push(bySymbol[index], byName[index]);
    }
  }
  const quiz = { lesson, pool, planned, position: 0, score: 0, repeats: [], question: null };
  prepareQuestion(quiz);
  return quiz;
}

function recordAnswer(progress, answer) {
  const quiz = progress.quiz;
  const question = quiz?.question;
  if (!question || question.answer !== null || !question.options.includes(answer)) return;
  question.answer = answer;
  const scored = quiz.position < TEST_LENGTH;
  const stat = progress.stats[question.id];

  if (answer === question.id) {
    if (scored) quiz.score += 1;
    if (stat) stat.correct = Math.min(stat.correct + 1, 3);
  } else {
    progress.stats[question.id] = { errors: (stat?.errors ?? 0) + 1, correct: 0 };
    if (scored) quiz.repeats.push({ id: question.id, at: quiz.position + REPEAT_GAP });
  }
  registerActivity(progress);
}

function quizHasNext(quiz) {
  return quiz.position + 1 < TEST_LENGTH || quiz.repeats.length > 0;
}

function advanceQuiz(quiz) {
  quiz.position += 1;
  prepareQuestion(quiz);
}
