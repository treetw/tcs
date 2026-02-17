/* ============================================
   auth.js — 登入/註冊模組
   使用 localStorage 管理使用者帳號資料
   ============================================ */

const Auth = (() => {
    const STORAGE_KEY = 'neonSnake_users';
    const SESSION_KEY = 'neonSnake_session';

    // 簡易雜湊（非安全用途，僅供展示）
    function _simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash |= 0;
        }
        return 'h_' + Math.abs(hash).toString(36);
    }

    // 取得所有使用者
    function _getUsers() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch {
            return [];
        }
    }

    // 儲存使用者列表
    function _saveUsers(users) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    }

    /**
     * 註冊新帳號
     * @param {string} username
     * @param {string} password
     * @returns {{ success: boolean, message: string }}
     */
    function register(username, password) {
        username = username.trim();
        if (!username) return { success: false, message: '請輸入使用者名稱' };
        if (username.length > 20) return { success: false, message: '名稱不可超過 20 字元' };
        if (password.length < 4) return { success: false, message: '密碼至少需 4 個字元' };

        const users = _getUsers();
        if (users.find(u => u.username === username)) {
            return { success: false, message: '此名稱已被使用' };
        }

        users.push({ username, password: _simpleHash(password) });
        _saveUsers(users);

        // 註冊後自動登入
        _setSession(username);
        return { success: true, message: '註冊成功' };
    }

    /**
     * 登入
     * @param {string} username
     * @param {string} password
     * @returns {{ success: boolean, message: string }}
     */
    function login(username, password) {
        username = username.trim();
        if (!username || !password) return { success: false, message: '請填寫所有欄位' };

        const users = _getUsers();
        const user = users.find(u => u.username === username);
        if (!user) return { success: false, message: '找不到此使用者' };
        if (user.password !== _simpleHash(password)) {
            return { success: false, message: '密碼不正確' };
        }

        _setSession(username);
        return { success: true, message: '登入成功' };
    }

    // 建立登入狀態
    function _setSession(username) {
        const session = {
            username,
            loginTime: new Date().toISOString()
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }

    /**
     * 登出
     */
    function logout() {
        localStorage.removeItem(SESSION_KEY);
    }

    /**
     * 取得目前登入的使用者
     * @returns {{ username: string, loginTime: string } | null}
     */
    function getCurrentUser() {
        try {
            return JSON.parse(localStorage.getItem(SESSION_KEY));
        } catch {
            return null;
        }
    }

    /**
     * 是否已登入
     * @returns {boolean}
     */
    function isLoggedIn() {
        return getCurrentUser() !== null;
    }

    return { register, login, logout, getCurrentUser, isLoggedIn };
})();
