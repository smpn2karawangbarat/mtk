/* ========================================
   LEADERBOARD.JS - Peringkat Timbangan Aljabar
   ======================================== */

const API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

let gameId = 'timbangan_aljabar';
let me = {};
let requestSeq = 0;

function init() {
  const token = sessionStorage.getItem('game_token') || '';
  gameId = sessionStorage.getItem('game_id') || 'timbangan_aljabar';
  me = JSON.parse(sessionStorage.getItem('game_siswa') || '{}');

  if (!token) {
    window.location.href = '../auth.html?game=' + gameId;
    return;
  }

  const select = document.getElementById('kelas-filter');
  select.addEventListener('change', () => loadLeaderboard(select.value));
  loadLeaderboard('Semua');
}

async function loadLeaderboard(kelas) {
  const seq = ++requestSeq;
  const status = document.getElementById('status');
  const table = document.getElementById('rank-table');
  status.hidden = false;
  status.textContent = 'Memuat peringkat...';
  table.hidden = true;
  document.getElementById('podium').innerHTML = '';

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'get_game_leaderboard', game_id: gameId, kelas: kelas })
    });
    const data = await res.json();
    if (seq !== requestSeq) return; // abaikan respons usang
    if (!data.ok) throw new Error('Gagal memuat');
    render(data.leaderboard || []);
  } catch (err) {
    if (seq !== requestSeq) return;
    console.error('Error leaderboard:', err);
    status.textContent = 'Gagal memuat peringkat. Periksa koneksi lalu coba lagi.';
  }
}

function isMe(item) {
  return String(item.nipd).trim() === String(me.nipd || '').trim();
}

function makeBadge() {
  const b = document.createElement('span');
  b.className = 'me-badge';
  b.textContent = 'Kamu';
  return b;
}

function render(list) {
  const status = document.getElementById('status');
  const table = document.getElementById('rank-table');
  const podium = document.getElementById('podium');
  const body = document.getElementById('rank-body');
  podium.innerHTML = '';
  body.innerHTML = '';

  if (list.length === 0) {
    status.hidden = false;
    status.textContent = 'Belum ada data peringkat.';
    table.hidden = true;
    return;
  }
  status.hidden = true;

  // Podium Top 3, urutan tampil: juara 2, juara 1, juara 3
  const medals = ['\uD83E\uDD47', '\uD83E\uDD48', '\uD83E\uDD49'];
  const order = [1, 0, 2];
  order.forEach(i => {
    const item = list[i];
    if (!item) return;
    const card = document.createElement('div');
    card.className = 'podium-card place-' + (i + 1) + (isMe(item) ? ' me' : '');

    const medal = document.createElement('div');
    medal.className = 'podium-medal';
    medal.textContent = medals[i];

    const name = document.createElement('div');
    name.className = 'podium-name';
    name.textContent = item.nama;
    if (isMe(item)) name.appendChild(makeBadge());

    const kelas = document.createElement('div');
    kelas.className = 'podium-kelas';
    kelas.textContent = item.kelas;

    const stars = document.createElement('div');
    stars.className = 'podium-stars';
    stars.textContent = item.total_bintang + ' \u2B50';

    card.append(medal, name, kelas, stars);
    podium.appendChild(card);
  });

  // Tabel peringkat lengkap
  list.forEach((item, idx) => {
    const tr = document.createElement('tr');
    if (isMe(item)) tr.className = 'me-row';

    const tdRank = document.createElement('td');
    tdRank.textContent = item.rank || (idx + 1);

    const tdName = document.createElement('td');
    tdName.textContent = item.nama;
    if (isMe(item)) tdName.appendChild(makeBadge());

    const tdKelas = document.createElement('td');
    tdKelas.textContent = item.kelas;

    const tdStars = document.createElement('td');
    tdStars.textContent = item.total_bintang + ' \u2B50';

    tr.append(tdRank, tdName, tdKelas, tdStars);
    body.appendChild(tr);
  });
  table.hidden = false;
}

document.addEventListener('DOMContentLoaded', init);
