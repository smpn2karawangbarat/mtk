/* ========================================
   GAME.JS - Game Logic Kaprekar
   ======================================== */

// API URL
const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

// Game State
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
  currentBilangan: null,
  pelanggaranLog: []
};

// Init
async function init() {
  // Load session
  gameState.token = sessionStorage.getItem('game_token') || '';
  gameState.siswaData = JSON.parse(sessionStorage.getItem('game_siswa') || '{}');
  gameState.level = parseInt(sessionStorage.getItem('selected_level') || '1');
  
  if (!gameState.token) {
    window.location.href = '../auth.html?game=kaprekar';
    return;
  }
  
  // Update UI
  document.getElementById('student-name').textContent = `👤 ${gameState.siswaData.nama}`;
  document.getElementById('level-display').textContent = `Level ${gameState.level}`;
  
  // Setup event listeners
  setupEventListeners();
  
  // Anti-cheat
  setupAntiCheat();
  
  // Start game
  await startNewSoal();
}

// Setup event listeners
function setupEventListeners() {
  document.getElementById('check-btn').addEventListener('click', checkStep);
  document.getElementById('auto-sort-btn').addEventListener('click', autoSort);
  document.getElementById('refresh-btn').addEventListener('click', refreshSoal);
  document.getElementById('hint-btn').addEventListener('click', showHint);
  document.getElementById('tunda-btn').addEventListener('click', tundaGame);
  document.getElementById('exit-btn').addEventListener('click', exitGame);
  
  // Input validation
  ['desc-input', 'asc-input', 'hasil-input'].forEach(id => {
    const input = document.getElementById(id);
    input.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/[^0-9]/g, '');
    });
  });
  
  // Enter key
  document.getElementById('hasil-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') checkStep();
  });
}

// Setup anti-cheat
function setupAntiCheat() {
  // Detect tab switch
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      logPelanggaran('TAB_SWITCH');
    }
  });
  
  // Block context menu
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    logPelanggaran('RIGHT_CLICK');
  });
  
  // Block copy
  document.addEventListener('copy', (e) => {
    e.preventDefault();
    logPelanggaran('COPY');
  });
  
  // Block DevTools shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F12' || 
        (e.ctrlKey && e.shiftKey && e.key === 'I') ||
        (e.ctrlKey && e.shiftKey && e.key === 'J') ||
        (e.ctrlKey && e.key === 'U')) {
      e.preventDefault();
      logPelanggaran('DEVTOOLS_ATTEMPT');
    }
  });
}

function logPelanggaran(jenis) {
  gameState.pelanggaranLog.push({
    jenis: jenis,
    waktu: new Date().toISOString()
  });
}

// Start new soal
async function startNewSoal() {
  gameState.startTime = Date.now();
  if (gameState.soalKe === 1) {
    gameState.levelStartTime = Date.now();
  }
  
  // Generate soal
  gameState.currentSoal = generateSoal(gameState.level, gameState.soalKe);
  gameState.currentBilangan = gameState.currentSoal.bilangan;
  gameState.completedSteps = [];
  gameState.refreshCount = 3;
  gameState.hintCount = 0;
  
  // Update UI
  updateUI();
  clearInputs();
  
  // Start timer
  startTimer();
}

// Update UI
function updateUI() {
  document.getElementById('bilangan-display').textContent = 
    gameState.currentBilangan.toString().padStart(gameState.currentSoal.jenisBilangan, '0');
  document.getElementById('target-display').textContent = gameState.currentSoal.konstanta;
  document.getElementById('soal-display').textContent = `Soal ${gameState.soalKe}/10`;
  document.getElementById('refresh-count').textContent = gameState.refreshCount;
  document.getElementById('current-step').textContent = gameState.completedSteps.length + 1;
  
  // Update steps container
  renderCompletedSteps();
}

// Render completed steps
function renderCompletedSteps() {
  const container = document.getElementById('steps-container');
  container.innerHTML = '';
  
  gameState.completedSteps.forEach((step, idx) => {
    const stepCard = document.createElement('div');
    stepCard.className = 'step-card completed';
    stepCard.innerHTML = `
      <div class="step-title">Langkah ${idx + 1}:</div>
      <div class="input-row">
        <label>Urutan Menurun:</label>
        <input type="text" class="number-input success" value="${step.desc}" readonly>
      </div>
      <div class="input-row">
        <label>Urutan Menaik:</label>
        <input type="text" class="number-input success" value="${step.asc}" readonly>
      </div>
      <div class="input-row">
        <label>Hasil:</label>
        <input type="text" class="number-input success" value="${step.hasil}" readonly>
      </div>
    `;
    container.appendChild(stepCard);
  });
  
  // Scroll to bottom
  container.scrollTop = container.scrollHeight;
}

// Clear inputs
function clearInputs() {
  document.getElementById('desc-input').value = '';
  document.getElementById('asc-input').value = '';
  document.getElementById('hasil-input').value = '';
  
  ['desc-input', 'asc-input', 'hasil-input'].forEach(id => {
    document.getElementById(id).classList.remove('error', 'success');
  });
}

// Auto sort
function autoSort() {
  const bilangan = gameState.currentBilangan;
  const str = bilangan.toString().padStart(gameState.currentSoal.jenisBilangan, '0');
  
  const desc = str.split('').sort((a, b) => b - a).join('');
  const asc = str.split('').sort((a, b) => a - b).join('');
  
  document.getElementById('desc-input').value = desc;
  document.getElementById('asc-input').value = asc;
  
  showToast('Angka otomatis diurutkan!');
}

// Check step
function checkStep() {
  const descInput = document.getElementById('desc-input').value.trim();
  const ascInput = document.getElementById('asc-input').value.trim();
  const hasilInput = document.getElementById('hasil-input').value.trim();
  
  // Validation
  if (!descInput || !ascInput || !hasilInput) {
    showToast('Lengkapi semua input terlebih dahulu!');
    return;
  }
  
  const bilangan = gameState.currentBilangan;
  const str = bilangan.toString().padStart(gameState.currentSoal.jenisBilangan, '0');
  
  // Expected values
  const expectedDesc = parseInt(str.split('').sort((a, b) => b - a).join(''));
  const expectedAsc = parseInt(str.split('').sort((a, b) => a - b).join(''));
  const expectedHasil = expectedDesc - expectedAsc;
  
  const userDesc = parseInt(descInput);
  const userAsc = parseInt(ascInput);
  const userHasil = parseInt(hasilInput);
  
  // Check correctness
  if (userDesc !== expectedDesc || userAsc !== expectedAsc || userHasil !== expectedHasil) {
    showError();
    return;
  }
  
  // Correct!
  showSuccess();
  
  // Save step
  gameState.completedSteps.push({
    desc: descInput,
    asc: ascInput,
    hasil: hasilInput
  });
  
  // Update current bilangan
  gameState.currentBilangan = userHasil;
  
  // Check if reached target
  if (userHasil === gameState.currentSoal.konstanta) {
    setTimeout(() => finishSoal(), 1000);
  } else {
    setTimeout(() => {
      updateUI();
      clearInputs();
    }, 500);
  }
}

// Show error
function showError() {
  ['desc-input', 'asc-input', 'hasil-input'].forEach(id => {
    document.getElementById(id).classList.add('error');
  });
  
  document.querySelector('.step-card').classList.add('shake');
  setTimeout(() => {
    document.querySelector('.step-card').classList.remove('shake');
  }, 300);
  
  showToast('Jawaban tidak tepat! Periksa kembali.');
}

// Show success
function showSuccess() {
  ['desc-input', 'asc-input', 'hasil-input'].forEach(id => {
    document.getElementById(id).classList.add('success');
  });
  
  document.querySelector('.step-card').classList.add('pulse');
  setTimeout(() => {
    document.querySelector('.step-card').classList.remove('pulse');
  }, 500);
  
  showToast('✓ Langkah benar!');
}

// Finish soal
async function finishSoal() {
  const duration = Math.floor((Date.now() - gameState.startTime) / 1000);
  const jumlahLangkah = gameState.completedSteps.length;
  
  // Calculate stars
  const bintang = calculateStars(jumlahLangkah, duration);
  gameState.totalBintang += bintang;
  
  // Show result modal
  showResultModal(bintang);
  
  // Log to server
  await logSoalActivity(bintang, duration, jumlahLangkah);
  
  // Next soal or finish level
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

// Calculate stars
function calculateStars(langkah, waktu) {
  const optimal = gameState.currentSoal.langkahOptimal;
  const targetWaktu = gameState.currentSoal.targetWaktu;
  
  let stars = 4;
  
  // Langkah penalty
  if (langkah > optimal) stars--;
  if (langkah > optimal + 1) stars--;
  
  // Time penalty
  if (waktu > targetWaktu * 1.5) stars--;
  if (waktu > targetWaktu * 2) stars--;
  
  return Math.max(1, Math.min(4, stars));
}

// Show result modal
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

// Finish level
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
    note.textContent = '🎉 Selamat! Anda telah menyelesaikan semua level. Semua level kini terbuka untuk mode bebas pilih level!';
    nextBtn.style.display = 'none';
  }
  
  menuBtn.onclick = () => {
    window.location.href = 'level-select.html';
  };
  
  modal.classList.add('show');
}

// Log soal activity
async function logSoalActivity(bintang, durasi, langkah) {
  try {
    await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'log_game_activity',
        token: gameState.token,
        entries: [{
          Game_ID: 'kaprekar',
          Mode: 'SINGLE',
          Level: gameState.level,
          Soal_Ke: gameState.soalKe,
          Jawaban: gameState.currentSoal.konstanta.toString(),
          Status: 'SELESAI',
          Durasi_Detik: durasi,
          Bintang: bintang,
          Detail_JSON: JSON.stringify({
            bilangan_awal: gameState.currentSoal.bilangan,
            langkah_diambil: langkah,
            langkah_optimal: gameState.currentSoal.langkahOptimal,
            konstanta: gameState.currentSoal.konstanta,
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

// Refresh soal
async function refreshSoal() {
  if (gameState.refreshCount <= 0) {
    showToast('Refresh sudah habis untuk soal ini!');
    return;
  }
  
  if (gameState.hintCount >= 3) {
    showToast('Hint ke-3+ memotong jatah refresh!');
    return;
  }
  
  if (!confirm('Refresh soal? Progres saat ini akan hilang.')) {
    return;
  }
  
  gameState.refreshCount--;
  gameState.completedSteps = [];
  gameState.currentSoal = generateSoal(gameState.level, gameState.soalKe);
  gameState.currentBilangan = gameState.currentSoal.bilangan;
  updateUI();
  clearInputs();
  showToast('Soal di-refresh!');
}

// Show hint
function showHint() {
  gameState.hintCount++;
  
  const panel = document.getElementById('hint-panel');
  const content = document.getElementById('hint-content');
  
  content.textContent = gameState.currentSoal.hint;
  panel.style.display = 'block';
  
  if (gameState.hintCount >= 3) {
    showToast('⚠️ Hint ke-3+ akan memotong jatah refresh!');
  }
  
  setTimeout(() => {
    panel.style.display = 'none';
  }, 10000);
}

// Tunda game
async function tundaGame() {
  if (!confirm('Tunda permainan? Progres akan disimpan.')) {
    return;
  }
  
  try {
    await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'save_resume_state',
        token: gameState.token,
        game_id: 'kaprekar',
        resume_state: {
          level: gameState.level,
          soal_ke: gameState.soalKe,
          total_bintang: gameState.totalBintang,
          current_soal: gameState.currentSoal,
          completed_steps: gameState.completedSteps,
          current_bilangan: gameState.currentBilangan,
          refresh_count: gameState.refreshCount,
          hint_count: gameState.hintCount
        }
      })
    });
    
    showToast('Progres disimpan!');
    setTimeout(() => {
      window.location.href = 'level-select.html';
    }, 1000);
  } catch (err) {
    console.error('Error saving:', err);
    showToast('Gagal menyimpan progres!');
  }
}

// Exit game
function exitGame() {
  if (confirm('Keluar dari permainan? Progres tidak akan disimpan.')) {
    window.location.href = 'level-select.html';
  }
}

// Timer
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

// Show toast
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Init on load
document.addEventListener('DOMContentLoaded', init);
