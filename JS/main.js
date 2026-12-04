// Liga os controles da tela e as teclas à partida.
document.getElementById('startButton').addEventListener('click', window.QuizGame.start);
document.getElementById('restartButton').addEventListener('click', window.QuizGame.start);
document.addEventListener('keydown', event => {
  if (['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) return;
  if (window.QuizGame.handleKey(event.key)) event.preventDefault();
});
document.getElementById('soundButton').addEventListener('click', event => {
  const button = event.currentTarget;
  const soundEnabled = button.classList.toggle('muted') === false;
  button.querySelector('span').textContent = soundEnabled ? 'som' : 'mudo';
  button.setAttribute('aria-pressed', String(soundEnabled));
  button.setAttribute('aria-label', soundEnabled ? 'Desativar efeitos sonoros' : 'Ativar efeitos sonoros');
  button.title = soundEnabled ? 'Som ligado' : 'Som desligado';
  window.QuizGame.setSoundEnabled(soundEnabled);
});
