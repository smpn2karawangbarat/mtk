/* LEADERBOARD.JS - Kaprekar Leaderboard Logic */

const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

let leaderboardData = [];

async function init() {
  await loadLeaderboard();
  setupEventListeners();
}

async function loadLeaderboard() {
  try {
    const response = await fetch(API_URL + '?action=get_leaderboard&game_id=kaprekar');
    const data = await response.json();
    
    if (data.ok) {
      leaderboardData = data.leaderboard;
      renderLeaderboard();
    } else {
      showError('Gagal memuat leaderboard');
    }
  } catch (err) {
    console.error('Error:', err);
    showError('Terjadi kesalahan koneksi');
  }
}

function renderLeaderboard(filterKelas = '') {
  const tbody = document.getElementById('leaderboard-body');
  
  let filtered = leaderboardData;
  if (filterKelas) {
    filtered = leaderboardData.filter(item => item.kelas === filterKelas);
  }
  
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="loading">Tidak ada data</td></tr>';
    return;
  }
  
  tbody.innerHTML = filtered.map((item, idx) => {
    const rank = idx + 1;
    let rankHTML = rank;
    if (rank === 1) rankHTML = '<span class="rank-badge rank-1">🥇 1</span>';
    else if (rank === 2) rankHTML = '<span class="rank-badge rank-2">🥈 2</span>';
    else if (rank === 3) rankHTML = '<span class="rank-badge rank-3">🥉 3</span>';
    
    return `
      <tr>
        <td>${rankHTML}</td>
        <td>${item.nama}</td>
        <td>${item.kelas}</td>
        <td><strong>${item.total_bintang}/200 ⭐</strong></td>
        <td>Level ${item.level_tertinggi}</td>
      </tr>
    `;
  }).join('');
}

function setupEventListeners() {
  document.getElementById('filter-kelas').addEventListener('change', (e) => {
    renderLeaderboard(e.target.value);
  });
  
  document.getElementById('btn-back').addEventListener('click', () => {
    window.location.href = 'level-select.html';
  });
}

function showError(message) {
  const tbody = document.getElementById('leaderboard-body');
  tbody.innerHTML = `<tr><td colspan="5" class="loading" style="color: #dc2626;">${message}</td></tr>`;
}

document.addEventListener('DOMContentLoaded', init);
