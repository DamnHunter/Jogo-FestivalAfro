// Regras da partida: cada equipe vê uma pergunta diferente e pode responder
// com o mouse ou com as teclas listadas na sua área.
window.QuizGame = (() => {
  const keys = {a:['1','2','3','4'], b:['5','6','7','8']};
  const state = {playing:false, round:0, scoreA:0, scoreB:0, roundClaimed:false, order:[], teamOffsets:{a:0,b:0}};
  let banterTimer;
  let pullTimer;
  let soundEnabled = true;
  let audioContext;

  function playAnswerSound(correct) {
    if (!soundEnabled) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;
    audioContext ??= new AudioContextConstructor();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});

    const notes = correct ? [523.25, 659.25, 783.99] : [220];
    const now = audioContext.currentTime;
    notes.forEach((frequency, index) => {
      const startAt = now + index * 0.08;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, startAt);
      volume.gain.setValueAtTime(0.045, startAt);
      volume.gain.exponentialRampToValueAtTime(0.001, startAt + 0.13);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.13);
    });
  }

  function shuffleList(items) {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const otherIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[otherIndex]] = [shuffled[otherIndex], shuffled[index]];
    }
    return shuffled;
  }
  function shuffleQuestionAnswers(question) {
    const order = shuffleList(question.o.map((_, index) => index));
    return {
      ...question,
      o: order.map(index => question.o[index]),
      c: order.indexOf(question.c)
    };
  }
  function shuffledQuestions() {
    return shuffleList(window.QuizQuestions).slice(0,5).map(({a, b}) => ({
      a: shuffleQuestionAnswers(a),
      b: shuffleQuestionAnswers(b)
    }));
  }
  function renderTeam(team, question, round) {
    document.getElementById(`question${team.toUpperCase()}`).textContent = question.q;
    document.getElementById(`qNumber${team.toUpperCase()}`).textContent = String(round + 1).padStart(2,'0');
    const list = document.getElementById(`answers${team.toUpperCase()}`);
    list.replaceChildren();
    question.o.forEach((option, index) => {
      const button = document.createElement('button');
      button.className = 'answer'; button.type = 'button';
      button.dataset.team = team; button.dataset.choice = index;
      button.setAttribute('aria-label', `${keys[team][index].toUpperCase()}: ${option}`);
      const keycap = document.createElement('span'); keycap.className = 'keycap'; keycap.textContent = keys[team][index].toUpperCase();
      const label = document.createElement('span'); label.textContent = option;
      button.append(keycap,label); button.addEventListener('click', () => answer(team,index)); list.append(button);
    });
  }
  function showRound() {
    state.roundClaimed = false;
    document.getElementById('roundNumber').textContent = state.round + 1;
    ['a','b'].forEach(team => {
      const upper = team.toUpperCase();
      renderTeam(team, state.order[state.round][team], state.round);
      document.getElementById(`status${upper}`).textContent = 'PRONTA!';
      document.getElementById(`status${upper}`).style.color = '';
      const feedback = document.getElementById(`feedback${upper}`);
      const touchDevice = window.matchMedia('(pointer: coarse)').matches;
      feedback.className = 'feedback';
      feedback.textContent = touchDevice ? 'Toque em uma alternativa' : team === 'a' ? 'Escolha com 1, 2, 3 ou 4' : 'Escolha com 5, 6, 7 ou 8';
    });
  }
  function moveTeamCharacters(winner) {
    const movement = winner === 'a' ? {a:-9,b:-15} : {a:15,b:9};
    ['a','b'].forEach(team => {
      state.teamOffsets[team] += movement[team];
      document.getElementById(`character${team.toUpperCase()}`).style.setProperty('--team-shift', `${state.teamOffsets[team]}px`);
    });
  }
  function answer(team, choice) {
    if (!state.playing || state.roundClaimed) return;
    const question = state.order[state.round][team];
    const buttons = [...document.querySelectorAll(`.answer[data-team="${team}"]`)];
    playAnswerSound(choice === question.c);
    if (choice === question.c) {
      state.roundClaimed = true;
      const direction = team === 'a' ? -1 : 1;
      const position = window.Rope.move(direction, 1);
      moveTeamCharacters(team);
      if (team === 'a') state.scoreA++; else state.scoreB++;
      document.getElementById('scoreA').textContent = state.scoreA;
      document.getElementById('scoreB').textContent = state.scoreB;
      buttons[choice].classList.add('correct');
      document.getElementById(`status${team.toUpperCase()}`).textContent = 'ACERTOU!';
      const feedback = document.getElementById(`feedback${team.toUpperCase()}`);
      feedback.className = 'feedback good'; feedback.textContent = 'Resposta certa! Puxou a corda!';
      document.querySelectorAll('.answer').forEach(button => button.disabled = true);
      pullAnimation(team);
      const toast = document.getElementById('pullToast');
      toast.textContent = team === 'a' ? '✦ OS INVENTORES PUXARAM!' : '✦ OS EXPLORADORES PUXARAM!';
      toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 1100);
      if (Math.abs(position) >= 4) { setTimeout(() => finish(team), 850); return; }
      if (state.round + 1 >= state.order.length) {
        const winner = state.scoreA === state.scoreB ? 'draw' : state.scoreA > state.scoreB ? 'a' : 'b';
        setTimeout(() => finish(winner), 850);
        return;
      }
      setTimeout(() => {if(state.playing){state.round++;showRound();}}, 1000);
    } else {
      buttons[choice].classList.add('wrong');
      buttons[choice].disabled = true;
      const feedback = document.getElementById(`feedback${team.toUpperCase()}`);
      feedback.className = 'feedback bad'; feedback.textContent = 'Ops, tenta outra alternativa!';
      document.getElementById(`status${team.toUpperCase()}`).textContent = 'TENTE DE NOVO';
      setTimeout(() => {buttons[choice]?.classList.remove('wrong');}, 450);
    }
  }
  function pullAnimation(team) {
    clearTimeout(pullTimer);
    const opponent = team === 'a' ? 'b' : 'a';
    const winner = document.getElementById(`character${team.toUpperCase()}`);
    const loser = document.getElementById(`character${opponent.toUpperCase()}`);
    const arena = document.getElementById('arena');
    winner.classList.remove('pulling', 'pulled');
    loser.classList.remove('pulling', 'pulled');
    winner.classList.add('pulling');
    loser.classList.add('pulled');
    arena.classList.remove('tugging-a', 'tugging-b');
    arena.classList.add(`tugging-${team}`);
    pullTimer = setTimeout(() => {
      winner.classList.remove('pulling');
      loser.classList.remove('pulled');
      arena.classList.remove(`tugging-${team}`);
    }, 900);
  }
  function finish(winner) {
    state.playing = false; clearInterval(banterTimer);
    const title = document.getElementById('resultTitle');
    const text = document.getElementById('resultText');
    if (winner === 'draw') {title.textContent = 'EMPATE!';text.textContent = 'Que disputa boa! As equipes terminaram juntinhas.';}
    else {title.textContent = 'VITÓRIA!';text.textContent = `${winner === 'a' ? 'Os Inventores' : 'Os Exploradores'} venceram o cabo de ideias!`}
    document.getElementById('resultOverlay').classList.remove('hidden');
  }
  function start() {
    clearTimeout(pullTimer);
    document.getElementById('characterA').classList.remove('pulling', 'pulled');
    document.getElementById('characterB').classList.remove('pulling', 'pulled');
    state.teamOffsets = {a:0,b:0};
    document.getElementById('characterA').style.setProperty('--team-shift', '0px');
    document.getElementById('characterB').style.setProperty('--team-shift', '0px');
    document.getElementById('arena').classList.remove('tugging-a', 'tugging-b');
    state.order = shuffledQuestions(); state.round = 0; state.scoreA = 0; state.scoreB = 0; state.playing = true;
    document.getElementById('scoreA').textContent = '0'; document.getElementById('scoreB').textContent = '0';
    document.getElementById('startOverlay').classList.add('hidden'); document.getElementById('resultOverlay').classList.add('hidden');
    window.Rope.reset(); showRound(); startBanter();
  }
  function startBanter() {
    clearInterval(banterTimer);
    banterTimer = setInterval(() => {
      if (!state.playing) return;
      const team = Math.random() < .5 ? 'a' : 'b';
      const lines = window.TeamBanter[team];
      document.getElementById(`speech${team.toUpperCase()}`).textContent = lines[Math.floor(Math.random()*lines.length)];
    }, 3500);
  }
  function handleKey(key) {
    const normalized = key.toLowerCase();
    for (const team of ['a','b']) { const index = keys[team].indexOf(normalized); if (index !== -1) {answer(team,index); return true;} }
    return false;
  }
  return {start, handleKey, setSoundEnabled(enabled) { soundEnabled = enabled; }};
})();
