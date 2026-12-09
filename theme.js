// Mode gelap / terang.
// Pilihan pemain disimpan di localStorage. Jika belum pernah memilih, ikuti pengaturan perangkat.
// Dibungkus fungsi (IIFE) supaya nama di dalamnya tidak bentrok dengan game.js atau statistics.js.
(function () {
    const THEME_KEY = 'cineguessTheme';
    const root = document.documentElement;

    function readSavedTheme() {
        try {
            const saved = localStorage.getItem(THEME_KEY);
            return saved === 'dark' || saved === 'light' ? saved : null;
        } catch (error) {
            return null;
        }
    }

    function systemPrefersDark() {
        return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }

    function updateButton(theme) {
        const button = document.getElementById('theme-toggle');
        if (!button) return;
        const isDark = theme === 'dark';
        // Tombol menampilkan mode yang akan dipilih jika diklik.
        button.textContent = isDark ? '☀️ Terang' : '🌙 Gelap';
        button.setAttribute('aria-label', isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
        button.setAttribute('aria-pressed', String(isDark));
    }

    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        updateButton(theme);
    }

    // Diterapkan segera (script dipasang di <head>) supaya halaman tidak berkedip terang dulu.
    applyTheme(readSavedTheme() || (systemPrefersDark() ? 'dark' : 'light'));

    // Tombol dibuat setelah seluruh halaman selesai dimuat.
    document.addEventListener('DOMContentLoaded', function () {
        const menu = document.querySelector('.site-header nav ul');
        if (!menu) return;
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.id = 'theme-toggle';
        button.className = 'theme-toggle';
        item.append(button);
        menu.append(item);
        updateButton(root.getAttribute('data-theme'));

        button.addEventListener('click', function () {
            const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            try {
                localStorage.setItem(THEME_KEY, next);
            } catch (error) {
                console.warn('Pilihan mode tidak dapat disimpan.', error);
            }
        });
    });
})();
