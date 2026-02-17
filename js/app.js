/* ============================================
   app.js — 主程式
   頁面路由、事件綁定、模組串接
   ============================================ */

(() => {
    // ---------- DOM 元素 ----------
    const screens = {
        login: document.getElementById('login-screen'),
        game: document.getElementById('game-screen'),
        records: document.getElementById('records-screen')
    };

    const els = {
        // 登入表單
        authForm: document.getElementById('auth-form'),
        usernameInput: document.getElementById('username-input'),
        passwordInput: document.getElementById('password-input'),
        loginBtn: document.getElementById('login-btn'),
        registerBtn: document.getElementById('register-btn'),
        authError: document.getElementById('auth-error'),

        // 遊戲畫面
        navUsername: document.getElementById('nav-username'),
        navRecordsBtn: document.getElementById('nav-records-btn'),
        navLogoutBtn: document.getElementById('nav-logout-btn'),
        canvas: document.getElementById('game-canvas'),
        currentScore: document.getElementById('current-score'),
        highScore: document.getElementById('high-score'),
        playTime: document.getElementById('play-time'),
        gameOverlay: document.getElementById('game-overlay'),
        overlayTitle: document.getElementById('overlay-title'),
        overlaySubtitle: document.getElementById('overlay-subtitle'),
        startBtn: document.getElementById('start-btn'),
        pauseBtn: document.getElementById('pause-btn'),

        // 記錄畫面
        navUsernameRecords: document.getElementById('nav-username-records'),
        navGameBtn: document.getElementById('nav-game-btn'),
        navLogoutBtnRecords: document.getElementById('nav-logout-btn-records'),
        statGames: document.getElementById('stat-games'),
        statBest: document.getElementById('stat-best'),
        statAvg: document.getElementById('stat-avg'),
        historyBody: document.getElementById('history-body'),
        leaderboardBody: document.getElementById('leaderboard-body'),
        noHistory: document.getElementById('no-history'),
        noLeaderboard: document.getElementById('no-leaderboard')
    };

    // ---------- 頁面路由 ----------
    function showScreen(name) {
        Object.values(screens).forEach(s => s.classList.remove('active'));
        screens[name].classList.add('active');
    }

    // ---------- 初始化 ----------
    function init() {
        // 檢查登入狀態
        if (Auth.isLoggedIn()) {
            _enterGame();
        } else {
            showScreen('login');
        }

        _bindEvents();
    }

    // ---------- 事件綁定 ----------
    function _bindEvents() {
        // 登入
        els.authForm.addEventListener('submit', (e) => {
            e.preventDefault();
            _handleLogin();
        });

        // 註冊
        els.registerBtn.addEventListener('click', () => {
            _handleRegister();
        });

        // 導覽 — 記錄
        els.navRecordsBtn.addEventListener('click', () => {
            _enterRecords();
        });

        // 導覽 — 回到遊戲
        els.navGameBtn.addEventListener('click', () => {
            _enterGame();
        });

        // 登出
        els.navLogoutBtn.addEventListener('click', _handleLogout);
        els.navLogoutBtnRecords.addEventListener('click', _handleLogout);

        // 開始遊戲
        els.startBtn.addEventListener('click', _handleStartGame);

        // 暫停
        els.pauseBtn.addEventListener('click', _handlePause);

        // 分頁標籤切換
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.tab;
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(`${tab}-tab`).classList.add('active');
            });
        });
    }

    // ---------- 登入處理 ----------
    function _handleLogin() {
        _hideError();
        const username = els.usernameInput.value;
        const password = els.passwordInput.value;
        const result = Auth.login(username, password);

        if (result.success) {
            _enterGame();
        } else {
            _showError(result.message);
        }
    }

    // ---------- 註冊處理 ----------
    function _handleRegister() {
        _hideError();
        const username = els.usernameInput.value;
        const password = els.passwordInput.value;
        const result = Auth.register(username, password);

        if (result.success) {
            _enterGame();
        } else {
            _showError(result.message);
        }
    }

    // ---------- 登出處理 ----------
    function _handleLogout() {
        Auth.logout();
        // 重置表單
        els.usernameInput.value = '';
        els.passwordInput.value = '';
        _hideError();
        showScreen('login');
    }

    // ---------- 進入遊戲畫面 ----------
    function _enterGame() {
        const user = Auth.getCurrentUser();
        if (!user) return showScreen('login');

        // 更新使用者名稱顯示
        els.navUsername.textContent = user.username;

        // 更新最高分
        els.highScore.textContent = Records.getHighScore(user.username);

        // 重置分數與計時
        els.currentScore.textContent = '0';
        els.playTime.textContent = '0s';

        // 顯示覆蓋層（等待開始）
        _showOverlay('準備好了嗎？', '使用方向鍵或 WASD 控制蛇的移動', '開始遊戲');
        els.pauseBtn.disabled = true;

        // 初始化遊戲引擎
        Game.init(els.canvas, _onGameOver);

        showScreen('game');
    }

    // ---------- 進入記錄畫面 ----------
    function _enterRecords() {
        const user = Auth.getCurrentUser();
        if (!user) return showScreen('login');

        els.navUsernameRecords.textContent = user.username;

        // 更新統計
        const stats = Records.getStats(user.username);
        els.statGames.textContent = stats.games;
        els.statBest.textContent = stats.best;
        els.statAvg.textContent = stats.avg;

        // 渲染歷史記錄
        _renderHistory(user.username);

        // 渲染排行榜
        _renderLeaderboard();

        showScreen('records');
    }

    // ---------- 開始遊戲 ----------
    function _handleStartGame() {
        els.gameOverlay.classList.add('hidden');
        els.pauseBtn.disabled = false;
        els.pauseBtn.textContent = '⏸ 暫停';
        Game.start();
    }

    // ---------- 暫停 ----------
    function _handlePause() {
        Game.togglePause();
        const st = Game.getState();
        if (st === 'paused') {
            els.pauseBtn.textContent = '▶ 繼續';
            _showOverlay('遊戲暫停', '按下「繼續」或任意方向鍵恢復', '繼續');
            els.startBtn.onclick = () => {
                Game.togglePause();
                els.gameOverlay.classList.add('hidden');
                els.pauseBtn.textContent = '⏸ 暫停';
                // 恢復原始的開始按鈕行為
                els.startBtn.onclick = null;
                els.startBtn.addEventListener('click', _handleStartGame, { once: false });
            };
        } else {
            els.pauseBtn.textContent = '⏸ 暫停';
            els.gameOverlay.classList.add('hidden');
        }
    }

    // ---------- 遊戲結束回調 ----------
    function _onGameOver(finalScore, duration) {
        const user = Auth.getCurrentUser();
        if (!user) return;

        // 儲存記錄
        Records.add(user.username, finalScore, duration);

        // 更新最高分顯示
        els.highScore.textContent = Records.getHighScore(user.username);

        // 顯示結束覆蓋層
        els.pauseBtn.disabled = true;
        _showOverlay(
            '遊戲結束！',
            `<span class="final-score">${finalScore}</span> 分 · ${Records.formatDuration(duration)}`,
            '再玩一次'
        );
        // 重綁開始按鈕
        els.startBtn.onclick = _handleStartGame;
    }

    // ---------- 覆蓋層控制 ----------
    function _showOverlay(title, subtitle, btnText) {
        els.overlayTitle.textContent = title;
        els.overlaySubtitle.innerHTML = subtitle;
        els.startBtn.textContent = btnText;
        els.gameOverlay.classList.remove('hidden');
    }

    // ---------- 錯誤訊息 ----------
    function _showError(msg) {
        els.authError.textContent = msg;
        els.authError.hidden = false;
    }
    function _hideError() {
        els.authError.textContent = '';
        els.authError.hidden = true;
    }

    // ---------- 渲染歷史記錄表格 ----------
    function _renderHistory(username) {
        const records = Records.getByUser(username);
        els.historyBody.innerHTML = '';

        if (records.length === 0) {
            els.noHistory.hidden = false;
            return;
        }
        els.noHistory.hidden = true;

        records.forEach((r, i) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
        <td>${i + 1}</td>
        <td>${Records.formatDate(r.playTime)}</td>
        <td class="score-cell">${r.score}</td>
        <td>${Records.formatDuration(r.duration)}</td>
      `;
            els.historyBody.appendChild(tr);
        });
    }

    // ---------- 渲染排行榜 ----------
    function _renderLeaderboard() {
        const top = Records.getLeaderboard(10);
        els.leaderboardBody.innerHTML = '';

        if (top.length === 0) {
            els.noLeaderboard.hidden = false;
            return;
        }
        els.noLeaderboard.hidden = true;

        top.forEach((r, i) => {
            const tr = document.createElement('tr');
            let rankClass = '';
            if (i === 0) rankClass = 'rank-gold';
            else if (i === 1) rankClass = 'rank-silver';
            else if (i === 2) rankClass = 'rank-bronze';

            const rankLabel = i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1);
            tr.innerHTML = `
        <td class="${rankClass}">${rankLabel}</td>
        <td>${r.username}</td>
        <td class="score-cell">${r.score}</td>
        <td>${Records.formatDate(r.playTime)}</td>
      `;
            els.leaderboardBody.appendChild(tr);
        });
    }

    // ---------- 啟動 ----------
    document.addEventListener('DOMContentLoaded', init);
})();
