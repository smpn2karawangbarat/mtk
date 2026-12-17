/* DUEL.JS - Kaprekar Duel Logic */

const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

let duelState = null;
let gameState = {
  p1: { score: 0, currentSoal: null, currentBilangan: 0, soalKe: 1, steps: [] },
  p2: { score: 0, currentSoal: null, currentBilangan: 0, soalKe: 1, steps: [] },
  startTime: null,
  endTime: null,
  timerInterval: null
};

function init() {
  duelState = JSON.parse(sessionStorage.getItem('duel_state') || '{}');
  
  if (!duelState.p1 || !duelState.p2) {
    alert('Setup tidak valid!');
    window.location.href = 'duel-setup.html';
    return;
  }
  
  setupUI();
  setupEventListeners();
  startGame();
}

function setupUI() {
  document.getElementById('p1-name').textContent = duelState.p1.nama;
  document.getElementById('p2-name').textContent = duelState.p2.nama;
  
  const modeText = duelState.mode === 'time' 
    ? `Mode: Waktu | ${Math.floor(duelState.parameter / 60)} Menit`
    : `Mode: Soal | Target: ${duelState.parameter} Soal`;
  document.getElementById('mode-info').textContent = modeText;
  
  if (duelState.mode === 'soal') {
    document.getElementById('p1-target').textContent = duelState.parameter;
    document.getElementById('p2-target').textContent = duelState.parameter;
  } else {
    document.getElementById('p1-target').textContent = '∞';
    document.getElementById('p2-target').textContent = '∞';
  }
}

function setupEventListeners() {
  ['p1', 'p2'].forEach(p => {
    ['desc', 'asc', 'hasil'].forEach(field => {
      const input = document.getElementById(p + '-' + field);
      input.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^0-9]/g, '');
      });
    });
    
    document.getElementById(p + '-check').addEventListener('click', () => checkAnswer(p));
    document.getElementById(p + '-hasil').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') checkAnswer(p);
    });
  });
  
  document.getElementById('rematch-btn').addEventListener('click', () => {
    window.location.href = 'duel-setup.html';
  });
  
  document.getElementById('menu-btn').addEventListener('click', () => {
    window.location.href = 'level-select.html';
  });
}

function startGame() {
  gameState.startTime = Date.now();
  
  // Generate initial soal
  ['p1', 'p2'].forEach(p => {
    gameState[p].currentSoal = generateDuelSoal(1);
    gameState[p].currentBilangan = gameState[p].currentSoal.bilangan;
    updatePlayerUI(p);
  });
  
  // Start timer
  if (duelState.mode === 'time') {
    startTimer();
  }
}

function startTimer() {
  const duration = duelState.parameter;
  let elapsed = 0;
  
  gameState.timerInterval = setInterval(() => {
    elapsed++;
    const remaining = duration - elapsed;
    
    if (remaining <= 0) {
      endGame();
      return;
    }
    
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    document.getElementById('timer').textContent = 
      `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, 1000);
}

function updatePlayerUI(player) {
  const bilangan = gameState[player].currentBilangan;
  const jenis = gameState[player].currentSoal.jenisBilangan;
  const target = gameState[player].currentSoal.konstanta;
  
  document.getElementById(player + '-bilangan').textContent = 
    bilangan.toString().padStart(jenis, '0');
  document.getElementById(player + '-target-num').textContent = target;
  document.getElementById(player + '-score').textContent = gameState[player].score;
  
  // Clear inputs
  ['desc', 'asc', 'hasil'].forEach(field => {
    document.getElementById(player + '-' + field).value = '';
  });
}

function checkAnswer(player) {
  const descInput = document.getElementById(player + '-desc').value.trim();
  const ascInput = document.getElementById(player + '-asc').value.trim();
  const hasilInput = document.getElementById(player + '-hasil').value.trim();
  
  if (!descInput || !ascInput || !hasilInput) return;
  
  const bilangan = gameState[player].currentBilangan;
  const jenis = gameState[player].currentSoal.jenisBilangan;
  const str = bilangan.toString().padStart(jenis, '0');
  
  const expectedDesc = parseInt(str.split('').sort((a, b) => b - a).join(''));
  const expectedAsc = parseInt(str.split('').sort((a, b) => a - b).join(''));
  const expectedHasil = expectedDesc - expectedAsc;
  
  const userDesc = parseInt(descInput);
  const userAsc = parseInt(ascInput);
  const userHasil = parseInt(hasilInput);
  
  if (userDesc !== expectedDesc || userAsc !== expectedAsc || userHasil !== expectedHasil) {
    showError(player);
    return;
  }
  
  // Correct!
  showSuccess(player);
  
  gameState[player].steps.push({
    desc: descInput,
    asc: ascInput,
    hasil: hasilInput
  });
  
  gameState[player].currentBilangan = userHasil;
  
  // Check if reached target
  if (userHasil === gameState[player].currentSoal.konstanta) {
    gameState[player].score++;
    gameState[player].soalKe++;
    gameState[player].steps = [];
    
    // Check win condition (soal mode)
    if (duelState.mode === 'soal' && gameState[player].score >= duelState.parameter) {
      endGame();
      return;
    }
    
    // Generate new soal
    gameState[player].currentSoal = generateDuelSoal(gameState[player].soalKe);
    gameState[player].currentBilangan = gameState[player].currentSoal.bilangan;
  }
  
  setTimeout(() => updatePlayerUI(player), 300);
}

function showError(player) {
  const panel = document.getElementById(player + '-desc').closest('.input-panel');
  panel.classList.add('shake');
  setTimeout(() => panel.classList.remove('shake'), 300);
}

function showSuccess(player) {
  const panel = document.querySelector('.player-area.' + player + ' .soal-panel');
  panel.classList.add('pulse');
  setTimeout(() => panel.classList.remove('pulse'), 300);
}

function endGame() {
  if (gameState.timerInterval) {
    clearInterval(gameState.timerInterval);
  }
  
  gameState.endTime = Date.now();
  
  // Determine winner
  const p1Score = gameState.p1.score;
  const p2Score = gameState.p2.score;
  
  let winner = '';
  if (p1Score > p2Score) {
    winner = 'p1';
  } else if (p2Score > p1Score) {
    winner = 'p2';
  } else {
    winner = 'draw';
  }
  
  showResultModal(winner);
  logDuelResults(winner);
}

function showResultModal(winner) {
  const modal = document.getElementById('result-modal');
  const winnerDisplay = document.getElementById('result-winner');
  
  if (winner === 'p1') {
    winnerDisplay.textContent = '🏆 ' + duelState.p1.nama + ' MENANG! 🏆';
  } else if (winner === 'p2') {
    winnerDisplay.textContent = '🏆 ' + duelState.p2.nama + ' MENANG! 🏆';
  } else {
    winnerDisplay.textContent = '🤝 SERI! 🤝';
  }
  
  document.getElementById('final-p1-name').textContent = duelState.p1.nama;
  document.getElementById('final-p2-name').textContent = duelState.p2.nama;
  document.getElementById('final-p1-score').textContent = gameState.p1.score;
  document.getElementById('final-p2-score').textContent = gameState.p2.score;
  
  modal.classList.add('show');
}

async function logDuelResults(winner) {
  const duration = Math.floor((gameState.endTime - gameState.startTime) / 1000);
  
  const logs = [
    {
      token: duelState.p1.token,
      result: winner === 'p1' ? 'MENANG' : (winner === 'draw' ? 'SERI' : 'KALAH'),
      score: gameState.p1.score,
      nipd_lawan: duelState.p2.nipd
    },
    {
      token: duelState.p2.token,
      result: winner === 'p2' ? 'MENANG' : (winner === 'draw' ? 'SERI' : 'KALAH'),
      score: gameState.p2.score,
      nipd_lawan: duelState.p1.nipd
    }
  ];
  
  for (let log of logs) {
    try {
      await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({
          action: 'log_game_activity',
          token: log.token,
          entries: [{
            Game_ID: 'kaprekar_duel',
            Mode: 'DUEL',
            Level: 0,
            Soal_Ke: 0,
            Jawaban: '-',
            Status: 'SELESAI',
            Durasi_Detik: duration,
            Bintang: 0,
            Detail_JSON: JSON.stringify({
              mode: duelState.mode,
              parameter: duelState.parameter,
              score: log.score
            }),
            NIPD_Lawan: log.nipd_lawan,
            Winner: log.result
          }]
        })
      });
    } catch (err) {
      console.error('Error logging:', err);
    }
  }
}

document.addEventListener('DOMContentLoaded', init);
