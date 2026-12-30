'use strict';

const playLetterButton = document.querySelector('#play-letter');
const playLetterLabel = document.querySelector('#play-letter-label');
const autoplayCheckbox = document.querySelector('#letter-autoplay');
const audioError = document.querySelector('#audio-error');
const autoplayKey = 'arabic-letter-autoplay';

let letterPlayer = null;

try {
  autoplayCheckbox.checked = localStorage.getItem(autoplayKey) !== 'off';
} catch {
  // Use the default when preferences are unavailable.
}

function stopLetterAudio() {
  if (letterPlayer) letterPlayer.pause();
  letterPlayer = null;
  playLetterButton.classList.remove('is-playing');
  playLetterLabel.textContent = 'Послушать';
  audioError.hidden = true;
}

function pronounceLetter(index, automatic = false) {
  stopLetterAudio();
  if (automatic && !autoplayCheckbox.checked) return;
  const player = new Audio(`audio/${String(index + 1).padStart(2, '0')}.mp3?v=3`);
  letterPlayer = player;

  player.addEventListener('playing', () => {
    if (letterPlayer !== player) return;
    playLetterButton.classList.add('is-playing');
    playLetterLabel.textContent = 'Остановить';
  });
  player.addEventListener('ended', () => {
    if (letterPlayer === player) stopLetterAudio();
  });
  player.play().catch(error => {
    if (letterPlayer !== player) return;
    stopLetterAudio();
    if (automatic && error.name === 'NotAllowedError') return;
    audioError.textContent = 'Не удалось воспроизвести запись. Попробуйте ещё раз.';
    audioError.hidden = false;
  });
}

playLetterButton.addEventListener('click', () => {
  if (letterPlayer) stopLetterAudio();
  else pronounceLetter(activeIndex);
});

autoplayCheckbox.addEventListener('change', () => {
  try {
    localStorage.setItem(autoplayKey, autoplayCheckbox.checked ? 'on' : 'off');
  } catch {
    // Keep the current setting during this visit.
  }
  if (autoplayCheckbox.checked) pronounceLetter(activeIndex);
  else stopLetterAudio();
});
