'use strict';

const letters = [
  { symbol: 'ا', name: 'Алиф', joinsNext: false },
  { symbol: 'ب', name: 'Ба', joinsNext: true },
  { symbol: 'ت', name: 'Та', joinsNext: true },
  { symbol: 'ث', name: 'Са', joinsNext: true },
  { symbol: 'ج', name: 'Джим', joinsNext: true },
  { symbol: 'ح', name: 'Ха', joinsNext: true },
  { symbol: 'خ', name: 'Хо', joinsNext: true },
  { symbol: 'د', name: 'Даль', joinsNext: false },
  { symbol: 'ذ', name: 'Заль', joinsNext: false },
  { symbol: 'ر', name: 'Ра', joinsNext: false },
  { symbol: 'ز', name: 'Зайн', joinsNext: false },
  { symbol: 'س', name: 'Син', joinsNext: true },
  { symbol: 'ش', name: 'Шин', joinsNext: true },
  { symbol: 'ص', name: 'Сод', joinsNext: true },
  { symbol: 'ض', name: 'Дод', joinsNext: true },
  { symbol: 'ط', name: 'То', joinsNext: true },
  { symbol: 'ظ', name: 'Зо', joinsNext: true },
  { symbol: 'ع', name: 'Айн', joinsNext: true },
  { symbol: 'غ', name: 'Гайн', joinsNext: true },
  { symbol: 'ف', name: 'Фа', joinsNext: true },
  { symbol: 'ق', name: 'Каф', joinsNext: true },
  { symbol: 'ك', name: 'Кяф', joinsNext: true },
  { symbol: 'ل', name: 'Лям', joinsNext: true },
  { symbol: 'م', name: 'Мим', joinsNext: true },
  { symbol: 'ن', name: 'Нун', joinsNext: true },
  { symbol: 'ه', name: 'Ха лёгкая', joinsNext: true },
  { symbol: 'و', name: 'Вав', joinsNext: false },
  { symbol: 'ي', name: 'Йа', joinsNext: true },
];

const words = [
  { text: 'باب', translation: 'дверь' },
  { text: 'بيت', translation: 'дом' },
  { text: 'كتاب', translation: 'книга' },
  { text: 'قلم', translation: 'ручка' },
  { text: 'شمس', translation: 'солнце' },
  { text: 'قمر', translation: 'луна' },
  { text: 'ماء', translation: 'вода' },
  { text: 'خبز', translation: 'хлеб' },
  { text: 'مسجد', translation: 'мечеть' },
  { text: 'مدرسة', translation: 'школа' },
];

const similarLetters = ['بتثني', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق'];

const dotClues = [
  { symbols: 'بتثني', text: 'У Ба одна точка снизу, у Та две сверху, у Са три сверху, у Нун одна сверху, у Йа две снизу.' },
  { symbols: 'جحخ', text: 'У Джим точка снизу, у Ха точек нет, у Хо точка сверху.' },
  { symbols: 'دذ', text: 'У Даль точки нет, у Заль она сверху.' },
  { symbols: 'رز', text: 'У Ра точки нет, у Зайн она сверху.' },
  { symbols: 'سش', text: 'У Син точек нет, у Шин три точки сверху.' },
  { symbols: 'صض', text: 'У Сод точки нет, у Дод она сверху.' },
  { symbols: 'طظ', text: 'У То точки нет, у Зо она сверху.' },
  { symbols: 'عغ', text: 'У Айн точки нет, у Гайн она сверху.' },
  { symbols: 'فق', text: 'У Фа одна точка сверху, у Каф две.' },
];
