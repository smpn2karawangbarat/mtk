/* ========================================
   HUB.JS - Portal Game Matematika
   ======================================== */

// Audio Context untuk efek suara
let audioCtx = null;
let soundEnabled = true;

// Init audio
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

// Play beep sound (Web Audio API)
function playSound(freq = 440, duration = 100) {
  if (!soundEnabled || !audioCtx) return;
  
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  
  oscillator.frequency.value = freq;
  oscillator.type = 'sine';
  
  gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration / 1000);
  
  oscillator.start(audioCtx.currentTime);
  oscillator.stop(audioCtx.currentTime + duration / 1000);
}

// Load saved preferences
function loadPreferences() {
  const theme = localStorage.getItem('game_theme') || 'pink';
  const sound = localStorage.getItem('game_sound');
  
  // Apply theme
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('theme-select').value = theme;
  
  // Apply sound preference
  if (sound === 'false') {
    soundEnabled = false;
    document.getElementById('sound-toggle').textContent = '🔇 Suara Mati';
    document.getElementById('sound-toggle').classList.add('muted');
  }
}

// Theme change
document.getElementById('theme-select').addEventListener('change', function(e) {
  const theme = e.target.value;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('game_theme', theme);
  playSound(523.25, 50); // C5
});

// Sound toggle
document.getElementById('sound-toggle').addEventListener('click', function() {
  initAudio();
  soundEnabled = !soundEnabled;
  
  if (soundEnabled) {
    this.textContent = '🔊 Suara Aktif';
    this.classList.remove('muted');
    localStorage.setItem('game_sound', 'true');
    playSound(659.25, 100); // E5
  } else {
    this.textContent = '🔇 Suara Mati';
    this.classList.add('muted');
    localStorage.setItem('game_sound', 'false');
  }
});

// Game card click handlers
document.querySelectorAll('.game-card.active .play-btn').forEach(btn => {
  btn.addEventListener('click', function(e) {
    e.stopPropagation();
    initAudio();
    playSound(784, 150); // G5
    
    const card = this.closest('.game-card');
    const gameId = card.dataset.game;
    
    // Check if duel button
    if (this.classList.contains('duel-btn')) {
      const duelGame = this.dataset.game || gameId;
      let folder = 'timbangan-aljabar';
      if (duelGame === 'kaprekar') folder = 'kaprekar';
      else if (duelGame === 'happy_numbers') folder = 'happy-numbers';
      
      setTimeout(() => {
        window.location.href = `${folder}/duel-setup.html`;
      }, 200);
    } else {
      // Redirect ke auth dengan game_id (Mode Single)
      setTimeout(() => {
        window.location.href = `auth.html?game=${gameId}`;
      }, 200);
    }
  });
});

// Card hover sound
document.querySelectorAll('.game-card.active').forEach(card => {
  card.addEventListener('mouseenter', function() {
    playSound(392, 30); // G4
  });
});

// Load preferences on page load
loadPreferences();

// Init audio context on first user interaction
document.body.addEventListener('click', initAudio, { once: true });
