/* DUEL-SETUP.JS - Kaprekar Duel Setup Logic */

const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

let duelState = {
  mode: 'time',
  parameter: 300,
  p1: { kelas: '', nama: '', nipd: '', token: '', ready: false },
  p2: { kelas: '', nama: '', nipd: '', token: '', ready: false }
};

let siswaList = [];

async function init() {
  await loadSiswaList();
  populateKelasDropdowns();
  setupEventListeners();
}

async function loadSiswaList() {
  try {
    const response = await fetch(API_URL + '?action=get_siswa_list');
    const data = await response.json();
    if (data.ok) {
      siswaList = data.siswa;
    }
  } catch (err) {
    console.error('Error loading siswa:', err);
  }
}

function populateKelasDropdowns() {
  const kelasList = ['8.A', '8.B', '8.C', '8.D', '8.E', '8.F'];
  ['p1-kelas', 'p2-kelas'].forEach(id => {
    const select = document.getElementById(id);
    select.innerHTML = '<option value="">Pilih Kelas</option>';
    kelasList.forEach(k => {
      const opt = document.createElement('option');
      opt.value = k;
      opt.textContent = k;
      select.appendChild(opt);
    });
  });
}

function setupEventListeners() {
  // Mode selection
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      duelState.mode = this.dataset.mode;
      updateParamSection();
    });
  });

  // Parameter selection
  document.querySelectorAll('.param-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.param-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      duelState.parameter = parseInt(this.dataset.value);
    });
  });

  // Player inputs
  ['p1', 'p2'].forEach(p => {
    document.getElementById(p + '-kelas').addEventListener('change', () => updateAutocomplete(p));
    document.getElementById(p + '-nama').addEventListener('input', (e) => handleNamaInput(p, e.target.value));
    document.getElementById(p + '-pin').addEventListener('input', () => checkReadiness());
  });

  // Toggle PIN visibility
  document.querySelectorAll('.toggle-pin').forEach(el => {
    el.addEventListener('click', function() {
      const player = this.dataset.player;
      const input = document.getElementById('p' + player + '-pin');
      input.type = input.type === 'password' ? 'text' : 'password';
      this.textContent = input.type === 'password' ? '👁️' : '🙈';
    });
  });

  // Start button
  document.getElementById('start-btn').addEventListener('click', startDuel);
}

function updateParamSection() {
  const title = document.getElementById('param-title');
  const container = document.getElementById('param-buttons');
  
  if (duelState.mode === 'time') {
    title.textContent = '⏱️ Durasi Waktu:';
    container.innerHTML = `
      <button class="param-btn" data-value="120">2 Menit</button>
      <button class="param-btn" data-value="180">3 Menit</button>
      <button class="param-btn active" data-value="300">5 Menit</button>
      <button class="param-btn" data-value="420">7 Menit</button>
    `;
  } else {
    title.textContent = '🎯 Target Jumlah Soal:';
    container.innerHTML = `
      <button class="param-btn" data-value="10">10 Soal</button>
      <button class="param-btn" data-value="15">15 Soal</button>
      <button class="param-btn active" data-value="20">20 Soal</button>
      <button class="param-btn" data-value="25">25 Soal</button>
      <button class="param-btn" data-value="30">30 Soal</button>
    `;
  }
  
  duelState.parameter = duelState.mode === 'time' ? 300 : 20;
  
  container.querySelectorAll('.param-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      container.querySelectorAll('.param-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      duelState.parameter = parseInt(this.dataset.value);
    });
  });
}

function updateAutocomplete(player) {
  const kelas = document.getElementById(player + '-kelas').value;
  const namaInput = document.getElementById(player + '-nama');
  namaInput.value = '';
  duelState[player].kelas = kelas;
  duelState[player].nama = '';
  duelState[player].nipd = '';
  checkReadiness();
}

function handleNamaInput(player, value) {
  const kelas = duelState[player].kelas;
  if (!kelas || !value) {
    document.getElementById(player + '-suggest').classList.remove('show');
    return;
  }
  
  const filtered = siswaList.filter(s => 
    s.kelas === kelas && s.nama.toLowerCase().includes(value.toLowerCase())
  ).slice(0, 5);
  
  const suggest = document.getElementById(player + '-suggest');
  if (filtered.length > 0) {
    suggest.innerHTML = filtered.map(s => 
      `<div class="suggest-item" data-nama="${s.nama}" data-nipd="${s.nipd}">${s.nama}</div>`
    ).join('');
    suggest.classList.add('show');
    
    suggest.querySelectorAll('.suggest-item').forEach(item => {
      item.addEventListener('click', function() {
        document.getElementById(player + '-nama').value = this.dataset.nama;
        duelState[player].nama = this.dataset.nama;
        duelState[player].nipd = this.dataset.nipd;
        suggest.classList.remove('show');
        checkReadiness();
      });
    });
  } else {
    suggest.classList.remove('show');
  }
}

async function checkReadiness() {
  let allReady = true;
  
  for (let p of ['p1', 'p2']) {
    const kelas = document.getElementById(p + '-kelas').value;
    const nama = duelState[p].nama;
    const nipd = duelState[p].nipd;
    const pin = document.getElementById(p + '-pin').value;
    
    if (kelas && nama && nipd && pin.length === 8) {
      // Validate login
      try {
        const response = await fetch(API_URL, {
          method: 'POST',
          body: JSON.stringify({
            action: 'login_game',
            nipd: nipd,
            pin: pin,
            game_id: 'kaprekar_duel'
          })
        });
        const data = await response.json();
        
        if (data.ok) {
          duelState[p].token = data.token;
          duelState[p].ready = true;
          document.getElementById(p + '-status').textContent = '✓ Siap!';
          document.getElementById(p + '-status').className = 'status-badge ready';
        } else {
          duelState[p].ready = false;
          allReady = false;
          document.getElementById(p + '-status').textContent = '⚠️ PIN salah';
          document.getElementById(p + '-status').className = 'status-badge waiting';
        }
      } catch (err) {
        duelState[p].ready = false;
        allReady = false;
      }
    } else {
      duelState[p].ready = false;
      allReady = false;
      document.getElementById(p + '-status').textContent = '⏳ Menunggu...';
      document.getElementById(p + '-status').className = 'status-badge waiting';
    }
  }
  
  // Check duplicate
  const isDuplicate = duelState.p1.nipd && duelState.p1.nipd === duelState.p2.nipd;
  document.getElementById('dup-warning').classList.toggle('show', isDuplicate);
  
  if (isDuplicate) allReady = false;
  
  document.getElementById('start-btn').disabled = !allReady;
}

function startDuel() {
  sessionStorage.setItem('duel_state', JSON.stringify(duelState));
  window.location.href = 'duel.html';
}

document.addEventListener('DOMContentLoaded', init);
