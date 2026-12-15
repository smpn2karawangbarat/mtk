/* ========================================
   LEVEL-SELECT.JS - Logic Pemilihan Level
   ======================================== */

// API URL
const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

// Game state
let gameProgress = null;
let siswaData = null;
let token = '';

// Init
async function init() {
  // Load session
  token = sessionStorage.getItem('game_token') || '';
  siswaData = JSON.parse(sessionStorage.getItem('game_siswa') || '{}');
  const gameId = sessionStorage.getItem('game_id') || 'timbangan_aljabar';
  
  if (!token) {
    window.location.href = '../auth.html?game=' + gameId;
    return;
  }
  
  // Update student info
  document.getElementById('student-name').textContent = `👤 ${siswaData.nama} (${siswaData.kelas})`;
  
  // Load progress
  await loadProgress();
  
  // Setup event listeners
  setupEventListeners();
}

// Load progress from server
async function loadProgress() {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'get_game_progress',
        token: token,
        game_id: 'timbangan_aljabar'
      })
    });
    
    const data = await response.json();
    
    if (data.ok && data.progress) {
      gameProgress = data.progress;
      updateLevelCards();
    } else {
      showToast('Gagal memuat progres: ' + (data.error || 'Unknown error'));
    }
  } catch (err) {
    console.error('Error loading progress:', err);
    showToast('Terjadi kesalahan koneksi');
  }
}

// Update level cards based on progress
function updateLevelCards() {
  if (!gameProgress) return;
  
  const totalStars = gameProgress.total_bintang || 0;
  document.getElementById('total-stars').textContent = `Total: ${totalStars}/200 ⭐`;
  
  // Check if all levels completed (mode bebas)
  const allLevelsCompleted = gameProgress.level_selesai.every(completed => completed);
  
  // Update each level card
  for (let level = 1; level <= 5; level++) {
    const card = document.querySelector(`.level-card[data-level="${level}"]`);
    const starsCount = card.querySelector('.stars-count');
    const starsFill = card.querySelector('.stars-fill');
    const playBtn = card.querySelector('.play-btn');
    const lockIcon = card.querySelector('.lock-icon');
    
    const levelIdx = level - 1;
    const bintang = gameProgress.bintang_per_level[levelIdx] || 0;
    const percentage = (bintang / 40) * 100;
    
    // Update stars display
    starsCount.textContent = `${bintang}/40 ⭐`;
    starsFill.style.width = `${percentage}%`;
    
    // Determine if level is unlocked
    let isUnlocked = false;
    
    if (allLevelsCompleted) {
      // Mode bebas: semua level terbuka
      isUnlocked = true;
    } else if (level === 1) {
      // Level 1 selalu terbuka
      isUnlocked = true;
    } else {
      // Level lain: cek apakah level sebelumnya sudah selesai
      isUnlocked = gameProgress.level_selesai[levelIdx - 1];
    }
    
    // Update UI
    if (isUnlocked) {
      card.classList.remove('locked');
      lockIcon.style.display = 'none';
      playBtn.disabled = false;
      playBtn.textContent = 'Main';
    } else {
      card.classList.add('locked');
      lockIcon.style.display = 'block';
      playBtn.disabled = true;
      playBtn.textContent = 'Terkunci';
    }
  }
}

// Setup event listeners
function setupEventListeners() {
  document.querySelectorAll('.level-card').forEach(card => {
    card.addEventListener('click', function(e) {
      if (!this.classList.contains('locked')) {
        const level = parseInt(this.dataset.level);
        startLevel(level);
      } else {
        showToast('Selesaikan level sebelumnya terlebih dahulu untuk membuka level ini.');
      }
    });
  });
  
  document.querySelectorAll('.play-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      
      if (!this.disabled) {
        const card = this.closest('.level-card');
        const level = parseInt(card.dataset.level);
        startLevel(level);
      }
    });
  });
}

// Start selected level
function startLevel(level) {
  // Save selected level to session
  sessionStorage.setItem('selected_level', level);
  
  // Redirect to game
  window.location.href = 'game.html';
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
