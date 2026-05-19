// 游戏常量配置
const TRACK_COUNT = 4;
const TILE_HEIGHT = 125;
const GAME_HEIGHT = 500;
const INITIAL_SPEED = 2; // 初始下落速度（像素/帧）
const SPEED_INCREMENT = 0.3; // 每级速度增加量
const SPEED_LEVEL_THRESHOLD = 10; // 每多少分提升一级速度

// 游戏状态
let score = 0;
let bestScore = 0;
let currentSpeed = INITIAL_SPEED;
let speedLevel = 1;
let gameRunning = false;
let animationId = null;
let tiles = [];

// DOM 元素
const scoreElement = document.getElementById('score');
const bestScoreElement = document.getElementById('best-score');
const speedLevelElement = document.getElementById('speed-level');
const gameOverlay = document.getElementById('game-overlay');
const finalScoreElement = document.getElementById('final-score');
const tracks = [];

// 初始化轨道数组
for (let i = 0; i < TRACK_COUNT; i++) {
    tracks.push(document.getElementById(`track-${i}`));
}

/**
 * 初始化游戏
 */
function initGame() {
    // 加载最高分
    bestScore = parseInt(localStorage.getItem('pianoTilesBestScore')) || 0;
    bestScoreElement.textContent = bestScore;
    
    // 开始新游戏
    restartGame();
}

/**
 * 重新开始游戏
 */
function restartGame() {
    // 停止当前游戏
    stopGame();
    
    // 重置状态
    score = 0;
    currentSpeed = INITIAL_SPEED;
    speedLevel = 1;
    tiles = [];
    
    // 更新UI
    updateScore();
    updateSpeedLevel();
    
    // 清空轨道
    tracks.forEach(track => {
        while (track.firstChild) {
            track.removeChild(track.firstChild);
        }
    });
    
    // 隐藏游戏结束界面
    gameOverlay.style.display = 'none';
    
    // 生成初始方块（填满游戏区域）
    generateInitialTiles();
    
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
 * 生成初始方块
 */
function generateInitialTiles() {
    const tilesPerTrack = Math.ceil(GAME_HEIGHT / TILE_HEIGHT) + 1;
    
    for (let trackIndex = 0; trackIndex < TRACK_COUNT; trackIndex++) {
        for (let i = 0; i < tilesPerTrack; i++) {
            const y = -TILE_HEIGHT * i;
            const isBlack = Math.random() < 0.25; // 25%概率生成黑块
            createTile(trackIndex, y, isBlack);
        }
    }
    
    // 确保每一行至少有一个黑块（避免无解情况）
    ensureValidInitialState();
}

/**
 * 确保初始状态有效（每一行至少有一个黑块）
 */
function ensureValidInitialState() {
    const rows = Math.ceil(GAME_HEIGHT / TILE_HEIGHT);
    
    for (let row = 0; row < rows; row++) {
        let hasBlack = false;
        for (let trackIndex = 0; trackIndex < TRACK_COUNT; trackIndex++) {
            const y = -TILE_HEIGHT * row;
            const tile = tiles.find(t => t.trackIndex === trackIndex && Math.abs(t.y - y) < 1);
            if (tile && tile.isBlack) {
                hasBlack = true;
                break;
            }
        }
        
        // 如果这一行没有黑块，随机选择一个轨道生成黑块
        if (!hasBlack) {
            const randomTrack = Math.floor(Math.random() * TRACK_COUNT);
            const y = -TILE_HEIGHT * row;
            
            // 找到这一行的白块并转换为黑块
            const tile = tiles.find(t => t.trackIndex === randomTrack && Math.abs(t.y - y) < 1);
            if (tile) {
                tile.isBlack = true;
                tile.element.classList.remove('white');
                tile.element.classList.add('black');
            }
        }
    }
}

/**
 * 创建方块元素
 */
function createTile(trackIndex, y, isBlack) {
    const tile = document.createElement('div');
    tile.className = `tile ${isBlack ? 'black' : 'white'}`;
    tile.style.top = `${y}px`;
    
    // 添加点击事件
    tile.addEventListener('click', () => handleTileClick(tile, trackIndex, isBlack));
    
    // 添加到DOM
    tracks[trackIndex].appendChild(tile);
    
    // 保存到tiles数组
    tiles.push({
        element: tile,
        trackIndex,
        y,
        isBlack
    });
}

/**
 * 处理方块点击
 */
function handleTileClick(tileElement, trackIndex, isBlack) {
    if (!gameRunning) return;
    
    if (isBlack) {
        // 点击黑块：消除并得分
        score += 1;
        updateScore();
        checkSpeedIncrease();
        
        // 添加点击动画
        tileElement.classList.add('clicked');
        
        // 从数组和DOM中移除
        setTimeout(() => {
            tileElement.remove();
            tiles = tiles.filter(t => t.element !== tileElement);
        }, 150);
    } else {
        // 点击白块：游戏结束
        gameOver();
    }
}

/**
 * 更新分数显示
 */
function updateScore() {
    scoreElement.textContent = score;
}

/**
 * 更新速度等级显示
 */
function updateSpeedLevel() {
    speedLevelElement.textContent = speedLevel;
}

/**
 * 检查是否需要提升速度
 */
function checkSpeedIncrease() {
    const newLevel = Math.floor(score / SPEED_LEVEL_THRESHOLD) + 1;
    if (newLevel > speedLevel) {
        speedLevel = newLevel;
        currentSpeed = INITIAL_SPEED + (speedLevel - 1) * SPEED_INCREMENT;
        updateSpeedLevel();
    }
}

/**
 * 游戏主循环
 */
function gameLoop() {
    if (!gameRunning) return;
    
    // 更新所有方块位置
    tiles.forEach(tile => {
        tile.y += currentSpeed;
        tile.element.style.top = `${tile.y}px`;
        
        // 检查黑块是否落到底部
        if (tile.isBlack && tile.y >= GAME_HEIGHT) {
            gameOver();
        }
    });
    
    // 移除超出屏幕顶部的方块
    tiles = tiles.filter(tile => tile.y < GAME_HEIGHT + TILE_HEIGHT);
    
    // 生成新方块（当最上面的方块进入屏幕时）
    const topMostTile = tiles.reduce((min, t) => Math.min(min, t.y), Infinity);
    if (topMostTile > -TILE_HEIGHT) {
        generateNewRow();
    }
    
    // 继续循环
    animationId = requestAnimationFrame(gameLoop);
}

/**
 * 生成新的一行方块
 */
function generateNewRow() {
    const blackTrackIndex = Math.floor(Math.random() * TRACK_COUNT);
    
    for (let trackIndex = 0; trackIndex < TRACK_COUNT; trackIndex++) {
        const isBlack = trackIndex === blackTrackIndex;
        createTile(trackIndex, -TILE_HEIGHT, isBlack);
    }
}

/**
 * 游戏结束
 */
function gameOver() {
    stopGame();
    
    // 更新最高分
    if (score > bestScore) {
        bestScore = score;
        bestScoreElement.textContent = bestScore;
        localStorage.setItem('pianoTilesBestScore', bestScore.toString());
    }
    
    // 显示游戏结束界面
    finalScoreElement.textContent = score;
    gameOverlay.style.display = 'flex';
}

/**
 * 页面加载完成后初始化
 */
document.addEventListener('DOMContentLoaded', () => {
    initGame();
});