// 游戏常量配置
const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 450;
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 12;
const PADDLE_SPEED = 8;
const BALL_RADIUS = 8;
const BALL_SPEED = 5;
const BRICK_ROWS = 5;
const BRICK_COLS = 10;
const BRICK_WIDTH = 55;
const BRICK_HEIGHT = 25;
const BRICK_PADDING = 5;
const BRICK_OFFSET_TOP = 40;
const BRICK_OFFSET_LEFT = 20;

// 砖块颜色配置（按行）
const BRICK_COLORS = [
    '#ff6b6b', // 红色
    '#feca57', // 黄色
    '#48dbfb', // 蓝色
    '#1dd1a1', // 绿色
    '#ff9ff3'  // 粉色
];

const BRICK_SCORES = [50, 40, 30, 20, 10]; // 每行砖块分数

// 游戏状态
let score = 0;
let bestScore = 0;
let gameRunning = false;
let animationId = null;

// 游戏对象
let paddle = {
    x: CANVAS_WIDTH / 2 - PADDLE_WIDTH / 2,
    y: CANVAS_HEIGHT - 40,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    speed: PADDLE_SPEED,
    dx: 0
};

let ball = {
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT - 60,
    radius: BALL_RADIUS,
    speed: BALL_SPEED,
    dx: BALL_SPEED,
    dy: -BALL_SPEED
};

let bricks = [];

// DOM 元素
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const bestScoreElement = document.getElementById('best-score');
const gameOverlay = document.getElementById('game-overlay');
const victoryOverlay = document.getElementById('victory-overlay');
const finalScoreElement = document.getElementById('final-score');
const victoryScoreElement = document.getElementById('victory-score');

// 键盘状态
const keys = {
    left: false,
    right: false
};

/**
 * 初始化游戏
 */
function initGame() {
    // 设置画布尺寸
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    
    // 加载最高分
    bestScore = parseInt(localStorage.getItem('breakoutBestScore')) || 0;
    bestScoreElement.textContent = bestScore;
    
    // 初始化砖块
    initBricks();
    
    // 开始新游戏
    restartGame();
}

/**
 * 初始化砖块数组
 */
function initBricks() {
    bricks = [];
    for (let row = 0; row < BRICK_ROWS; row++) {
        bricks[row] = [];
        for (let col = 0; col < BRICK_COLS; col++) {
            bricks[row][col] = {
                x: BRICK_OFFSET_LEFT + col * (BRICK_WIDTH + BRICK_PADDING),
                y: BRICK_OFFSET_TOP + row * (BRICK_HEIGHT + BRICK_PADDING),
                width: BRICK_WIDTH,
                height: BRICK_HEIGHT,
                color: BRICK_COLORS[row],
                score: BRICK_SCORES[row],
                visible: true
            };
        }
    }
}

/**
 * 重新开始游戏
 */
function restartGame() {
    // 停止当前游戏
    stopGame();
    
    // 重置状态
    score = 0;
    updateScore();
    
    // 重置挡板位置
    paddle.x = CANVAS_WIDTH / 2 - PADDLE_WIDTH / 2;
    paddle.dx = 0;
    
    // 重置球位置和速度
    ball.x = CANVAS_WIDTH / 2;
    ball.y = CANVAS_HEIGHT - 60;
    ball.dx = BALL_SPEED * (Math.random() > 0.5 ? 1 : -1);
    ball.dy = -BALL_SPEED;
    
    // 重新初始化砖块
    initBricks();
    
    // 隐藏覆盖层
    gameOverlay.style.display = 'none';
    victoryOverlay.style.display = 'none';
    
    // 开始游戏循环
    gameRunning = true;
    gameLoop();
}

/**
 * 停止游戏
 */
function stopGame() {
    gameRunning = false;
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
}

/**
 * 更新分数显示
 */
function updateScore() {
    scoreElement.textContent = score;
}

/**
 * 游戏主循环
 */
function gameLoop() {
    if (!gameRunning) return;
    
    // 清空画布
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // 更新游戏对象
    updatePaddle();
    updateBall();
    checkCollisions();
    
    // 绘制游戏对象
    drawBricks();
    drawPaddle();
    drawBall();
    
    // 检查胜利条件
    checkWin();
    
    // 继续循环
    animationId = requestAnimationFrame(gameLoop);
}

/**
 * 更新挡板位置
 */
function updatePaddle() {
    // 键盘控制
    if (keys.left && paddle.x > 0) {
        paddle.x -= paddle.speed;
    }
    if (keys.right && paddle.x < CANVAS_WIDTH - paddle.width) {
        paddle.x += paddle.speed;
    }
}

/**
 * 更新球位置
 */
function updateBall() {
    ball.x += ball.dx;
    ball.y += ball.dy;
    
    // 左右墙壁碰撞
    if (ball.x - ball.radius < 0 || ball.x + ball.radius > CANVAS_WIDTH) {
        ball.dx = -ball.dx;
    }
    
    // 顶部墙壁碰撞
    if (ball.y - ball.radius < 0) {
        ball.dy = -ball.dy;
    }
    
    // 底部（游戏结束）
    if (ball.y + ball.radius > CANVAS_HEIGHT) {
        gameOver();
    }
}

/**
 * 碰撞检测
 */
function checkCollisions() {
    // 球与挡板碰撞
    if (
        ball.y + ball.radius > paddle.y &&
        ball.y - ball.radius < paddle.y + paddle.height &&
        ball.x > paddle.x &&
        ball.x < paddle.x + paddle.width
    ) {
        // 根据击中挡板的位置调整反弹角度
        const hitPos = (ball.x - paddle.x) / paddle.width;
        const angle = (hitPos - 0.5) * Math.PI * 0.7; // -63° 到 63°
        const speed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
        
        ball.dx = speed * Math.sin(angle);
        ball.dy = -Math.abs(speed * Math.cos(angle));
        ball.y = paddle.y - ball.radius;
    }
    
    // 球与砖块碰撞
    for (let row = 0; row < BRICK_ROWS; row++) {
        for (let col = 0; col < BRICK_COLS; col++) {
            const brick = bricks[row][col];
            if (brick.visible) {
                if (
                    ball.x + ball.radius > brick.x &&
                    ball.x - ball.radius < brick.x + brick.width &&
                    ball.y + ball.radius > brick.y &&
                    ball.y - ball.radius < brick.y + brick.height
                ) {
                    // 消除砖块
                    brick.visible = false;
                    score += brick.score;
                    updateScore();
                    
                    // 反弹球
                    // 判断碰撞方向
                    const overlapLeft = ball.x + ball.radius - brick.x;
                    const overlapRight = brick.x + brick.width - (ball.x - ball.radius);
                    const overlapTop = ball.y + ball.radius - brick.y;
                    const overlapBottom = brick.y + brick.height - (ball.y - ball.radius);
                    
                    const minOverlapX = Math.min(overlapLeft, overlapRight);
                    const minOverlapY = Math.min(overlapTop, overlapBottom);
                    
                    if (minOverlapX < minOverlapY) {
                        ball.dx = -ball.dx;
                    } else {
                        ball.dy = -ball.dy;
                    }
                }
            }
        }
    }
}

/**
 * 检查胜利条件
 */
function checkWin() {
    for (let row = 0; row < BRICK_ROWS; row++) {
        for (let col = 0; col < BRICK_COLS; col++) {
            if (bricks[row][col].visible) {
                return; // 还有砖块，继续游戏
            }
        }
    }
    
    // 所有砖块都被消除，游戏胜利
    victory();
}

/**
 * 游戏胜利
 */
function victory() {
    stopGame();
    
    if (score > bestScore) {
        bestScore = score;
        bestScoreElement.textContent = bestScore;
        localStorage.setItem('breakoutBestScore', bestScore.toString());
    }
    
    victoryScoreElement.textContent = score;
    victoryOverlay.style.display = 'flex';
}

/**
 * 游戏结束
 */
function gameOver() {
    stopGame();
    
    if (score > bestScore) {
        bestScore = score;
        bestScoreElement.textContent = bestScore;
        localStorage.setItem('breakoutBestScore', bestScore.toString());
    }
    
    finalScoreElement.textContent = score;
    gameOverlay.style.display = 'flex';
}

/**
 * 绘制砖块
 */
function drawBricks() {
    for (let row = 0; row < BRICK_ROWS; row++) {
        for (let col = 0; col < BRICK_COLS; col++) {
            const brick = bricks[row][col];
            if (brick.visible) {
                // 绘制砖块主体
                ctx.fillStyle = brick.color;
                ctx.beginPath();
                ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 4);
                ctx.fill();
                
                // 绘制砖块高光效果
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.beginPath();
                ctx.roundRect(brick.x + 2, brick.y + 2, brick.width - 4, brick.height / 3, 2);
                ctx.fill();
            }
        }
    }
}

/**
 * 绘制挡板
 */
function drawPaddle() {
    // 绘制挡板阴影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.roundRect(paddle.x + 3, paddle.y + 3, paddle.width, paddle.height, 6);
    ctx.fill();
    
    // 绘制挡板主体
    const gradient = ctx.createLinearGradient(paddle.x, paddle.y, paddle.x, paddle.y + paddle.height);
    gradient.addColorStop(0, '#4facfe');
    gradient.addColorStop(1, '#00f2fe');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(paddle.x, paddle.y, paddle.width, paddle.height, 6);
    ctx.fill();
}

/**
 * 绘制球
 */
function drawBall() {
    // 绘制球阴影
    ctx.beginPath();
    ctx.arc(ball.x + 2, ball.y + 2, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fill();
    
    // 绘制球主体
    const gradient = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 0, ball.x, ball.y, ball.radius);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(1, '#e0e0e0');
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
}

/**
 * 键盘事件处理
 */
function handleKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        keys.left = true;
    }
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        keys.right = true;
    }
}

function handleKeyUp(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        keys.left = false;
    }
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        keys.right = false;
    }
}

/**
 * 鼠标事件处理
 */
function handleMouseMove(event) {
    if (!gameRunning) return;
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const mouseX = (event.clientX - rect.left) * scaleX;
    
    paddle.x = mouseX - paddle.width / 2;
    
    // 边界限制
    if (paddle.x < 0) paddle.x = 0;
    if (paddle.x > CANVAS_WIDTH - paddle.width) {
        paddle.x = CANVAS_WIDTH - paddle.width;
    }
}

/**
 * 初始化事件监听
 */
function initEventListeners() {
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    canvas.addEventListener('mousemove', handleMouseMove);
}

/**
 * 页面加载完成后初始化
 */
document.addEventListener('DOMContentLoaded', () => {
    initGame();
    initEventListeners();
});