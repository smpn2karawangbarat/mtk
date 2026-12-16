/* ========================================
   GAME.JS - Logika Utama Game
   ======================================== */

// API URL
const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

// Game state
let gameState = {
  token: '',
  sessionId: '',
  siswa: {},
  gameId: 'timbangan_aljabar',
  level: 1,
  soalKe: 1,
  currentSoal: null,
  currentState: null,
  history: [],
  stepCount: 0,
  startTime: 0,
  hintUsed: 0,
  refreshCount: 0,
  maxRefresh: 3,
  violations: [],
  selectedOp: '+',
  currentValue: 1,
  isX: false,
  solved: false,
  logPromise: null,
  popupTimer: null,
  saveResult: null,
  bintangSoal: [{}, {}, {}, {}, {}] // bintang terbaik tiap soal per level
};

// Audio context
let audioCtx = null;
let soundEnabled = true;

// Init
function init() {
  // Load session
  gameState.token = sessionStorage.getItem('game_token') || '';
  gameState.sessionId = sessionStorage.getItem('game_session_id') || '';
  gameState.siswa = JSON.parse(sessionStorage.getItem('game_siswa') || '{}');
  gameState.gameId = sessionStorage.getItem('game_id') || 'timbangan_aljabar';
  
  if (!gameState.token) {
    window.location.href = '../auth.html?game=' + gameState.gameId;
    return;
  }
  
  // Setup UI
  document.getElementById('student-name').textContent = `👤 ${gameState.siswa.nama} (${gameState.siswa.kelas})`;
  
  // Setup event listeners
  setupEventListeners();
  
  // Setup anti-cheat
  setupAntiCheat();
  
  // Timer cukup dibuat sekali
  updateTimer();
  
  // Load progress dari server, lalu start soal
  loadProgressAndStart();
}

// Load progress from server and start soal
async function loadProgressAndStart() {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'get_game_progress',
        token: gameState.token,
        game_id: gameState.gameId
      })
    });
    
    const data = await response.json();
    
    if (data.ok && data.progress) {
      const progress = data.progress;
      gameState.bintangSoal = progress.soal_per_level;
      
      // Load selected level from session (dari level-select)
      const selectedLevel = parseInt(sessionStorage.getItem('selected_level') || '1');
      
      // Prioritas: Jika ada resume_state untuk level ini, gunakan itu
      if (progress.resume_state && progress.resume_state.level === selectedLevel) {
        gameState.level = progress.resume_state.level;
        gameState.soalKe = progress.resume_state.soal_ke;
      } else if (selectedLevel >= 1 && selectedLevel <= 5) {
        gameState.level = selectedLevel;
        
        // Cari soal berikutnya yang belum dikerjakan di level ini
        const levelIdx = selectedLevel - 1;
        const soalMap = progress.soal_per_level[levelIdx] || {};
        
        // Semua level tamat (mode ulang): mulai dari No. 1
        const allDone = progress.level_selesai.every(Boolean);
        let nextSoal = 1;
        for (let s = 1; !allDone && s <= 10; s++) {
          if (soalMap[s] === undefined) {
            nextSoal = s;
            break;
          }
        }
        
        gameState.soalKe = nextSoal;
      }
    }
  } catch (err) {
    console.error('Error loading progress:', err);
    // Fallback: gunakan selected_level dari session
    gameState.level = parseInt(sessionStorage.getItem('selected_level') || '1');
    gameState.soalKe = 1;
  }
  
  // Start first soal
  startSoal();
}
// Setup event listeners
function setupEventListeners() {
  // Operation buttons
  document.querySelectorAll('.op-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.op-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      gameState.selectedOp = this.dataset.op;
      playSound(440, 50);
    });
  });
  
  // Value stepper
  document.getElementById('value-down').addEventListener('click', () => {
    // Rentang: -10 sampai +10 (lewati 0)
    if (gameState.currentValue > -10) {
      gameState.currentValue--;
      if (gameState.currentValue === 0) gameState.currentValue = -1; // Skip 0
      updateValueDisplay();
      playSound(392, 30);
    }
  });
  
  document.getElementById('value-up').addEventListener('click', () => {
    // Rentang: -10 sampai +10 (lewati 0)
    if (gameState.currentValue < 10) {
      gameState.currentValue++;
      if (gameState.currentValue === 0) gameState.currentValue = 1; // Skip 0
      updateValueDisplay();
      playSound(523, 30);
    }
  });
  
  // Toggle X/angka untuk + dan -
  document.getElementById('value-type').addEventListener('click', () => {
    if (gameState.selectedOp === '+' || gameState.selectedOp === '-') {
      gameState.isX = !gameState.isX;
      updateValueDisplay();
      playSound(659, 50);
    }
  });
  
  // Apply button
  document.getElementById('apply-btn').addEventListener('click', applyOperationHandler);
  
  // Control buttons
  document.getElementById('undo-btn').addEventListener('click', undoStep);
  document.getElementById('refresh-btn').addEventListener('click', refreshSoal);
  document.getElementById('hint-btn').addEventListener('click', showHint);
  document.getElementById('tunda-btn').addEventListener('click', tundaSoal);
  
  // Exit button
  document.getElementById('exit-btn').addEventListener('click', async () => {
    if (confirm('Yakin ingin keluar? Sesi login akan dihapus.')) {
      await gameState.logPromise; // jangan putus penyimpanan nilai
      // Hapus sessionStorage dan kembali ke game hub
      sessionStorage.removeItem('game_token');
      sessionStorage.removeItem('game_session_id');
      sessionStorage.removeItem('game_siswa');
      sessionStorage.removeItem('game_id');
      sessionStorage.removeItem('selected_level');
      window.location.href = '../index.html';
    }
  });
  
  // Next button in modal
  document.getElementById('next-btn').addEventListener('click', nextSoal);
  
  document.getElementById('level-next-btn').addEventListener('click', startNextLevel);
  document.getElementById('level-menu-btn').addEventListener('click', () => {
    window.location.href = 'level-select.html';
  });
  
  // Tap di mana saja menutup popup perayaan
  document.getElementById('result-modal').addEventListener('click', closePopup);
}

// Update value display
function updateValueDisplay() {
  const display = document.getElementById('value-display');
  const type = document.getElementById('value-type');
  
  if (gameState.isX && (gameState.selectedOp === '+' || gameState.selectedOp === '-')) {
    // Format standar: -x atau x (bukan -1x atau 1x)
    if (gameState.currentValue === 1) {
      display.textContent = 'x';
    } else if (gameState.currentValue === -1) {
      display.textContent = '-x';
    } else {
      display.textContent = gameState.currentValue + 'x';
    }
    type.textContent = 'variabel';
  } else {
    display.textContent = gameState.currentValue;
    type.textContent = 'angka';
    gameState.isX = false;
  }
}

// Start soal
function startSoal(isRefresh) {
  // Generate soal dengan seed unik (level + soalKe akan dikombinasi dengan timestamp di generator)
  gameState.currentSoal = generateUniqueSoal();
  gameState.currentState = {
    kiri: JSON.parse(JSON.stringify(gameState.currentSoal.kiri)),
    kanan: JSON.parse(JSON.stringify(gameState.currentSoal.kanan)),
    x: gameState.currentSoal.x
  };
  
  // Reset state
  gameState.history = [{
    state: JSON.parse(JSON.stringify(gameState.currentState)),
    description: 'Mulai: ' + gameState.currentSoal.soal
  }];
  gameState.stepCount = 0;
  gameState.startTime = Date.now();
  gameState.hintUsed = 0;
  // Kuota refresh hanya direset saat pindah soal
  if (!isRefresh) gameState.refreshCount = 0;
  gameState.violations = [];
  gameState.logPromise = null;
  setSolved(false);
  
  // Update UI
  updateUI();
}

// Update UI
function updateUI() {
  document.getElementById('level-display').textContent = `Level ${gameState.level}`;
  document.getElementById('soal-display').textContent = `Soal ${gameState.soalKe}/10`;
  
  // Display soal awal dengan HTML untuk pecahan
  const soalDisplay = document.getElementById('equation-display');
  soalDisplay.innerHTML = gameState.currentSoal.soal;
  
  // Tampilkan persamaan hasil langkah terakhir dengan highlight biru
  const stepRow = document.getElementById('step-row');
  if (gameState.history.length > 1) {
    const leftHTML = termsToHTML(gameState.currentState.kiri.terms);
    const rightHTML = termsToHTML(gameState.currentState.kanan.terms);
    stepRow.innerHTML = `<span class="step-eq">${leftHTML} = ${rightHTML}</span>`;
    stepRow.style.display = 'block';
  } else {
    stepRow.style.display = 'none';
  }
  
  updateTimbangan(gameState.currentState);
  updateHistory();
  updateUndoButton();
}

// Update history
function updateHistory() {
  const historyList = document.getElementById('history-list');
  historyList.innerHTML = '';
  
  gameState.history.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `${idx + 1}. ${item.description}`;
    historyList.appendChild(div);
  });
  
  historyList.scrollTop = historyList.scrollHeight;
}

// Buat soal yang belum pernah muncul (riwayat disimpan di perangkat ini)
function generateUniqueSoal() {
  const key = `ta_soal_${gameState.siswa.nipd}_${gameState.level}`;
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}
  
  let soal = generateSoal(gameState.level, gameState.soalKe);
  for (let i = 0; i < 200 && seen.includes(soal.soal); i++) {
    soal = generateSoal(gameState.level, gameState.soalKe);
  }
  
  seen = seen.filter(s => s !== soal.soal).concat(soal.soal).slice(-80);
  try { localStorage.setItem(key, JSON.stringify(seen)); } catch (e) {}
  return soal;
}

// Hasil langkah terakhir di bawah kotak soal
function updateStepRow() {
  const row = document.getElementById('step-row');
  const n = gameState.history.length - 1;
  row.hidden = n < 1;
  if (n < 1) return;
  
  const [aksi, hasil] = gameState.history[n].description.split(', menghasilkan: ');
  row.innerHTML = `<span class="step-label">Hasil Langkah ${n}: ${aksi}:</span> <span class="step-eq">${hasil.replace(/<\/?code>/g, '')}</span>`;
}

// Setelah x ditemukan: kunci operasi dan tampilkan tombol Lanjut
function setSolved(solved) {
  gameState.solved = solved;
  ['apply-btn', 'refresh-btn', 'hint-btn'].forEach(id => {
    document.getElementById(id).disabled = solved;
  });
  document.getElementById('next-btn').hidden = !solved;
  if (solved) document.getElementById('undo-btn').disabled = true;
}

function closePopup() {
  clearTimeout(gameState.popupTimer);
  document.getElementById('result-modal').classList.remove('show');
}

// Update undo button
function updateUndoButton() {
  const undoBtn = document.getElementById('undo-btn');
  undoBtn.disabled = gameState.history.length <= 1;
}

// Apply operation
function applyOperationHandler() {
  const op = gameState.selectedOp;
  const value = gameState.currentValue;
  const isX = gameState.isX;
  
  // Validate
  if ((op === '×' || op === '÷') && isX) {
    showToast('Tidak bisa × atau ÷ dengan variabel x');
    return;
  }
  
  if (op === '÷' && value === 0) {
    showToast('Tidak bisa bagi dengan 0');
    return;
  }
  
  // Apply operation using generator function
  const newState = applyOperation(gameState.currentState, op, value, isX);
  
  if (!newState) {
    showToast('Operasi tidak valid');
    return;
  }
  
  // Check for step merging
  const lastHistory = gameState.history[gameState.history.length - 1];
  const canMerge = gameState.history.length > 1 && 
                   lastHistory.op === op && 
                   lastHistory.isX === isX;
  
  if (canMerge) {
    // Merge step
    lastHistory.value = (op === '+' || op === '-') ? lastHistory.value + value : lastHistory.value * value;
    lastHistory.state = JSON.parse(JSON.stringify(newState));
    lastHistory.description = formatStepDescription(op, lastHistory.value, isX, newState);
  } else {
    // New step
    gameState.stepCount++;
    gameState.history.push({
      state: JSON.parse(JSON.stringify(newState)),
      description: formatStepDescription(op, value, isX, newState),
      op: op,
      value: value,
      isX: isX
    });
  }
  
  gameState.currentState = newState;
  
  updateUI();
  playSound(523, 100);
  
  // Check if solved
  if (isSolved(newState)) {
    checkAnswer();
  }
}

// Format step description
function formatStepDescription(op, value, isX, newState) {
  const opName = { '+': 'Tambah', '-': 'Kurang', '×': 'Kali', '÷': 'Bagi' }[op];
  const val = isX ? termsToString([{ coef: value, var: 'x' }]) : value;
  const verb = { Tambah: 'ditambah', Kurang: 'dikurang', Kali: 'dikali', Bagi: 'dibagi' }[opName];
  const leftStr = termsToString(newState.kiri.terms);
  const rightStr = termsToString(newState.kanan.terms);
  return `Kedua ruas ${verb} ${val}, menghasilkan: <code>${leftStr} = ${rightStr}</code>`;
}

// Undo step
function undoStep() {
  if (gameState.history.length <= 1) return;
  
  gameState.history.pop();
  const last = gameState.history[gameState.history.length - 1];
  gameState.currentState = JSON.parse(JSON.stringify(last.state));
  gameState.stepCount = Math.max(0, gameState.stepCount - 1);
  
  updateUI();
  playSound(392, 100);
}

// Refresh soal
function refreshSoal() {
  if (gameState.refreshCount >= gameState.maxRefresh) {
    showToast('Refresh sudah habis (3×)');
    return;
  }
  
  if (!confirm('Refresh soal? Langkah akan direset.')) return;
  
  gameState.refreshCount++;
  showToast(`Refresh digunakan. Sisa ${gameState.maxRefresh - gameState.refreshCount}×`);
  
  startSoal(true);
  playSound(659, 150);
}

// Show hint
function showHint() {
  gameState.hintUsed++;
  
  const hint = getHint(gameState.currentState);
  
  if (gameState.hintUsed >= 3) {
    if (gameState.refreshCount >= gameState.maxRefresh) {
      showToast('Hint ke-3+ habis. Refresh habis. Selesaikan soal!');
    } else {
      gameState.refreshCount++;
      showToast(`Hint ke-${gameState.hintUsed}: ${hint} (Potong 1 refresh)`);
    }
  } else {
    showToast(`💡 Hint: ${hint}`);
  }
  
  playSound(784, 150);
}

// Tunda soal
async function tundaSoal() {
  // Soal sudah selesai: cukup tunggu nilai tersimpan, tanpa catatan TUNDA
  if (gameState.solved) {
    if (await gameState.logPromise) window.location.href = 'level-select.html';
    else showToast('Nilai belum tersimpan. Periksa koneksi.');
    return;
  }
  if (!confirm('Simpan progres dan kembali ke pilihan level?')) return;
  
  // Log progress dengan status TUNDA; tetap di arena jika gagal
  if (!(await logActivity('TUNDA', 0))) {
    showToast('Gagal menyimpan progres. Coba lagi.');
    return;
  }
  
  // Kembali ke level selection (sesi login tetap aktif)
  window.location.href = 'level-select.html';
}

// Check answer
async function checkAnswer() {
  const solved = isSolved(gameState.currentState);
  
  if (!solved) {
    showToast('Belum selesai! x harus sendirian di ruas kiri.');
    return;
  }
  
  const jawabanSiswa = gameState.currentState.kanan.terms[0].coef;
  const jawabanBenar = gameState.currentSoal.x;
  const benar = Math.abs(jawabanSiswa - jawabanBenar) < 0.001;
  
  const durasi = Math.floor((Date.now() - gameState.startTime) / 1000);
  
  // Hitung bintang
  let bintang = 0;
  const optimal = gameState.currentSoal.langkahOptimal;
  const targetWaktu = gameState.currentSoal.targetWaktu;
  const maxSteps = Math.max(optimal * 3, 10);
  
  if (benar) {
    if (gameState.stepCount <= optimal && durasi <= targetWaktu) {
      bintang = 4; // ⭐⭐⭐⭐
    } else if (gameState.stepCount <= optimal || (gameState.stepCount === optimal + 1 && durasi <= targetWaktu)) {
      bintang = 3; // ⭐⭐⭐
    } else if (gameState.stepCount <= optimal + 2) {
      bintang = 2; // ⭐⭐
    } else if (gameState.stepCount <= maxSteps && gameState.refreshCount < gameState.maxRefresh) {
      bintang = 1; // ⭐
    } else {
      bintang = 0; // Melebihi batas
    }
  }
  
  // Popup tampil dulu, pencatatan berjalan di belakang
  setSolved(true);
  showResultModal(benar, bintang, durasi, optimal);
  const terbaik = gameState.bintangSoal[gameState.level - 1];
  terbaik[gameState.soalKe] = Math.max(terbaik[gameState.soalKe] || 0, bintang);
  gameState.saveResult = () => logActivity(benar ? 'BENAR' : 'SALAH', bintang);
  gameState.logPromise = gameState.saveResult().then(ok => {
    if (!ok) showToast('Nilai belum tersimpan. Periksa koneksi.');
    return ok;
  });
  
  if (benar) {
    animateCelebration();
    playSound(1046, 300);
  } else {
    playSound(220, 300);
  }
}

// Log activity
async function logActivity(status, bintang) {
  const durasi = Math.floor((Date.now() - gameState.startTime) / 1000);
  
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'log_game_activity',
        token: gameState.token,
        game_session_id: gameState.sessionId,
        game_id: gameState.gameId,
        level: gameState.level,
        soal_ke: gameState.soalKe,
        soal: gameState.currentSoal.soal,
        jawaban_benar: gameState.currentSoal.x,
        jawaban_siswa: isSolved(gameState.currentState) ? gameState.currentState.kanan.terms[0].coef : 0,
        jumlah_langkah: gameState.stepCount,
        langkah_optimal: gameState.currentSoal.langkahOptimal,
        durasi_detik: durasi,
        hint_dipakai: gameState.hintUsed,
        status: status,
        bintang: bintang,
        log_pelanggaran: gameState.violations.join(', ')
      })
    });
    const data = await response.json();
    return data.ok === true;
  } catch (err) {
    console.error('Error logging activity:', err);
    return false;
  }
}

// Show result modal
function showResultModal(benar, bintang, durasi, optimal) {
  const modal = document.getElementById('result-modal');
  const icon = document.getElementById('result-icon');
  const stars = document.getElementById('result-stars');
  
  // PhET style: hanya emoji wajah ceria + bintang
  if (benar) {
    icon.textContent = '😊'; // Wajah ceria kartun
    stars.textContent = '⭐'.repeat(bintang) + '☆'.repeat(4 - bintang);
  } else {
    icon.textContent = '😢';
    stars.textContent = '☆☆☆☆';
  }
  
  modal.classList.add('show');
  clearTimeout(gameState.popupTimer);
  gameState.popupTimer = setTimeout(closePopup, 1200);
}

// Next soal
async function nextSoal() {
  closePopup();
  
  if (gameState.soalKe >= 10) {
    await finishLevel();
    return;
  }
  
  gameState.soalKe++;
  startSoal();
}

// Ringkasan setelah Soal 10
async function finishLevel() {
  const btn = document.getElementById('next-btn');
  btn.disabled = true;
  let tersimpan = await gameState.logPromise;
  if (!tersimpan) {
    gameState.logPromise = gameState.saveResult();
    tersimpan = await gameState.logPromise;
  }
  btn.disabled = false;
  if (!tersimpan) {
    showToast('Nilai belum tersimpan. Periksa koneksi lalu tekan Lanjut lagi.');
    return;
  }
  
  const level = gameState.level;
  const total = Object.values(gameState.bintangSoal[level - 1]).reduce((a, b) => a + b, 0);
  const terakhir = level === 5;
  
  document.getElementById('level-title').textContent = `\uD83C\uDF89 Selamat! Level ${level} Selesai!`;
  document.getElementById('level-total').textContent = `${total}/40 \u2B50`;
  document.getElementById('level-note').textContent = terakhir
    ? 'Semua level tamat! Mode Bebas Pilih Level sudah terbuka untuk memperbaiki bintangmu.'
    : '';
  const lanjut = document.getElementById('level-next-btn');
  lanjut.hidden = terakhir;
  lanjut.textContent = `Lanjut ke Level ${level + 1} \u2192`;
  const menu = document.getElementById('level-menu-btn');
  menu.className = terakhir ? 'modal-btn' : 'modal-btn secondary';
  document.getElementById('level-modal').classList.add('show');
}

function startNextLevel() {
  document.getElementById('level-modal').classList.remove('show');
  gameState.level++;
  gameState.soalKe = 1;
  sessionStorage.setItem('selected_level', gameState.level);
  startSoal();
}

// Timer
function updateTimer() {
  setInterval(() => {
    if (!gameState.startTime || gameState.solved) return;
    
    const elapsed = Math.floor((Date.now() - gameState.startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    
    document.getElementById('timer').textContent = 
      `⏱️ ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }, 1000);
}

// Toast notification
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Sound
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(freq, duration) {
  if (!soundEnabled || !audioCtx) return;
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.frequency.value = freq;
  osc.type = 'sine';
  
  gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration / 1000);
  
  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + duration / 1000);
}

// Anti-cheat
function setupAntiCheat() {
  // Disable right-click
  document.addEventListener('contextmenu', e => e.preventDefault());
  
  // Disable copy/cut/paste
  document.addEventListener('copy', e => e.preventDefault());
  document.addEventListener('cut', e => e.preventDefault());
  document.addEventListener('paste', e => e.preventDefault());
  
  // Detect tab switch
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      gameState.violations.push('Pindah tab ' + new Date().toLocaleTimeString());
      showToast('⚠️ Terdeteksi pindah tab');
    }
  });
  
  window.addEventListener('blur', () => {
    gameState.violations.push('Blur window ' + new Date().toLocaleTimeString());
  });
  
  // Block DevTools shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'F12' || 
        (e.ctrlKey && e.shiftKey && e.key === 'I') ||
        (e.ctrlKey && e.key === 'u') ||
        e.key === 'PrintScreen') {
      e.preventDefault();
      gameState.violations.push('DevTools attempt ' + new Date().toLocaleTimeString());
      showToast('⚠️ Shortcut diblokir');
    }
  });
}

// Init on load
document.addEventListener('DOMContentLoaded', init);
document.body.addEventListener('click', initAudio, { once: true });
