/* ========================================
   ADMIN.JS - Monitoring Game Admin
   ======================================== */

// API URL
const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

// State
let adminState = {
  loggedIn: false,
  currentGame: 'timbangan_aljabar',
  currentKelas: 'Semua',
  rekapData: [],
  logData: [],
  sortState: { table: null, column: null, direction: 'asc' }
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
  
  // Store raw data
  adminState.rekapData = data.rekap_siswa || [];
  adminState.logData = data.log_aktivitas || [];
  
  // Rekap siswa
  loadRekapTable(adminState.rekapData);
  
  // Log aktivitas
  loadLogTable(adminState.logData);
  
  // Setup filters
  setupTableFilters();
}

// Setup table filters
function setupTableFilters() {
  // Rekap search
  document.getElementById('rekap-search').addEventListener('input', filterRekapTable);
  document.getElementById('rekap-filter-kelas').addEventListener('change', filterRekapTable);
  document.getElementById('rekap-filter-level').addEventListener('change', filterRekapTable);
  
  // Log search
  document.getElementById('log-search').addEventListener('input', filterLogTable);
  document.getElementById('log-filter-kelas').addEventListener('change', filterLogTable);
  document.getElementById('log-filter-mode').addEventListener('change', filterLogTable);
  document.getElementById('log-filter-winner').addEventListener('change', filterLogTable);
  
  // Sort headers
  document.querySelectorAll('#rekap-table th[data-sort]').forEach(th => {
    th.style.cursor = 'pointer';
    th.addEventListener('click', () => sortTable('rekap', th.dataset.sort));
  });
  
  document.querySelectorAll('#log-table th[data-sort]').forEach(th => {
    th.style.cursor = 'pointer';
    th.addEventListener('click', () => sortTable('log', th.dataset.sort));
  });
}

// Filter rekap table
function filterRekapTable() {
  const search = document.getElementById('rekap-search').value.toLowerCase();
  const kelas = document.getElementById('rekap-filter-kelas').value;
  const level = document.getElementById('rekap-filter-level').value;
  
  let filtered = adminState.rekapData.filter(siswa => {
    const matchSearch = !search || siswa.nama.toLowerCase().includes(search) || siswa.nipd.toLowerCase().includes(search);
    const matchKelas = !kelas || siswa.kelas === kelas;
    const matchLevel = !level || siswa.level_tertinggi === parseInt(level);
    return matchSearch && matchKelas && matchLevel;
  });
  
  loadRekapTable(filtered);
}

// Filter log table
function filterLogTable() {
  const search = document.getElementById('log-search').value.toLowerCase();
  const kelas = document.getElementById('log-filter-kelas').value;
  const mode = document.getElementById('log-filter-mode').value;
  const winner = document.getElementById('log-filter-winner').value;
  
  let filtered = adminState.logData.filter(item => {
    const matchSearch = !search || 
      item.nama.toLowerCase().includes(search) || 
      item.kelas.toLowerCase().includes(search) ||
      (item.soal && item.soal.toLowerCase().includes(search));
    const matchKelas = !kelas || item.kelas === kelas;
    const matchMode = !mode || (item.mode && item.mode.includes(mode));
    const matchWinner = !winner || item.winner === winner;
    return matchSearch && matchKelas && matchMode && matchWinner;
  });
  
  loadLogTable(filtered);
}

// Sort table
function sortTable(table, column) {
  const data = table === 'rekap' ? adminState.rekapData : adminState.logData;
  
  // Toggle direction if same column
  if (adminState.sortState.table === table && adminState.sortState.column === column) {
    adminState.sortState.direction = adminState.sortState.direction === 'asc' ? 'desc' : 'asc';
  } else {
    adminState.sortState = { table, column, direction: 'asc' };
  }
  
  const dir = adminState.sortState.direction === 'asc' ? 1 : -1;
  
  data.sort((a, b) => {
    let valA = a[column];
    let valB = b[column];
    
    // Handle numeric columns
    if (column === 'level' || column === 'bintang' || column === 'soal' || column === 'durasi' || column === 'pelanggaran') {
      valA = parseFloat(valA) || 0;
      valB = parseFloat(valB) || 0;
    }
    
    // Handle timestamp
    if (column === 'timestamp') {
      valA = new Date(valA).getTime();
      valB = new Date(valB).getTime();
    }
    
    if (valA < valB) return -1 * dir;
    if (valA > valB) return 1 * dir;
    return 0;
  });
  
  // Update UI
  updateSortIcons(table, column);
  
  if (table === 'rekap') {
    filterRekapTable();
  } else {
    filterLogTable();
  }
}

// Update sort icons
function updateSortIcons(table, column) {
  const tableId = table === 'rekap' ? 'rekap-table' : 'log-table';
  document.querySelectorAll(`#${tableId} th[data-sort] .sort-icon`).forEach(icon => {
    icon.textContent = '⇅';
  });
  
  const th = document.querySelector(`#${tableId} th[data-sort="${column}"] .sort-icon`);
  if (th) {
    th.textContent = adminState.sortState.direction === 'asc' ? '▲' : '▼';
  }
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
    tbody.innerHTML = '<tr><td colspan="10" class="loading">Tidak ada aktivitas</td></tr>';
    return;
  }
  
  log.forEach(item => {
    const tr = document.createElement('tr');
    
    const stars = '⭐'.repeat(item.bintang) + '☆'.repeat(4 - item.bintang);
    const pelanggaranBadge = item.pelanggaran > 0
      ? `<span class="badge badge-warning">${item.pelanggaran}×</span>`
      : '';
    
    const mode = item.mode || 'single';
    const modeBadge = mode.includes('duel') ? '<span class="badge badge-duel">Duel</span>' : '<span class="badge badge-single">Single</span>';
    
    const nipd_lawan = item.nipd_lawan || '-';
    const winner = item.winner || '-';
    const winnerBadge = winner === 'MENANG' ? '<span class="badge badge-success">Menang</span>' :
                        winner === 'KALAH' ? '<span class="badge badge-error">Kalah</span>' :
                        winner === 'SERI' ? '<span class="badge badge-warning">Seri</span>' : '-';
    
    tr.innerHTML = `
      <td>${formatTimestamp(item.timestamp)}</td>
      <td>${item.nama}</td>
      <td>${item.kelas}</td>
      <td>${modeBadge}</td>
      <td>Lv${item.level}</td>
      <td>#${item.soal_ke}</td>
      <td>${stars}</td>
      <td>${pelanggaranBadge}</td>
      <td>${nipd_lawan}</td>
      <td>${winnerBadge}</td>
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
