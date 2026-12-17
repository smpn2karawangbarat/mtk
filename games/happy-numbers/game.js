/* GAME.JS - Happy Numbers Logic */

const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

let gameState = {
  token: '',
  siswaData: null,
  level: 1,
  soalKe: 1,
  currentSoal: null,
  startTime: null,
  levelStartTime: null,
  totalBintang: 0,
  refreshCount: 3,
  hintCount: 0,
  completedSteps: [],
  pelanggaranLog: []
};

async function init() {
  gameState.token = sessionStorage.getItem('game_token') || '';
  gameState.siswaData = JSON.parse(sessionStorage.getItem('game_siswa') || '{}');
  gameState.level = parseInt(sessionStorage.getItem('selected_level') || '1');
  
  if (!gameState.token) {
    window.location.href = '../auth.html?game=happy_numbers';
    return;
  }
  
  document.getElementById('student-name').textContent = `👤 ${gameState.siswaData.nama}`;
  document.getElementById('level-display').textContent = `Level ${gameState.level}`;
  
  setupEventListeners();
  setupAntiCheat();
  await startNewSoal();
}

function setupEventListeners() {
  document.getElementById('btn-happy').addEventListener('click', () => checkIdentifikasi(true));
  document.getElementById('btn-sad').addEventListener('click', () => checkIdentifikasi(false));
  document.getElementById('btn-happy-calc').addEventListener('click', () => checkHitung(true));
  document.getElementById('btn-sad-calc').addEventListener('click', () => checkHitung(false));
  document.getElementById('check-step-btn').addEventListener('click', checkStep);
  document.getElementById('refresh-btn').addEventListener('click', refreshSoal);
  document.getElementById('hint-btn').addEventListener('click', showHint);
  document.getElementById('tunda-btn').addEventListener('click', tundaGame);
  document.getElementById('exit-btn').addEventListener('click', exitGame);
}

function setupAntiCheat() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) logPelanggaran('TAB_SWITCH');
  });
  document.addEventListener('contextmenu', (e) => { e.preventDefault(); logPelanggaran('RIGHT_CLICK'); });
  document.addEventListener('copy', (e) => { e.preventDefault(); logPelanggaran('COPY'); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key === 'I') ||
        (e.ctrlKey && e.shiftKey && e.key === 'J') || (e.ctrlKey && e.key === 'U')) {
      e.preventDefault();
      logPelanggaran('DEVTOOLS_ATTEMPT');
    }
  });
}

function logPelanggaran(jenis) {
  gameState.pelanggaranLog.push({ jenis: jenis, waktu: new Date().toISOString() });
}

async function startNewSoal() {
  gameState.startTime = Date.now();
  if (gameState.soalKe === 1) gameState.levelStartTime = Date.now();
  
  gameState.currentSoal = generateSoal(gameState.level, gameState.soalKe);
  gameState.completedSteps = [];
  gameState.refreshCount = 3;
  gameState.hintCount = 0;
  
  updateUI();
  startTimer();
}

function updateUI() {
  document.getElementById('bilangan-display').textContent = gameState.currentSoal.bilangan;
  document.getElementById('soal-display').textContent = `Soal ${gameState.soalKe}/10`;
  document.getElementById('refresh-count').textContent = gameState.refreshCount;
  
  const isIdentifikasi = gameState.currentSoal.jenisLevel === 'identifikasi';
  document.getElementById('identifikasi-panel').style.display = isIdentifikasi ? 'block' : 'none';
  document.getElementById('hitung-panel').style.display = isIdentifikasi ? 'none' : 'block';
  
  document.getElementById('instruction').textContent = isIdentifikasi
    ? 'Tekan tombol 😊 Happy atau 😢 Sad'
    : 'Hitung kuadrat setiap digit hingga mencapai 1 atau menemukan siklus';
  
  if (!isIdentifikasi) {
    renderCalculationInput();
  }
}

function renderCalculationInput() {
  const bilangan = gameState.currentSoal.bilangan;
  const digits = bilangan.toString().split('');
  const calcRow = document.getElementById('calculation-row');
  
  calcRow.innerHTML = '';
  
  digits.forEach((d, idx) => {
    if (idx > 0) calcRow.innerHTML += ' + ';
    calcRow.innerHTML += `${d}² = <input type="number" class="digit-input" id="sq-${idx}" data-digit="${d}" min="0" max="81" /> `;
  });
  
  calcRow.innerHTML += ' = <input type="number" class="digit-input" id="sum-input" min="0" />';
  
  document.getElementById('current-step').textContent = gameState.completedSteps.length + 1;
}

function checkStep() {
  const bilangan = gameState.completedSteps.length === 0 
    ? gameState.currentSoal.bilangan 
    : gameState.completedSteps[gameState.completedSteps.length - 1].sum;
  
  const digits = bilangan.toString().split('').map(d => parseInt(d));
  const expectedSquares = digits.map(d => d * d);
  const expectedSum = expectedSquares.reduce((a, b) => a + b, 0);
  
  let allCorrect = true;
  digits.forEach((d, idx) => {
    const input = document.getElementById(`sq-${idx}`);
    const userValue = parseInt(input.value || '0');
    if (userValue !== d * d) allCorrect = false;
  });
  
  const sumInput = document.getElementById('sum-input');
  const userSum = parseInt(sumInput.value || '0');
  if (userSum !== expectedSum) allCorrect = false;
  
  if (!allCorrect) {
    showToast('Jawaban tidak tepat! Periksa kembali.');
    document.getElementById('calculation-row').classList.add('shake');
    setTimeout(() => document.getElementById('calculation-row').classList.remove('shake'), 300);
    return;
  }
  
  showToast('✓ Langkah benar!');
  gameState.completedSteps.push({ bilangan: bilangan, sum: expectedSum });
  
  if (expectedSum === 1) {
    showToast('🎉 Mencapai 1! Tekan tombol 😊 Happy');
  } else if (gameState.completedSteps.some((s, i) => i < gameState.completedSteps.length - 1 && s.sum === expectedSum)) {
    showToast('🔄 Siklus terdeteksi! Tekan tombol 😢 Sad');
  }
  
  renderCompletedSteps();
  renderCalculationInput();
}

function renderCompletedSteps() {
  const container = document.getElementById('steps-container');
  container.innerHTML = gameState.completedSteps.map((step, idx) => {
    return `
      <div class="step-card completed">
        <div class="step-title">Langkah ${idx + 1}:</div>
        <div>${step.bilangan} → ${step.sum}</div>
      </div>
    `;
  }).join('');
  container.scrollTop = container.scrollHeight;
}

function checkIdentifikasi(userAnswer) {
  const isCorrect = userAnswer === gameState.currentSoal.isHappy;
  
  if (isCorrect) {
    finishSoal(true);
  } else {
    showToast('❌ Jawaban salah!');
  }
}

function checkHitung(userAnswer) {
  const isCorrect = userAnswer === gameState.currentSoal.isHappy;
  
  if (isCorrect) {
    finishSoal(true);
  } else {
    showToast('❌ Jawaban salah!');
  }
}

async function finishSoal(isCorrect) {
  if (!isCorrect) return;
  
  const duration = Math.floor((Date.now() - gameState.startTime) / 1000);
  const bintang = calculateStars(duration, gameState.completedSteps.length);
  gameState.totalBintang += bintang;
  
  showResultModal(bintang);
  await logSoalActivity(bintang, duration);
  
  setTimeout(() => {
    hideResultModal();
    if (gameState.soalKe >= 10) {
      finishLevel();
    } else {
      gameState.soalKe++;
      startNewSoal();
    }
  }, 2000);
}

function calculateStars(waktu, langkah) {
  const targetWaktu = gameState.currentSoal.targetWaktu;
  let stars = 4;
  
  if (waktu > targetWaktu * 1.5) stars--;
  if (waktu > targetWaktu * 2) stars--;
  if (langkah > gameState.currentSoal.langkahOptimal + 2) stars--;
  
  return Math.max(1, Math.min(4, stars));
}

function showResultModal(bintang) {
  const modal = document.getElementById('result-modal');
  const icon = document.getElementById('result-icon');
  const stars = document.getElementById('result-stars');
  
  if (bintang === 4) {
    icon.textContent = '🤩';
    stars.textContent = '⭐⭐⭐⭐';
  } else if (bintang === 3) {
    icon.textContent = '😊';
    stars.textContent = '⭐⭐⭐';
  } else if (bintang === 2) {
    icon.textContent = '🙂';
    stars.textContent = '⭐⭐';
  } else {
    icon.textContent = '😐';
    stars.textContent = '⭐';
  }
  
  modal.classList.add('show');
}

function hideResultModal() {
  document.getElementById('result-modal').classList.remove('show');
}

async function finishLevel() {
  const modal = document.getElementById('level-modal');
  const title = document.getElementById('level-title');
  const total = document.getElementById('level-total');
  const note = document.getElementById('level-note');
  const nextBtn = document.getElementById('level-next-btn');
  const menuBtn = document.getElementById('level-menu-btn');
  
  title.textContent = `Level ${gameState.level} Selesai!`;
  total.textContent = `Total Bintang: ${gameState.totalBintang}/40 ⭐`;
  
  if (gameState.level < 5) {
    note.textContent = 'Lanjut ke level berikutnya atau kembali ke menu.';
    nextBtn.textContent = `Lanjut ke Level ${gameState.level + 1} →`;
    nextBtn.style.display = 'inline-block';
    nextBtn.onclick = () => {
      sessionStorage.setItem('selected_level', gameState.level + 1);
      window.location.reload();
    };
  } else {
    note.textContent = '🎉 Selamat! Anda telah menyelesaikan semua level!';
    nextBtn.style.display = 'none';
  }
  
  menuBtn.onclick = () => window.location.href = 'level-select.html';
  modal.classList.add('show');
}

async function logSoalActivity(bintang, durasi) {
  try {
    await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'log_game_activity',
        token: gameState.token,
        entries: [{
          Game_ID: 'happy_numbers',
          Mode: 'SINGLE',
          Level: gameState.level,
          Soal_Ke: gameState.soalKe,
          Jawaban: gameState.currentSoal.isHappy ? 'HAPPY' : 'SAD',
          Status: 'SELESAI',
          Durasi_Detik: durasi,
          Bintang: bintang,
          Detail_JSON: JSON.stringify({
            bilangan: gameState.currentSoal.bilangan,
            jenis_level: gameState.currentSoal.jenisLevel,
            is_happy: gameState.currentSoal.isHappy,
            steps: gameState.completedSteps,
            refresh_used: 3 - gameState.refreshCount,
            hint_used: gameState.hintCount
          }),
          NIPD_Lawan: '-',
          Winner: '-'
        }],
        log_pelanggaran: JSON.stringify(gameState.pelanggaranLog)
      })
    });
  } catch (err) {
    console.error('Error logging:', err);
  }
}

async function refreshSoal() {
  if (gameState.refreshCount <= 0) {
    showToast('Refresh sudah habis!');
    return;
  }
  if (gameState.hintCount >= 3) {
    showToast('Hint ke-3+ memotong jatah refresh!');
    return;
  }
  if (!confirm('Refresh soal? Progres akan hilang.')) return;
  
  gameState.refreshCount--;
  gameState.completedSteps = [];
  gameState.currentSoal = generateSoal(gameState.level, gameState.soalKe);
  updateUI();
  showToast('Soal di-refresh!');
}

function showHint() {
  gameState.hintCount++;
  const panel = document.getElementById('hint-panel');
  const content = document.getElementById('hint-content');
  content.textContent = gameState.currentSoal.hint;
  panel.style.display = 'block';
  if (gameState.hintCount >= 3) showToast('⚠️ Hint ke-3+ akan memotong jatah refresh!');
  setTimeout(() => panel.style.display = 'none', 10000);
}

async function tundaGame() {
  if (!confirm('Tunda permainan?')) return;
  try {
    await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'save_resume_state',
        token: gameState.token,
        game_id: 'happy_numbers',
        resume_state: { level: gameState.level, soal_ke: gameState.soalKe, total_bintang: gameState.totalBintang }
      })
    });
    showToast('Progres disimpan!');
    setTimeout(() => window.location.href = 'level-select.html', 1000);
  } catch (err) {
    showToast('Gagal menyimpan!');
  }
}

function exitGame() {
  if (confirm('Keluar?')) window.location.href = 'level-select.html';
}

let timerInterval = null;
function startTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - gameState.startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    document.getElementById('timer').textContent = 
      `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, 1000);
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

document.addEventListener('DOMContentLoaded', init);
