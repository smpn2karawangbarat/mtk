/* ========================================
   DUEL.JS - Arena Mode Duel Logic
   ======================================== */

const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

// Game State
let duelState = {
  config: null,
  p1: { score: 0, currentSoal: null, state: null, selectedOp: null, soalIndex: 0, logs: [], valueType: 'num', currentValue: 1 },
  p2: { score: 0, currentSoal: null, state: null, selectedOp: null, soalIndex: 0, logs: [], valueType: 'num', currentValue: 1 },
  startTime: null,
  timerInterval: null,
  finished: false,
  levelSequence: [1, 2, 3, 2, 3, 4, 3, 4, 5, 4, 5] // Lv.1→2→3→2→3→4→...→5
};

// Init
function init() {
  // Load config from sessionStorage
  const configStr = sessionStorage.getItem('duel_config');
  if (!configStr) {
    alert('Config tidak ditemukan. Kembali ke setup.');
    window.location.href = 'duel-setup.html';
    return;
  }
  
  duelState.config = JSON.parse(configStr);
  
  // Setup UI
  document.getElementById('p1-name').textContent = duelState.config.p1.siswa.nama;
  document.getElementById('p2-name').textContent = duelState.config.p2.siswa.nama;
  
  // Detect layout
  detectLayout();
  
  // Event listeners
  setupEventListeners();
  
  // Start game
  startDuel();
}

// Detect layout (portrait/landscape)
function detectLayout() {
  const container = document.getElementById('arena-container');
  if (window.innerWidth < window.innerHeight) {
    container.classList.add('portrait');
    container.classList.remove('landscape');
  } else {
    container.classList.add('landscape');
    container.classList.remove('portrait');
  }
}

// Setup event listeners
function setupEventListeners() {
  // Layout toggle
  document.getElementById('layout-toggle').addEventListener('click', () => {
    const container = document.getElementById('arena-container');
    container.classList.toggle('portrait');
    container.classList.toggle('landscape');
  });
  
  // Rotate top panel
  document.getElementById('rotate-top-btn').addEventListener('click', () => {
    const container = document.getElementById('arena-container');
    if (container.classList.contains('portrait')) {
      document.getElementById('p1-panel').classList.toggle('rotated');
    }
  });
  
  // Exit button
  document.getElementById('exit-btn').addEventListener('click', () => {
    if (confirm('Keluar dari duel? Progres akan disimpan.')) {
      finishDuel();
    }
  });
  
  // Operation buttons
  document.querySelectorAll('.op-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const player = this.dataset.player;
      const op = this.dataset.op;
      selectOperation(player, op);
    });
  });
  
  // Arrow buttons (stepper)
  document.querySelectorAll('.arrow-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const player = this.dataset.player;
      const action = this.dataset.action;
      handleStepper(player, action);
    });
  });
  
  // Value type toggle
  document.querySelectorAll('.value-type-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const player = this.dataset.player;
      toggleValueType(player);
    });
  });
  
  // Apply button
  document.querySelectorAll('.apply-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const player = this.dataset.player;
      applyOperation(player);
    });
  });
  
  // Window resize
  window.addEventListener('resize', detectLayout);
}

// Start duel
function startDuel() {
  duelState.startTime = Date.now();
  
  // Load first soal for both players
  loadNextSoal(1);
  loadNextSoal(2);
  
  // Start timer
  if (duelState.config.mode === 'time') {
    startTimer(duelState.config.param);
  } else {
    startStopwatch();
  }
}

// Load next soal for player
function loadNextSoal(player) {
  const p = duelState[`p${player}`];
  
  // Check if finished
  if (duelState.config.mode === 'target' && p.soalIndex >= duelState.config.param) {
    checkFinish();
    return;
  }
  
  // Get level from sequence
  const level = duelState.levelSequence[p.soalIndex % duelState.levelSequence.length];
  
  // Generate soal
  const soal = generateSoal(level, p.soalIndex + 1);
  p.currentSoal = soal;
  p.state = {
    kiri: JSON.parse(JSON.stringify(soal.kiri)),
    kanan: JSON.parse(JSON.stringify(soal.kanan))
  };
  p.selectedOp = null;
  
  // Update UI
  updateEquationDisplay(player);
  
  // Clear step result
  document.getElementById(`p${player}-step`).textContent = '';
  document.getElementById(`p${player}-step`).classList.remove('success');
}

// Update equation display
function updateEquationDisplay(player) {
  const p = duelState[`p${player}`];
  if (!p.state) return;
  
  const leftHTML = termsToHTML(p.state.kiri.terms);
  const rightHTML = termsToHTML(p.state.kanan.terms);
  
  document.getElementById(`p${player}-left`).innerHTML = leftHTML;
  document.getElementById(`p${player}-right`).innerHTML = rightHTML;
}

// Select operation
function selectOperation(player, op) {
  const p = duelState[`p${player}`];
  p.selectedOp = op;
  
  // Update UI
  document.querySelectorAll(`.op-btn[data-player="${player}"]`).forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.op === op);
  });
}

// Toggle value type (angka / variabel x)
function toggleValueType(player) {
  const p = duelState[`p${player}`];
  p.valueType = p.valueType === 'num' ? 'x' : 'num';
  
  const btn = document.getElementById(`p${player}-type`);
  btn.textContent = p.valueType === 'num' ? 'angka' : 'variabel x';
  
  // Reset value
  p.currentValue = p.valueType === 'num' ? 1 : 1;
  updateValueDisplay(player);
}

// Handle stepper (◀ ▶)
function handleStepper(player, action) {
  const p = duelState[`p${player}`];
  
  if (action === 'dec') {
    if (p.valueType === 'num') {
      p.currentValue = Math.max(-10, p.currentValue - 1);
    } else {
      p.currentValue = Math.max(-10, p.currentValue - 1);
    }
  } else if (action === 'inc') {
    if (p.valueType === 'num') {
      p.currentValue = Math.min(10, p.currentValue + 1);
    } else {
      p.currentValue = Math.min(10, p.currentValue + 1);
    }
  }
  
  updateValueDisplay(player);
}

// Update value display
function updateValueDisplay(player) {
  const p = duelState[`p${player}`];
  const display = document.getElementById(`p${player}-value`);
  
  if (p.valueType === 'num') {
    display.textContent = p.currentValue;
  } else {
    display.textContent = p.currentValue === 1 ? 'x' : p.currentValue === -1 ? '-x' : p.currentValue + 'x';
  }
}

// Apply operation
function applyOperation(player) {
  const p = duelState[`p${player}`];
  
  if (!p.selectedOp) {
    showStepResult(player, '⚠️ Pilih operasi terlebih dahulu');
    return;
  }
  
  const value = p.currentValue;
  const isX = p.valueType === 'x';
  
  if (value === 0) {
    showStepResult(player, '❌ Nilai tidak boleh 0');
    return;
  }
  
  // Apply operation
  const newState = applyOperation_internal(p.state, p.selectedOp, value, isX);
  
  if (!newState) {
    showStepResult(player, '❌ Operasi tidak valid');
    return;
  }
  
  p.state = newState;
  updateEquationDisplay(player);
  
  // Show step result
  const opSymbol = p.selectedOp;
  const valStr = isX ? (value === 1 ? 'x' : value === -1 ? '-x' : value + 'x') : value;
  showStepResult(player, `Kedua ruas ${opSymbol} ${valStr}`, true);
  
  // Check if solved
  if (isSolved(p.state)) {
    solvedSoal(player);
  }
  
  // Clear selection
  p.selectedOp = null;
  document.querySelectorAll(`.op-btn[data-player="${player}"]`).forEach(btn => {
    btn.classList.remove('selected');
  });
}

// Apply operation internal
function applyOperation_internal(state, op, value, isX) {
  const newState = JSON.parse(JSON.stringify(state));
  const term = { coef: value, var: isX ? 'x' : '' };
  
  if (op === '+') {
    newState.kiri.terms.push(term);
    newState.kanan.terms.push(term);
  } else if (op === '-' || op === '−') {
    newState.kiri.terms.push({ coef: -term.coef, var: term.var });
    newState.kanan.terms.push({ coef: -term.coef, var: term.var });
  } else if (op === '×') {
    if (isX) return null;
    if (value === 0) return null;
    newState.kiri.terms = newState.kiri.terms.map(t => ({ coef: t.coef * value, var: t.var }));
    newState.kanan.terms = newState.kanan.terms.map(t => ({ coef: t.coef * value, var: t.var }));
  } else if (op === '÷') {
    if (isX) return null;
    if (value === 0) return null;
    newState.kiri.terms = newState.kiri.terms.map(t => ({ coef: t.coef / value, var: t.var }));
    newState.kanan.terms = newState.kanan.terms.map(t => ({ coef: t.coef / value, var: t.var }));
  }
  
  newState.kiri.terms = simplifyTerms(newState.kiri.terms);
  newState.kanan.terms = simplifyTerms(newState.kanan.terms);
  
  return newState;
}

// Show step result
function showStepResult(player, message, isSuccess = false) {
  const el = document.getElementById(`p${player}-step`);
  el.textContent = message;
  
  if (isSuccess) {
    el.classList.add('success');
    setTimeout(() => {
      el.classList.remove('success');
    }, 500);
  }
}

// Solved soal
function solvedSoal(player) {
  const p = duelState[`p${player}`];
  
  // Calculate points (simplified: 10 points per soal)
  const points = 10;
  p.score += points;
  
  // Update UI
  document.getElementById(`p${player}-score`).textContent = p.score;
  showStepResult(player, `😊 +${points} poin!`, true);
  
  // Log soal
  p.logs.push({
    level: duelState.levelSequence[p.soalIndex % duelState.levelSequence.length],
    soal_ke: p.soalIndex + 1,
    soal: p.currentSoal.soal,
    jawaban: p.currentSoal.x,
    timestamp: Date.now()
  });
  
  // Increment soal index
  p.soalIndex++;
  
  // Auto-load next after 1 second
  setTimeout(() => {
    loadNextSoal(player);
  }, 1000);
}

// Start timer (countdown)
function startTimer(seconds) {
  let remaining = seconds;
  updateTimerDisplay(remaining);
  
  duelState.timerInterval = setInterval(() => {
    remaining--;
    updateTimerDisplay(remaining);
    
    if (remaining <= 30) {
      document.getElementById('timer').classList.add('warning');
    }
    
    if (remaining <= 0) {
      clearInterval(duelState.timerInterval);
      finishDuel();
    }
  }, 1000);
}

// Start stopwatch (count up)
function startStopwatch() {
  let elapsed = 0;
  updateTimerDisplay(elapsed);
  
  duelState.timerInterval = setInterval(() => {
    elapsed++;
    updateTimerDisplay(elapsed);
  }, 1000);
}

// Update timer display
function updateTimerDisplay(seconds) {
  const mins = Math.floor(Math.abs(seconds) / 60);
  const secs = Math.abs(seconds) % 60;
  document.getElementById('timer').textContent = `${mins}:${String(secs).padStart(2, '0')}`;
}

// Check finish
function checkFinish() {
  if (duelState.finished) return;
  
  if (duelState.config.mode === 'target') {
    // Check if both finished
    if (duelState.p1.soalIndex >= duelState.config.param && duelState.p2.soalIndex >= duelState.config.param) {
      finishDuel();
    }
  }
}

// Finish duel
async function finishDuel() {
  if (duelState.finished) return;
  duelState.finished = true;
  
  clearInterval(duelState.timerInterval);
  
  // Determine winner
  let winner = 'SERI';
  if (duelState.p1.score > duelState.p2.score) {
    winner = 'P1';
  } else if (duelState.p2.score > duelState.p1.score) {
    winner = 'P2';
  }
  
  // Send logs to backend
  await sendLogsToBackend(winner);
  
  // Show modal
  showFinishModal(winner);
}

// Send logs to backend (batch)
async function sendLogsToBackend(winner) {
  const p1Logs = duelState.p1.logs.map(log => ({
    ...log,
    nipd: duelState.config.p1.siswa.nipd,
    nama: duelState.config.p1.siswa.nama,
    kelas: duelState.config.p1.siswa.kelas,
    game_id: 'timbangan_aljabar',
    mode: 'duel_' + duelState.config.mode,
    bintang: 4,
    langkah: 2,
    durasi: Math.floor((log.timestamp - duelState.startTime) / 1000),
    pelanggaran: 0,
    nipd_lawan: duelState.config.p2.siswa.nipd,
    winner: winner === 'P1' ? 'MENANG' : (winner === 'P2' ? 'KALAH' : 'SERI')
  }));
  
  const p2Logs = duelState.p2.logs.map(log => ({
    ...log,
    nipd: duelState.config.p2.siswa.nipd,
    nama: duelState.config.p2.siswa.nama,
    kelas: duelState.config.p2.siswa.kelas,
    game_id: 'timbangan_aljabar',
    mode: 'duel_' + duelState.config.mode,
    bintang: 4,
    langkah: 2,
    durasi: Math.floor((log.timestamp - duelState.startTime) / 1000),
    pelanggaran: 0,
    nipd_lawan: duelState.config.p1.siswa.nipd,
    winner: winner === 'P2' ? 'MENANG' : (winner === 'P1' ? 'KALAH' : 'SERI')
  }));
  
  const allLogs = [...p1Logs, ...p2Logs];
  
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({
        action: 'log_game_batch',
        token: duelState.config.p1.token,
        logs: allLogs
      })
    });
    
    const data = await response.json();
    
    if (data.ok) {
      localStorage.removeItem('duel_cache');
    }
  } catch (err) {
    console.error('Failed to send logs:', err);
  }
}

// Show finish modal
function showFinishModal(winner) {
  document.getElementById('result-p1-name').textContent = duelState.config.p1.siswa.nama;
  document.getElementById('result-p1-score').textContent = duelState.p1.score;
  
  document.getElementById('result-p2-name').textContent = duelState.config.p2.siswa.nama;
  document.getElementById('result-p2-score').textContent = duelState.p2.score;
  
  // Highlight winner
  if (winner === 'P1') {
    document.querySelector('.result-card.p1').classList.add('winner');
    document.getElementById('winner-text').textContent = `🏆 ${duelState.config.p1.siswa.nama} MENANG!`;
  } else if (winner === 'P2') {
    document.querySelector('.result-card.p2').classList.add('winner');
    document.getElementById('winner-text').textContent = `🏆 ${duelState.config.p2.siswa.nama} MENANG!`;
  } else {
    document.getElementById('winner-text').textContent = '🤝 SERI!';
  }
  
  // Setup rematch buttons
  setupRematchOptions();
  
  document.getElementById('finish-modal').classList.add('show');
}

// Setup rematch options
function setupRematchOptions() {
  const currentMode = duelState.config.mode;
  const currentParam = duelState.config.param;
  
  // Rematch same mode button
  document.getElementById('rematch-same').addEventListener('click', () => {
    rematchDuel(currentMode, currentParam);
  });
  
  // Mode switch options
  const modeOptionsContainer = document.getElementById('mode-options');
  const modeSwitchLabel = document.getElementById('mode-switch-label');
  
  if (currentMode === 'time') {
    // Currently time mode, offer target mode
    modeSwitchLabel.textContent = '🎯 Atau ganti ke Mode Duel Soal:';
    modeOptionsContainer.innerHTML = `
      <button class="mode-option-btn" onclick="rematchDuel('target', 10)">10 Soal</button>
      <button class="mode-option-btn" onclick="rematchDuel('target', 15)">15 Soal</button>
      <button class="mode-option-btn" onclick="rematchDuel('target', 20)">20 Soal</button>
      <button class="mode-option-btn" onclick="rematchDuel('target', 25)">25 Soal</button>
      <button class="mode-option-btn" onclick="rematchDuel('target', 30)">30 Soal</button>
    `;
  } else {
    // Currently target mode, offer time mode
    modeSwitchLabel.textContent = '⏱️ Atau ganti ke Mode Duel Waktu:';
    modeOptionsContainer.innerHTML = `
      <button class="mode-option-btn" onclick="rematchDuel('time', 120)">2 Menit</button>
      <button class="mode-option-btn" onclick="rematchDuel('time', 180)">3 Menit</button>
      <button class="mode-option-btn" onclick="rematchDuel('time', 300)">5 Menit</button>
      <button class="mode-option-btn" onclick="rematchDuel('time', 420)">7 Menit</button>
    `;
  }
}

// Rematch duel
function rematchDuel(mode, param) {
  // Reset game state
  duelState.p1.score = 0;
  duelState.p1.soalIndex = 0;
  duelState.p1.logs = [];
  duelState.p1.currentSoal = null;
  duelState.p1.state = null;
  duelState.p1.selectedOp = null;
  duelState.p1.valueType = 'num';
  duelState.p1.currentValue = 1;
  
  duelState.p2.score = 0;
  duelState.p2.soalIndex = 0;
  duelState.p2.logs = [];
  duelState.p2.currentSoal = null;
  duelState.p2.state = null;
  duelState.p2.selectedOp = null;
  duelState.p2.valueType = 'num';
  duelState.p2.currentValue = 1;
  
  duelState.finished = false;
  
  // Update config
  duelState.config.mode = mode;
  duelState.config.param = param;
  
  // Hide modal
  document.getElementById('finish-modal').classList.remove('show');
  
  // Reset UI
  document.getElementById('p1-score').textContent = '0';
  document.getElementById('p2-score').textContent = '0';
  document.getElementById('timer').classList.remove('warning');
  
  // Clear winner class
  document.querySelector('.result-card.p1').classList.remove('winner');
  document.querySelector('.result-card.p2').classList.remove('winner');
  
  // Start new duel
  startDuel();
}

// Init on load
init();
