/* ============================================
   game.js — 貪吃蛇遊戲核心
   Canvas 2D 繪圖、移動控制、碰撞檢測
   ============================================ */

const Game = (() => {
    // ---------- 常量 ----------
    const GRID_SIZE = 20;   // 每格像素
    const GRID_COUNT = 20;  // 20×20 方格
    const BASE_SPEED = 150; // 基礎速度（ms / 幀）
    const SPEED_STEP = 8;   // 每次加速減少的毫秒
    const SPEED_THRESHOLD = 50; // 每得此分加速一次
    const SCORE_PER_FOOD = 10;

    // ---------- 食物類型（隨機蘋果或小動物） ----------
    const FOOD_TYPES = [
        { emoji: '🍎', label: '蘋果' },
        { emoji: '🐭', label: '老鼠' },
        { emoji: '🐸', label: '青蛙' },
        { emoji: '🐛', label: '蟲子' },
        { emoji: '🍇', label: '葡萄' }
    ];

    // ---------- 狀態 ----------
    let canvas, ctx;
    let snake, food, foodType, direction, nextDirection;
    let score, speed, gameLoop;
    let state; // 'idle' | 'playing' | 'paused' | 'over'
    let startTime, elapsed;
    let timerInterval;
    let onGameOver; // 回調函式

    // ---------- 顏色（霓虹風格） ----------
    const COLORS = {
        snakeHead: '#22d3ee',
        snakeBody: '#0891b2',
        snakeGlow: 'rgba(0, 229, 255, 0.4)',
        food: '#d946ef',
        foodGlow: 'rgba(217, 70, 239, 0.5)',
        grid: 'rgba(255, 255, 255, 0.015)',
        eye: '#0f172a'
    };

    /**
     * 初始化遊戲模組
     * @param {HTMLCanvasElement} canvasEl - 遊戲畫布元素
     * @param {Function} gameOverCallback - 遊戲結束時的回調
     */
    function init(canvasEl, gameOverCallback) {
        canvas = canvasEl;
        ctx = canvas.getContext('2d');
        onGameOver = gameOverCallback;
        state = 'idle';

        // 監聽鍵盤
        document.addEventListener('keydown', _handleKeyDown);
    }

    /**
     * 開始新遊戲
     */
    function start() {
        // 初始化蛇（從中央開始，長度 3）
        const midX = Math.floor(GRID_COUNT / 2);
        const midY = Math.floor(GRID_COUNT / 2);
        snake = [
            { x: midX, y: midY },
            { x: midX - 1, y: midY },
            { x: midX - 2, y: midY }
        ];

        direction = 'RIGHT';
        nextDirection = 'RIGHT';
        score = 0;
        speed = BASE_SPEED;
        elapsed = 0;
        startTime = Date.now();

        _spawnFood();
        _updateScoreDisplay();

        state = 'playing';

        // 開始遊戲迴圈
        if (gameLoop) clearInterval(gameLoop);
        gameLoop = setInterval(_tick, speed);

        // 計時器
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            if (state === 'playing') {
                elapsed = Math.floor((Date.now() - startTime) / 1000);
                const timeEl = document.getElementById('play-time');
                if (timeEl) timeEl.textContent = elapsed + 's';
            }
        }, 1000);
    }

    /**
     * 暫停/恢復
     */
    function togglePause() {
        if (state === 'playing') {
            state = 'paused';
            clearInterval(gameLoop);
            gameLoop = null;
        } else if (state === 'paused') {
            state = 'playing';
            gameLoop = setInterval(_tick, speed);
        }
    }

    /**
     * 取得當前狀態
     */
    function getState() {
        return state;
    }

    /**
     * 取得當前分數
     */
    function getScore() {
        return score;
    }

    /**
     * 取得遊玩時長（秒）
     */
    function getDuration() {
        return elapsed || 0;
    }

    // ---------- 遊戲迴圈 ----------
    function _tick() {
        direction = nextDirection;
        _moveSnake();

        if (_checkCollision()) {
            _endGame();
            return;
        }

        if (_checkEat()) {
            score += SCORE_PER_FOOD;
            _updateScoreDisplay();
            _spawnFood();
            _checkSpeedUp();
        } else {
            snake.pop(); // 沒吃到就移除尾巴
        }

        _draw();
    }

    // 移動蛇頭
    function _moveSnake() {
        const head = { ...snake[0] };
        switch (direction) {
            case 'UP': head.y--; break;
            case 'DOWN': head.y++; break;
            case 'LEFT': head.x--; break;
            case 'RIGHT': head.x++; break;
        }
        snake.unshift(head);
    }

    // 碰撞檢測（撞牆、撞自身）
    function _checkCollision() {
        const head = snake[0];
        // 撞牆
        if (head.x < 0 || head.x >= GRID_COUNT || head.y < 0 || head.y >= GRID_COUNT) {
            return true;
        }
        // 撞自身（跳過頭部本身）
        for (let i = 1; i < snake.length; i++) {
            if (snake[i].x === head.x && snake[i].y === head.y) return true;
        }
        return false;
    }

    // 是否吃到食物
    function _checkEat() {
        return snake[0].x === food.x && snake[0].y === food.y;
    }

    // 生成食物（避開蛇身，隨機選擇食物類型）
    function _spawnFood() {
        let pos;
        do {
            pos = {
                x: Math.floor(Math.random() * GRID_COUNT),
                y: Math.floor(Math.random() * GRID_COUNT)
            };
        } while (snake.some(s => s.x === pos.x && s.y === pos.y));
        food = pos;
        // 隨機選擇食物類型
        foodType = FOOD_TYPES[Math.floor(Math.random() * FOOD_TYPES.length)];
    }

    // 速度遞增
    function _checkSpeedUp() {
        const newSpeed = BASE_SPEED - Math.floor(score / SPEED_THRESHOLD) * SPEED_STEP;
        const clampedSpeed = Math.max(newSpeed, 50); // 最快 50ms
        if (clampedSpeed !== speed) {
            speed = clampedSpeed;
            clearInterval(gameLoop);
            gameLoop = setInterval(_tick, speed);
        }
    }

    // 更新分數顯示
    function _updateScoreDisplay() {
        const scoreEl = document.getElementById('current-score');
        if (scoreEl) scoreEl.textContent = score;
    }

    // 遊戲結束
    function _endGame() {
        state = 'over';
        clearInterval(gameLoop);
        clearInterval(timerInterval);
        gameLoop = null;
        timerInterval = null;

        // 最後一幀的繪製（標記碰撞位置）
        _draw();

        if (onGameOver) {
            onGameOver(score, elapsed);
        }
    }

    // ---------- 鍵盤控制 ----------
    function _handleKeyDown(e) {
        if (state !== 'playing') return;

        const key = e.key;
        const map = {
            'ArrowUp': 'UP', 'w': 'UP', 'W': 'UP',
            'ArrowDown': 'DOWN', 's': 'DOWN', 'S': 'DOWN',
            'ArrowLeft': 'LEFT', 'a': 'LEFT', 'A': 'LEFT',
            'ArrowRight': 'RIGHT', 'd': 'RIGHT', 'D': 'RIGHT'
        };

        const newDir = map[key];
        if (!newDir) return;

        // 防止 180 度轉向
        const opposites = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };
        if (newDir !== opposites[direction]) {
            nextDirection = newDir;
            e.preventDefault();
        }
    }

    // ---------- 繪圖 ----------
    function _draw() {
        const w = canvas.width;
        const h = canvas.height;

        // 清空畫布
        ctx.clearRect(0, 0, w, h);

        // 背景
        ctx.fillStyle = 'rgba(2, 6, 23, 0.95)';
        ctx.fillRect(0, 0, w, h);

        // 網格線
        ctx.strokeStyle = COLORS.grid;
        ctx.lineWidth = 0.5;
        for (let i = 0; i <= GRID_COUNT; i++) {
            const pos = i * GRID_SIZE;
            ctx.beginPath();
            ctx.moveTo(pos, 0);
            ctx.lineTo(pos, h);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, pos);
            ctx.lineTo(w, pos);
            ctx.stroke();
        }

        // 繪製食物（帶發光效果）
        _drawFood();

        // 繪製蛇身
        _drawSnake();
    }

    // 繪製食物（使用 emoji 繪製蘋果或小動物）
    function _drawFood() {
        const x = food.x * GRID_SIZE;
        const y = food.y * GRID_SIZE;
        const cx = x + GRID_SIZE / 2;
        const cy = y + GRID_SIZE / 2;

        // 發光光暈背景
        ctx.save();
        ctx.shadowColor = COLORS.foodGlow;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(cx, cy, GRID_SIZE / 2 - 1, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(217, 70, 239, 0.15)';
        ctx.fill();
        ctx.restore();

        // 繪製 emoji 食物
        ctx.save();
        ctx.font = `${GRID_SIZE - 4}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // 微小的脈動動畫
        const pulse = 1 + Math.sin(Date.now() / 200) * 0.08;
        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);
        ctx.fillText(foodType.emoji, 0, 1);
        ctx.restore();
    }

    // 繪製蛇（卡通風格）
    function _drawSnake() {
        // 先繪製身體（從尾到頭），確保頭部在最上層
        for (let i = snake.length - 1; i >= 1; i--) {
            const seg = snake[i];
            const x = seg.x * GRID_SIZE;
            const y = seg.y * GRID_SIZE;

            ctx.save();
            // 身體漸變（頭到尾逐漸變暗）
            const ratio = 1 - (i / snake.length) * 0.5;
            const r = Math.round(34 * ratio);
            const g = Math.round(197 * ratio);
            const b = Math.round(94 * ratio);
            ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;

            // 圓角矩形身體
            const padding = 1;
            const size = GRID_SIZE - padding * 2;
            _roundRect(x + padding, y + padding, size, size, 5);
            ctx.fill();

            // 身體花紋（每隔一節加一個淺色斑點）
            if (i % 2 === 0) {
                ctx.beginPath();
                ctx.arc(x + GRID_SIZE / 2, y + GRID_SIZE / 2, 3, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(144, 238, 144, ${0.4 * ratio})`;
                ctx.fill();
            }
            ctx.restore();
        }

        // 繪製卡通蛇頭
        if (snake.length > 0) {
            _drawCartoonHead(snake[0]);
        }
    }

    // 繪製卡通蛇頭
    function _drawCartoonHead(headSeg) {
        const x = headSeg.x * GRID_SIZE;
        const y = headSeg.y * GRID_SIZE;
        const cx = x + GRID_SIZE / 2;
        const cy = y + GRID_SIZE / 2;
        const headR = GRID_SIZE / 2;

        ctx.save();

        // 蛇頭發光效果
        ctx.shadowColor = 'rgba(34, 197, 94, 0.5)';
        ctx.shadowBlur = 14;

        // 蛇頭底色（圓形）
        ctx.beginPath();
        ctx.arc(cx, cy, headR - 1, 0, Math.PI * 2);
        const headGrad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, headR);
        headGrad.addColorStop(0, '#4ade80');
        headGrad.addColorStop(1, '#16a34a');
        ctx.fillStyle = headGrad;
        ctx.fill();
        ctx.restore();

        // 根據方向計算眼睛和嘴巴位置
        _drawCartoonEyes(cx, cy, headR);
        _drawCartoonMouth(cx, cy, headR);
        _drawCartoonTongue(cx, cy, headR);
    }

    // 繪製卡通大眼睛（白底 + 黑瞳 + 高光）
    function _drawCartoonEyes(cx, cy, headR) {
        const eyeR = 4;    // 眼白半徑
        const pupilR = 2.2; // 瞳孔半徑
        let eye1, eye2;
        // 眼睛偏移量
        const off = headR * 0.38;
        const fwd = headR * 0.25;

        switch (direction) {
            case 'RIGHT':
                eye1 = { x: cx + fwd, y: cy - off };
                eye2 = { x: cx + fwd, y: cy + off };
                break;
            case 'LEFT':
                eye1 = { x: cx - fwd, y: cy - off };
                eye2 = { x: cx - fwd, y: cy + off };
                break;
            case 'UP':
                eye1 = { x: cx - off, y: cy - fwd };
                eye2 = { x: cx + off, y: cy - fwd };
                break;
            case 'DOWN':
                eye1 = { x: cx - off, y: cy + fwd };
                eye2 = { x: cx + off, y: cy + fwd };
                break;
        }

        [eye1, eye2].forEach(eye => {
            // 眼白
            ctx.beginPath();
            ctx.arc(eye.x, eye.y, eyeR, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();

            // 瞳孔（朝行進方向偏移）
            let px = eye.x, py = eye.y;
            const pOff = 1.2;
            if (direction === 'RIGHT') px += pOff;
            else if (direction === 'LEFT') px -= pOff;
            else if (direction === 'UP') py -= pOff;
            else if (direction === 'DOWN') py += pOff;
            ctx.beginPath();
            ctx.arc(px, py, pupilR, 0, Math.PI * 2);
            ctx.fillStyle = '#1e293b';
            ctx.fill();

            // 高光點
            ctx.beginPath();
            ctx.arc(px - 1, py - 1, 0.9, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.fill();
        });
    }

    // 繪製卡通微笑嘴巴
    function _drawCartoonMouth(cx, cy, headR) {
        ctx.save();
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';

        const mouthLen = headR * 0.35;
        let mx, my;

        ctx.beginPath();
        switch (direction) {
            case 'RIGHT':
                mx = cx + headR * 0.55;
                my = cy;
                ctx.arc(mx, my, mouthLen, -0.4, 0.4);
                break;
            case 'LEFT':
                mx = cx - headR * 0.55;
                my = cy;
                ctx.arc(mx, my, mouthLen, Math.PI - 0.4, Math.PI + 0.4);
                break;
            case 'UP':
                mx = cx;
                my = cy - headR * 0.55;
                ctx.arc(mx, my, mouthLen, -Math.PI / 2 - 0.4, -Math.PI / 2 + 0.4);
                break;
            case 'DOWN':
                mx = cx;
                my = cy + headR * 0.55;
                ctx.arc(mx, my, mouthLen, Math.PI / 2 - 0.4, Math.PI / 2 + 0.4);
                break;
        }
        ctx.stroke();
        ctx.restore();
    }

    // 繪製伸出的小舌頭
    function _drawCartoonTongue(cx, cy, headR) {
        ctx.save();
        ctx.fillStyle = '#f87171';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 0.6;

        const tongueLen = headR * 0.55;
        const tongueW = 2;
        // 舌頭擺動
        const wave = Math.sin(Date.now() / 150) * 1.5;

        ctx.beginPath();
        switch (direction) {
            case 'RIGHT': {
                const tx = cx + headR - 1;
                const ty = cy + wave;
                ctx.moveTo(tx, ty - tongueW);
                ctx.quadraticCurveTo(tx + tongueLen, ty + wave, tx + tongueLen * 0.5, ty + tongueW + 1);
                ctx.lineTo(tx, ty + tongueW);
                // 舌頭分叉
                ctx.moveTo(tx + tongueLen * 0.5, ty + tongueW + 1);
                ctx.lineTo(tx + tongueLen * 0.7, ty - 2);
                ctx.moveTo(tx + tongueLen * 0.5, ty + tongueW + 1);
                ctx.lineTo(tx + tongueLen * 0.7, ty + tongueW + 3);
                break;
            }
            case 'LEFT': {
                const tx = cx - headR + 1;
                const ty = cy + wave;
                ctx.moveTo(tx, ty - tongueW);
                ctx.quadraticCurveTo(tx - tongueLen, ty + wave, tx - tongueLen * 0.5, ty + tongueW + 1);
                ctx.lineTo(tx, ty + tongueW);
                ctx.moveTo(tx - tongueLen * 0.5, ty + tongueW + 1);
                ctx.lineTo(tx - tongueLen * 0.7, ty - 2);
                ctx.moveTo(tx - tongueLen * 0.5, ty + tongueW + 1);
                ctx.lineTo(tx - tongueLen * 0.7, ty + tongueW + 3);
                break;
            }
            case 'UP': {
                const tx = cx + wave;
                const ty = cy - headR + 1;
                ctx.moveTo(tx - tongueW, ty);
                ctx.quadraticCurveTo(tx + wave, ty - tongueLen, tx + tongueW + 1, ty - tongueLen * 0.5);
                ctx.lineTo(tx + tongueW, ty);
                ctx.moveTo(tx + tongueW + 1, ty - tongueLen * 0.5);
                ctx.lineTo(tx - 2, ty - tongueLen * 0.7);
                ctx.moveTo(tx + tongueW + 1, ty - tongueLen * 0.5);
                ctx.lineTo(tx + tongueW + 3, ty - tongueLen * 0.7);
                break;
            }
            case 'DOWN': {
                const tx = cx + wave;
                const ty = cy + headR - 1;
                ctx.moveTo(tx - tongueW, ty);
                ctx.quadraticCurveTo(tx + wave, ty + tongueLen, tx + tongueW + 1, ty + tongueLen * 0.5);
                ctx.lineTo(tx + tongueW, ty);
                ctx.moveTo(tx + tongueW + 1, ty + tongueLen * 0.5);
                ctx.lineTo(tx - 2, ty + tongueLen * 0.7);
                ctx.moveTo(tx + tongueW + 1, ty + tongueLen * 0.5);
                ctx.lineTo(tx + tongueW + 3, ty + tongueLen * 0.7);
                break;
            }
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    // 圓角矩形工具
    function _roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    /**
     * 銷毀（清理事件監聽）
     */
    function destroy() {
        document.removeEventListener('keydown', _handleKeyDown);
        clearInterval(gameLoop);
        clearInterval(timerInterval);
    }

    return { init, start, togglePause, getState, getScore, getDuration, destroy };
})();
