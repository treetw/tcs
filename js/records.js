/* ============================================
   records.js — 遊戲記錄管理模組
   儲存分數、時間、排行榜
   ============================================ */

const Records = (() => {
    const STORAGE_KEY = 'neonSnake_records';

    // 取得所有記錄
    function _getAll() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch {
            return [];
        }
    }

    // 儲存記錄
    function _saveAll(records) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    }

    /**
     * 新增一筆遊戲記錄
     * @param {string} username - 玩家名稱
     * @param {number} score - 分數
     * @param {number} duration - 遊玩時長（秒）
     */
    function add(username, score, duration) {
        const records = _getAll();
        records.push({
            username,
            score,
            duration,
            playTime: new Date().toISOString()
        });
        _saveAll(records);
    }

    /**
     * 取得指定玩家的歷史記錄（按時間倒序）
     * @param {string} username
     * @returns {Array}
     */
    function getByUser(username) {
        return _getAll()
            .filter(r => r.username === username)
            .sort((a, b) => new Date(b.playTime) - new Date(a.playTime));
    }

    /**
     * 取得排行榜 Top N（所有玩家，按分數倒序）
     * @param {number} limit
     * @returns {Array}
     */
    function getLeaderboard(limit = 10) {
        return _getAll()
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);
    }

    /**
     * 取得指定玩家的統計資料
     * @param {string} username
     * @returns {{ games: number, best: number, avg: number }}
     */
    function getStats(username) {
        const userRecords = _getAll().filter(r => r.username === username);
        if (userRecords.length === 0) {
            return { games: 0, best: 0, avg: 0 };
        }
        const scores = userRecords.map(r => r.score);
        return {
            games: userRecords.length,
            best: Math.max(...scores),
            avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        };
    }

    /**
     * 取得指定玩家的最高分
     * @param {string} username
     * @returns {number}
     */
    function getHighScore(username) {
        return getStats(username).best;
    }

    /**
     * 格式化日期時間
     * @param {string} isoString
     * @returns {string}
     */
    function formatDate(isoString) {
        const d = new Date(isoString);
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    /**
     * 格式化時長（秒 → 字串）
     * @param {number} seconds
     * @returns {string}
     */
    function formatDuration(seconds) {
        if (seconds < 60) return `${seconds}s`;
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}m ${s}s`;
    }

    return { add, getByUser, getLeaderboard, getStats, getHighScore, formatDate, formatDuration };
})();
