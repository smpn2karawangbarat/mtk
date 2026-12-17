/* LEVEL-SELECT.JS - Happy Numbers */

const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

let gameProgress = null;
let siswaData = null;
let token = '';

async function init() {
  token = sessionStorage.getItem('game_token') || '';
  siswaData = JSON.parse(sessionStorage.getItem('game_siswa') || '{}');
  
  if (!token) {
    window.location.href = '../auth.html?game=happy_numbers';
    return;
  }
  
  document.getElementById('student-name').textContent = `👤 ${siswaData.nama} (${siswaData.kelas})`;
  disableAllLevelButtons();
  document.getElementById('total-stars').textContent = 'Memuat progres...';
  await loadProgress();
  setupEventListeners();
}

function disableAllLevelButtons() {
  for (let level = 1; level <= 5; level++) {
    const card = document.querySelector(`.level-card[data-level="${level}"]`);
    const playBtn = card.querySelector('.play-btn');
    playBtn.disabled = true;
    playBtn.textContent = 'Memuat...';
  }
}

async function loadProgress() {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'get_game_progress',
        token: token,
        game_id: 'happy_numbers'
      })
    });
    
    const data = await response.json();
    
    if (data.ok && data.progress) {
      gameProgress = data.progress;
      updateLevelCards();
    } else {
      alert('Gagal memuat progres: ' + (data.error || 'Unknown error'));
    }
  } catch (err) {
    console.error('Error loading progress:', err);
    alert('Terjadi kesalahan koneksi');
  }
}

function updateLevelCards() {
  if (!gameProgress) return;
  
  const totalStars = gameProgress.total_bintang || 0;
  document.getElementById('total-stars').textContent = `Total: ${totalStars}/200 ⭐`;
  
  const allLevelsCompleted = gameProgress.level_selesai.every(completed => completed);
  
  for (let level = 1; level <= 5; level++) {
    const card = document.querySelector(`.level-card[data-level="${level}"]`);
    const starsCount = card.querySelector('.stars-count');
    const starsFill = card.querySelector('.stars-fill');
    const playBtn = card.querySelector('.play-btn');
    const lockIcon = card.querySelector('.lock-icon');
    
    const levelIdx = level - 1;
    const bintang = gameProgress.bintang_per_level[levelIdx] || 0;
    const percentage = (bintang / 40) * 100;
    
    starsCount.textContent = `${bintang}/40 ⭐`;
    starsFill.style.width = `${percentage}%`;
    
    const isDone = gameProgress.level_selesai[levelIdx];
    const activeIdx = gameProgress.level_selesai.indexOf(false);
    const isUnlocked = allLevelsCompleted || levelIdx === activeIdx;
    const isDoneLocked = isDone && !allLevelsCompleted;
    
    let badge = card.querySelector('.done-badge');
    if (badge) badge.remove();
    card.classList.toggle('done', isDoneLocked);
    if (isDoneLocked) {
      badge = document.createElement('div');
      badge.className = 'done-badge';
      badge.textContent = `✅ 10/10 Soal Selesai • ${bintang}/40 ⭐ (Terbuka kembali setelah semua level selesai)`;
      card.insertBefore(badge, playBtn);
    }
    
    if (isUnlocked) {
      card.classList.remove('locked');
      lockIcon.style.display = 'none';
      playBtn.disabled = false;
      const jumlah = Object.keys(gameProgress.soal_per_level[levelIdx] || {}).length;
      const ditunda = gameProgress.resume_state && gameProgress.resume_state.level === level;
      playBtn.textContent = ditunda || (jumlah > 0 && jumlah < 10) ? 'Lanjutkan Main'
        : allLevelsCompleted ? 'Main Ulang / Perbaiki ⭐' : 'Main';
    } else {
      card.classList.add('locked');
      lockIcon.style.display = 'block';
      playBtn.disabled = true;
      playBtn.textContent = isDoneLocked ? 'Main' : 'Terkunci';
    }
  }
}

function setupEventListeners() {
  document.querySelectorAll('.level-card').forEach(card => {
    card.addEventListener('click', function(e) {
      if (!this.classList.contains('locked')) {
        const level = parseInt(this.dataset.level);
        startLevel(level);
      } else {
        alert(this.classList.contains('done')
          ? 'Level ini terbuka kembali setelah semua 5 level selesai.'
          : 'Selesaikan level sebelumnya terlebih dahulu untuk membuka level ini.');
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
  
  document.getElementById('btn-back').addEventListener('click', () => {
    window.location.href = '../index.html';
  });
  
  document.getElementById('btn-leaderboard').addEventListener('click', () => {
    window.location.href = 'leaderboard.html';
  });
}

function startLevel(level) {
  sessionStorage.setItem('selected_level', level);
  window.location.href = 'game.html';
}

document.addEventListener('DOMContentLoaded', init);
