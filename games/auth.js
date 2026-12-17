/* ========================================
   AUTH.JS - Login Game dengan Autocomplete
   ======================================== */

// API URL (ganti dengan URL deployment GAS Anda)
const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

// Get game ID from URL
const urlParams = new URLSearchParams(window.location.search);
const gameId = urlParams.get('game') || 'timbangan_aljabar';

// Cache siswa list
let siswaList = [];
let selectedNIPD = '';

// Load siswa list from API
async function loadSiswaList(kelas) {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'siswa_list',
        kelas: kelas
      })
    });
    
    const data = await response.json();
    if (data.ok && data.siswa) {
      siswaList = data.siswa;
    }
  } catch (err) {
    console.error('Error loading siswa list:', err);
  }
}

// Kelas change handler
document.getElementById('kelas').addEventListener('change', function(e) {
  const kelas = e.target.value;
  if (kelas) {
    loadSiswaList(kelas);
    document.getElementById('nama').disabled = false;
    document.getElementById('nama').focus();
  } else {
    siswaList = [];
    document.getElementById('nama').disabled = true;
  }
});

// Autocomplete
const namaInput = document.getElementById('nama');
const autocompleteList = document.getElementById('autocomplete-list');

namaInput.addEventListener('input', function(e) {
  const query = e.target.value.trim().toUpperCase();
  autocompleteList.innerHTML = '';
  // Nama diubah -> pilihan sebelumnya tidak berlaku
  selectedNIPD = '';
  document.getElementById('nipd').value = '';
  
  if (query.length < 3) {
    autocompleteList.classList.remove('show');
    selectedNIPD = '';
    document.getElementById('nipd').value = '';
    return;
  }
  
  // Filter siswa (max 5 results)
  const matches = siswaList
    .filter(s => s.nama.toUpperCase().includes(query))
    .slice(0, 5);
  
  if (matches.length === 0) {
    autocompleteList.classList.remove('show');
    return;
  }
  
  // Render matches
  matches.forEach(siswa => {
    const item = document.createElement('div');
    item.className = 'autocomplete-item';
    
    // Highlight matching text
    const nama = siswa.nama;
    const index = nama.toUpperCase().indexOf(query);
    const before = nama.substring(0, index);
    const match = nama.substring(index, index + query.length);
    const after = nama.substring(index + query.length);
    
    item.innerHTML = `${before}<strong>${match}</strong>${after}`;
    item.dataset.nipd = siswa.nipd;
    item.dataset.nama = siswa.nama;
    
    item.addEventListener('click', function() {
      namaInput.value = this.dataset.nama;
      selectedNIPD = this.dataset.nipd;
      document.getElementById('nipd').value = selectedNIPD;
      autocompleteList.classList.remove('show');
      document.getElementById('pin').focus();
    });
    
    autocompleteList.appendChild(item);
  });
  
  autocompleteList.classList.add('show');
});

// Close autocomplete when clicking outside
document.addEventListener('click', function(e) {
  if (e.target !== namaInput) {
    autocompleteList.classList.remove('show');
  }
});

// Form submit
document.getElementById('auth-form').addEventListener('submit', async function(e) {
  e.preventDefault();
  
  const nipd = document.getElementById('nipd').value;
  const pin = document.getElementById('pin').value;
  
  if (!nipd) {
    showError('Pilih nama dari daftar yang muncul');
    return;
  }
  
  if (pin.length !== 8 || !/^[0-9]{8}$/.test(pin)) {
    showError('PIN harus 8 digit angka (ddmmyyyy)');
    return;
  }
  
  // Show loading
  document.getElementById('loading').style.display = 'block';
  document.getElementById('error-msg').style.display = 'none';
  document.querySelector('.btn-primary').disabled = true;
  
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'login_game',
        nipd: nipd,
        pin: pin,
        game_id: gameId
      })
    });
    
    const data = await response.json();
    
    if (data.ok) {
      // Save session
      sessionStorage.setItem('game_token', data.token);
      sessionStorage.setItem('game_session_id', data.game_session_id);
      sessionStorage.setItem('game_siswa', JSON.stringify(data.siswa));
      sessionStorage.setItem('game_id', gameId);
      
      // Redirect to level selection (bukan langsung ke game)
      const gameFolder = gameId.replace(/_/g, '-');
      window.location.href = `${gameFolder}/level-select.html`;
    } else {
      showError(data.error || 'Login gagal');
      document.querySelector('.btn-primary').disabled = false;
    }
  } catch (err) {
    showError('Terjadi kesalahan koneksi. Coba lagi.');
    document.querySelector('.btn-primary').disabled = false;
  } finally {
    document.getElementById('loading').style.display = 'none';
  }
});

function showError(msg) {
  const errorEl = document.getElementById('error-msg');
  errorEl.textContent = msg;
  errorEl.style.display = 'block';
  
  // Auto hide after 5 seconds
  setTimeout(() => {
    errorEl.style.display = 'none';
  }, 5000);
}

// Update game title based on game_id
const gameTitles = {
  'timbangan_aljabar': 'Timbangan Aljabar: Solve It!',
  'kaprekar': 'Konstanta Kaprekar 6174',
  'happy_numbers': 'Happy Numbers'
};

document.getElementById('game-title').textContent = gameTitles[gameId] || 'Game Matematika';

// Toggle PIN visibility
document.getElementById('toggle-pin').addEventListener('click', function() {
  const pinInput = document.getElementById('pin');
  const isPassword = pinInput.type === 'password';
  
  pinInput.type = isPassword ? 'text' : 'password';
  this.textContent = isPassword ? '🙈' : '👁️';
  this.title = isPassword ? 'Sembunyikan PIN' : 'Tampilkan PIN';
});
