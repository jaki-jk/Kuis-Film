// Menampilkan statistik permainan dari data yang disimpan game.js di localStorage.
const HISTORY_KEY = 'cineguessHistory';
const genreNames = {
    all: 'Semua Genre', comedy: 'Comedy', fantasi: 'Fantasi',
    'horror-thriller': 'Horror & Thriller', promed: 'Promed', romance: 'Romance'
};
const byId = id => document.getElementById(id);

// Mengambil riwayat permainan; jika data kosong atau rusak, kembalikan daftar kosong.
function loadHistory() {
    try {
        const data = JSON.parse(localStorage.getItem(HISTORY_KEY));
        return Array.isArray(data) ? data : [];
    } catch (error) {
        return [];
    }
}

function renderStats() {
    const history = loadHistory();
    const total = history.length;
    const wins = history.filter(game => game.won).length;

    // Rentetan kemenangan: hitung kemenangan berturut-turut dari permainan terakhir.
    let streak = 0;
    for (let i = history.length - 1; i >= 0 && history[i].won; i--) streak++;

    byId('total-games').textContent = total;
    byId('total-wins').textContent = wins;
    byId('total-losses').textContent = total - wins;
    byId('win-rate').textContent = (total ? Math.round((wins / total) * 100) : 0) + '%';
    byId('current-streak').textContent = streak;

    // Distribusi: berapa kali menang pada tebakan ke-1, ke-2, dan ke-3.
    [1, 2, 3].forEach(n => {
        byId(`guess-count-${n}`).textContent = history.filter(game => game.won && game.attempts === n).length;
    });

    // Riwayat: tampilkan 10 permainan terakhir, yang terbaru di atas.
    const body = byId('history-body');
    body.replaceChildren();
    if (!total) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 4;
        cell.textContent = 'Belum ada riwayat permainan.';
        row.append(cell);
        body.append(row);
    } else {
        history.slice(-10).reverse().forEach(game => {
            const row = document.createElement('tr');
            const values = [
                game.title,
                genreNames[game.genre] || game.genre,
                game.attempts,
                game.won ? 'Menang' : 'Kalah'
            ];
            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.append(cell);
            });
            body.append(row);
        });
    }

    byId('reset-stats').disabled = !total;
}

byId('reset-stats').addEventListener('click', () => {
    if (confirm('Hapus semua statistik permainan?')) {
        try { localStorage.removeItem(HISTORY_KEY); } catch (error) { /* abaikan */ }
        renderStats();
    }
});

renderStats();
