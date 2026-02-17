/* ============================================
   e2e-test.js — 端到端自動化測試
   使用 Puppeteer + Microsoft Edge 進行測試
   ============================================ */

const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

// 截圖存放目錄
const SCREENSHOT_DIR = path.join(__dirname, 'test-screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR);

const URL = 'http://localhost:3000';

// 尋找 Chrome 瀏覽器路徑
function findChromePath() {
    const paths = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ];
    for (const p of paths) {
        if (fs.existsSync(p)) return p;
    }
    return null;
}

async function run() {
    const chromePath = findChromePath();
    if (!chromePath) {
        console.error('❌ 找不到 Google Chrome，請確認已安裝');
        process.exit(1);
    }
    console.log(`✅ 找到 Chrome: ${chromePath}`);

    const browser = await puppeteer.launch({
        executablePath: chromePath,
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });

    let passed = 0;
    let failed = 0;

    function log(step, status, msg) {
        const icon = status === 'PASS' ? '✅' : '❌';
        console.log(`${icon} 步驟 ${step}: ${msg}`);
        if (status === 'PASS') passed++;
        else failed++;
    }

    try {
        // ========== 步驟 1：登入畫面 ==========
        await page.goto(URL, { waitUntil: 'networkidle0', timeout: 10000 });

        const loginScreen = await page.$('#login-screen.active');
        const title = await page.$eval('.gradient-title', el => el.textContent);
        const usernameInput = await page.$('#username-input');
        const passwordInput = await page.$('#password-input');
        const loginBtn = await page.$('#login-btn');
        const registerBtn = await page.$('#register-btn');

        if (loginScreen && title.includes('Neon Snake') && usernameInput && passwordInput && loginBtn && registerBtn) {
            log(1, 'PASS', '登入畫面正確顯示（標題、輸入框、按鈕）');
        } else {
            log(1, 'FAIL', '登入畫面元素缺失');
        }
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-login-screen.png'), fullPage: true });

        // ========== 步驟 2：註冊 ==========
        await page.type('#username-input', 'TestPlayer');
        await page.type('#password-input', '1234');
        await page.click('#register-btn');
        await page.waitForSelector('#game-screen.active', { timeout: 3000 });

        const gameScreenActive = await page.$('#game-screen.active');
        if (gameScreenActive) {
            log(2, 'PASS', '註冊成功，跳轉到遊戲畫面');
        } else {
            log(2, 'FAIL', '註冊後未跳轉到遊戲畫面');
        }
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-after-register.png'), fullPage: true });

        // ========== 步驟 3：遊戲畫面驗證 ==========
        const navUser = await page.$eval('#nav-username', el => el.textContent);
        const canvas = await page.$('#game-canvas');
        const overlay = await page.$('#game-overlay:not(.hidden)');
        const startBtn2 = await page.$('#start-btn');
        const scoreEl = await page.$('#current-score');

        if (navUser === 'TestPlayer' && canvas && overlay && startBtn2 && scoreEl) {
            log(3, 'PASS', `遊戲畫面正確（使用者: ${navUser}，Canvas、覆蓋層、分數顯示正常）`);
        } else {
            log(3, 'FAIL', `遊戲畫面元素缺失（navUser=${navUser}）`);
        }
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-game-screen.png'), fullPage: true });

        // ========== 步驟 4：開始遊戲 ==========
        await page.click('#start-btn');
        await new Promise(r => setTimeout(r, 2000)); // 等 2 秒讓遊戲運行

        const overlayHidden = await page.$('#game-overlay.hidden');
        if (overlayHidden) {
            log(4, 'PASS', '遊戲已開始（覆蓋層已隱藏）');
        } else {
            log(4, 'FAIL', '遊戲未正常開始');
        }
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-game-running.png'), fullPage: true });

        // ========== 步驟 5：前往記錄頁面 ==========
        await page.click('#nav-records-btn');
        await page.waitForSelector('#records-screen.active', { timeout: 3000 });

        const recordsActive = await page.$('#records-screen.active');
        const statGames = await page.$('#stat-games');
        if (recordsActive && statGames) {
            log(5, 'PASS', '記錄畫面正確顯示');
        } else {
            log(5, 'FAIL', '記錄畫面元素缺失');
        }
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-records-screen.png'), fullPage: true });

        // ========== 步驟 6：登出 ==========
        await page.click('#nav-logout-btn-records');
        await page.waitForSelector('#login-screen.active', { timeout: 3000 });

        const loginAgain = await page.$('#login-screen.active');
        if (loginAgain) {
            log(6, 'PASS', '登出成功，返回登入畫面');
        } else {
            log(6, 'FAIL', '登出後未返回登入畫面');
        }
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-after-logout.png'), fullPage: true });

    } catch (err) {
        console.error(`\n❌ 測試過程中發生錯誤: ${err.message}`);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'error.png'), fullPage: true });
        failed++;
    } finally {
        await browser.close();
    }

    // 結果摘要
    console.log('\n' + '='.repeat(50));
    console.log(`📊 測試結果: ${passed} 通過 / ${failed} 失敗 / 共 ${passed + failed} 項`);
    console.log('='.repeat(50));
    console.log(`📸 截圖已儲存至: ${SCREENSHOT_DIR}`);

    process.exit(failed > 0 ? 1 : 0);
}

run();
