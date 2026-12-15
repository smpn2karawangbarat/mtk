/* ========================================
   ADMIN.JS - Monitoring Game Admin
   ======================================== */

// API URL
const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

// State
let adminState = {
  loggedIn: false,
  currentGame: 'timbangan_aljabar',
  currentKelas: 'Semua'
};

// Init
document.getElementById('admin-login-form').addEventListener('submit', async function(e) {
  e.preventDefault();
  
  const pin = document.getElementById('admin-pin').value;
  
  if (!pin) {
    showLoginError('PIN tidak boleh kosong');
    return;
  }
  
  // Show loading state
  const btn = this.querySelector('button');
  btn.disabled = true;
  btn.textContent = 'Memvalidasi...';
  
  try {
    // Load data with PIN validation
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'admin_game_monitoring',
        pin: pin,
        game_id: adminState.currentGame,
        kelas: adminState.currentKelas
      })
    });
    
    const data = await response.json();
    
    if (data.ok) {
      adminState.loggedIn = true;
      showDashboard();
      loadDashboardData(data);
    } else {
      showLoginError(data.error || 'PIN Admin salah');
      btn.disabled = false;
      btn.textContent = 'Masuk';
    }
  } catch (err) {
    showLoginError('Terjadi kesalahan koneksi');
    btn.disabled = false;
    btn.textContent = 'Masuk';
  }
});

function showLoginError(msg) {
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = msg;
  errorEl.style.display = 'block';
  
  setTimeout(() => {
    errorEl.style.display = 'none';
  }, 5000);
}

function showDashboard() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('dashboard-screen').style.display = 'block';
}

// Logout
document.getElementById('logout-btn').addEventListener('click', function() {
  if (confirm('Keluar dari dashboard admin?')) {
    location.reload();
  }
});

// Filters
document.getElementById('filter-game').addEventListener('change', function() {
  adminState.currentGame = this.value;
  refreshData();
});

document.getElementById('filter-kelas').addEventListener('change', function() {
  adminState.currentKelas = this.value;
  refreshData();
});

document.getElementById('refresh-data').addEventListener('click', refreshData);

// Refresh data
async function refreshData() {
  if (!adminState.loggedIn) return;
  
  // Get PIN from initial login (store in sessionStorage for refresh)
  const pin = sessionStorage.getItem('admin_pin_temp') || prompt('Masukkan PIN Admin untuk refresh:');
  
  if (!pin) return;
  
  sessionStorage.setItem('admin_pin_temp', pin);
  
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'admin_game_monitoring',
        pin: pin,
        game_id: adminState.currentGame,
        kelas: adminState.currentKelas
      })
    });
    
    const data = await response.json();
    
    if (data.ok) {
      loadDashboardData(data);
    } else {
      alert('Error: ' + (data.error || 'Gagal memuat data'));
    }
  } catch (err) {
    alert('Terjadi kesalahan koneksi');
  }
}

// Load dashboard data
function loadDashboardData(data) {
  // Stats
  document.getElementById('stat-siswa').textContent = data.stats.total_siswa_aktif || 0;
  document.getElementById('stat-soal').textContent = data.stats.total_soal_selesai || 0;
  document.getElementById('stat-bintang').textContent = data.stats.rata_rata_bintang || 0;
  document.getElementById('stat-pelanggaran').textContent = data.stats.total_pelanggaran || 0;
  
  // Rekap siswa
  loadRekapTable(data.rekap_siswa || []);
  
  // Log aktivitas
  loadLogTable(data.log_aktivitas || []);
}

// Load rekap table
function loadRekapTable(rekap) {
  const tbody = document.getElementById('rekap-tbody');
  tbody.innerHTML = '';
  
  if (rekap.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="loading">Tidak ada data</td></tr>';
    return;
  }
  
  rekap.forEach(siswa => {
    const tr = document.createElement('tr');
    
    const pelanggaranBadge = siswa.total_pelanggaran > 0
      ? `<span class="badge badge-warning">${siswa.total_pelanggaran}×</span>`
      : `<span class="badge badge-success">0</span>`;
    
    tr.innerHTML = `
      <td>${siswa.nipd}</td>
      <td>${siswa.nama}</td>
      <td>${siswa.kelas}</td>
      <td>Level ${siswa.level_tertinggi}</td>
      <td>⭐ ${siswa.total_bintang}</td>
      <td>${siswa.total_soal}</td>
      <td>${siswa.rata_durasi}s</td>
      <td>${pelanggaranBadge}</td>
    `;
    
    tbody.appendChild(tr);
  });
}

// Load log table
function loadLogTable(log) {
  const tbody = document.getElementById('log-tbody');
  tbody.innerHTML = '';
  
  if (log.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="loading">Tidak ada aktivitas</td></tr>';
    return;
  }
  
  log.forEach(item => {
    const tr = document.createElement('tr');
    
    const stars = '⭐'.repeat(item.bintang) + '☆'.repeat(4 - item.bintang);
    const pelanggaranBadge = item.pelanggaran > 0
      ? `<span class="badge badge-warning">${item.pelanggaran}×</span>`
      : '';
    
    tr.innerHTML = `
      <td>${formatTimestamp(item.timestamp)}</td>
      <td>${item.nama}</td>
      <td>${item.kelas}</td>
      <td>Lv${item.level}</td>
      <td>#${item.soal_ke}</td>
      <td>${stars}</td>
      <td>${pelanggaranBadge}</td>
    `;
    
    tbody.appendChild(tr);
  });
}

// Format timestamp
function formatTimestamp(ts) {
  if (!ts) return '-';
  
  const date = new Date(ts);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  return `${day}/${month} ${hours}:${minutes}`;
}
