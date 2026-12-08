// Pemilihan genre, navigasi petunjuk, dan logika dasar tebakan.
const genreNames = {
    all: 'Semua Genre', comedy: 'Comedy', fantasi: 'Fantasi',
    'horror-thriller': 'Horror & Thriller', promed: 'Promed', romance: 'Romance'
};
const requestedGenre = new URLSearchParams(location.search).get('genre');
const genre = Object.prototype.hasOwnProperty.call(genreNames, requestedGenre) ? requestedGenre : 'all';
const byId = id => document.getElementById(id);
const films = Array.from(byId('film-data').content.querySelectorAll('article'));
const candidates = films.filter(film => genre === 'all' || film.dataset.genre === genre);
const frame = byId('film-frame');
const feedback = byId('feedback');
const input = byId('guess-input');
const form = byId('guess-form');
const buttons = Array.from(byId('frame-list').querySelectorAll('button[data-frame]'));
let selectedFilm, frames = [], attempts = 0, finished = false;
byId('selected-genre').textContent = genreNames[genre];
document.querySelector('.game-panel').dataset.selectedGenre = genre;

// Menyamakan teks: huruf kecil, tanpa spasi dan tanda baca.
const normalize = title => title.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
// Judul tanpa keterangan dalam kurung, mis. "Agak laen(1)" menjadi "Agak laen".
const withoutBrackets = title => title.replace(/\(.*?\)/g, '').trim();
// Jawaban dianggap benar jika cocok dengan judul lengkap atau judul tanpa kurung.
function isCorrect(answer, title) {
    const a = normalize(answer);
    return a === normalize(title) || a === normalize(withoutBrackets(title));
}

// Menyimpan hasil tiap permainan di browser (localStorage) untuk halaman statistik.
const HISTORY_KEY = 'cineguessHistory';
function saveResult(won) {
    try {
        const history = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
        history.push({
            title: selectedFilm.dataset.title,
            genre: selectedFilm.dataset.genre,
            attempts: attempts,
            won: won,
            date: new Date().toISOString()
        });
        localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-200)));
    } catch (error) {
        console.warn('Statistik tidak dapat disimpan.', error);
    }
}

// Efek suara benar/salah dibuat dengan Web Audio API, jadi tidak perlu file audio.
let audioCtx;
function playSound(type) {
    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const correct = type === 'correct';
        // Benar: dua nada naik (ting-ting). Salah: dua nada turun yang kasar (buzz).
        const notes = correct
            ? [{ freq: 660, start: 0 }, { freq: 880, start: 0.12 }]
            : [{ freq: 220, start: 0 }, { freq: 165, start: 0.15 }];
        notes.forEach(note => {
            const oscillator = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            const t = audioCtx.currentTime + note.start;
            oscillator.type = correct ? 'sine' : 'sawtooth';
            oscillator.frequency.value = note.freq;
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
            oscillator.connect(gain);
            gain.connect(audioCtx.destination);
            oscillator.start(t);
            oscillator.stop(t + 0.32);
        });
    } catch (error) {
        console.warn('Suara tidak dapat diputar.', error);
    }
}

function showFrame(index) {
    if (!frames[index]) return;
    frame.src = frames[index].getAttribute('src');
    byId('frame-caption').textContent = `Gambar petunjuk ${index + 1} dari ${frames.length}`;
    buttons.forEach((button, i) => {
        if (i === index) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
    });
}
function updateCounter() {
    byId('attempt-counter').textContent = `Kesempatan tersisa: ${frames.length - attempts} / ${frames.length}`;
}
function startGame() {
    if (!candidates.length) {
        frame.hidden = true;
        feedback.textContent = 'Belum ada film untuk genre ini.';
        return;
    }
    const pool = candidates.length > 1 ? candidates.filter(film => film !== selectedFilm) : candidates;
    selectedFilm = pool[Math.floor(Math.random() * pool.length)];
    frames = Array.from(selectedFilm.querySelectorAll('img[data-frame]'));
    attempts = 0;
    finished = false;
    input.value = '';
    input.disabled = false;
    byId('submit-guess').disabled = false;
    byId('skip-guess').disabled = false;
    buttons.forEach((button, i) => button.disabled = !frames[i]);
    byId('guess-history').replaceChildren();
    byId('game-result').hidden = true;
    byId('correct-answer').textContent = '';
    feedback.textContent = 'Pilih petunjuk 1–3 atau masukkan judul film.';
    frame.hidden = false;
    showFrame(0);
    updateCounter();
}
function finish(won) {
    finished = true;
    saveResult(won);
    input.disabled = true;
    byId('submit-guess').disabled = true;
    byId('skip-guess').disabled = true;
    byId('result-message').textContent = won ? 'Selamat! Jawaban benar.' : 'Kesempatan habis.';
    byId('correct-answer').textContent = selectedFilm.dataset.title;
    byId('game-result').hidden = false;
}
function guess(skipped) {
    if (finished || !selectedFilm) return;
    const answer = input.value.trim();
    if (!skipped && !answer) {
        feedback.textContent = 'Masukkan judul film terlebih dahulu.';
        input.focus();
        return;
    }
    attempts++;
    const won = !skipped && isCorrect(answer, selectedFilm.dataset.title);
    if (!skipped) playSound(won ? 'correct' : 'wrong');
    const item = document.createElement('li');
    item.textContent = skipped ? 'Dilewati' : `${answer} — ${won ? 'Benar' : 'Salah'}`;
    byId('guess-history').append(item);
    updateCounter();
    input.value = '';
    feedback.textContent = won ? 'Jawaban benar!' : skipped ? 'Tebakan dilewati.' : 'Jawaban belum tepat.';
    if (won || attempts >= frames.length) finish(won);
    else { showFrame(attempts); input.focus(); }
}
buttons.forEach((button, i) => button.addEventListener('click', () => showFrame(i)));
form.addEventListener('submit', event => { event.preventDefault(); guess(false); });
byId('skip-guess').addEventListener('click', () => guess(true));
byId('play-again').addEventListener('click', startGame);
frame.addEventListener('error', () => { feedback.textContent = 'Gambar gagal dimuat. Pastikan folder FOTO FILM tetap berada di folder proyek.'; });
// Daftar judul berasal dari aset kelompok, bukan dari database film eksternal.
for (const title of new Set(films.map(film => film.dataset.title))) {
    const option = document.createElement('option');
    option.value = title;
    byId('film-suggestions').append(option);
}
startGame();
