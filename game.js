// 游戏常量
const GRID_SIZE = 4;
const CELL_SIZE = 106.25;
const CELL_GAP = 15;
const WIN_NUMBER = 2048;

// 游戏状态
let grid;
let score = 0;
let bestScore = 0;
let hasWon = false;
let gameOver = false;

// DOM 元素
const gameBoard = document.getElementById('game-board');
const scoreElement = document.getElementById('score');
const bestScoreElement = document.getElementById('best-score');
const gameOverlay = document.getElementById('game-overlay');
const victoryOverlay = document.getElementById('victory-overlay');
const finalScoreElement = document.getElementById('final-score');

// 初始化游戏
function initGame() {
    // 加载最高分
    bestScore = parseInt(localStorage.getItem('bestScore')) || 0;
    bestScoreElement.textContent = bestScore;
    
    // 创建网格
    createGrid();
    
    // 开始新游戏
    newGame();
}

// 创建网格容器
function createGrid() {
    const gridContainer = document.createElement('div');
    gridContainer.className = 'grid-container';
    
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
        const cell = document.createElement('div');
        cell.className = 'grid-cell';
        gridContainer.appendChild(cell);
    }
    
    gameBoard.appendChild(gridContainer);
}

// 开始新游戏
function newGame() {
    grid = createEmptyGrid();
    score = 0;
    hasWon = false;
    gameOver = false;
    
    updateScore();
    hideOverlays();
    
    // 添加初始方块
    addRandomTile();
    addRandomTile();
    
    renderGrid();
}

// 创建空网格
function createEmptyGrid() {
    return Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(0));
}

// 添加随机方块
function addRandomTile() {
    const emptyCells = [];
    
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            if (grid[row][col] === 0) {
                emptyCells.push({ row, col });
            }
        }
    }
    
    if (emptyCells.length > 0) {
        const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        grid[randomCell.row][randomCell.col] = Math.random() < 0.9 ? 2 : 4;
    }
}

// 渲染网格
function renderGrid() {
    // 清除现有方块
    const tiles = gameBoard.querySelectorAll('.tile');
    tiles.forEach(tile => tile.remove());
    
    // 渲染每个方块
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            const value = grid[row][col];
            if (value !== 0) {
                createTile(value, row, col);
            }
        }
    }
}

// 创建方块元素
function createTile(value, row, col) {
    const tile = document.createElement('div');
    tile.className = `tile tile-${value}`;
    tile.textContent = value;
    
    // 计算位置
    const x = col * (CELL_SIZE + CELL_GAP) + CELL_GAP;
    const y = row * (CELL_SIZE + CELL_GAP) + CELL_GAP;
    
    tile.style.left = `${x}px`;
    tile.style.top = `${y}px`;
    
    gameBoard.appendChild(tile);
}

// 移动方块
function move(direction) {
    if (gameOver || (hasWon && !confirm('继续挑战更高分数吗？'))) {
        return;
    }
    
    let moved = false;
    
    switch (direction) {
        case 'up':
            moved = moveUp();
            break;
        case 'down':
            moved = moveDown();
            break;
        case 'left':
            moved = moveLeft();
            break;
        case 'right':
            moved = moveRight();
            break;
    }
    
    if (moved) {
        setTimeout(() => {
            addRandomTile();
            renderGrid();
            
            // 检查胜利条件
            checkWin();
            
            // 检查游戏结束
            if (!canMove()) {
                gameOver = true;
                showGameOver();
            }
        }, 150);
    }
}

// 向上移动
function moveUp() {
    let moved = false;
    
    for (let col = 0; col < GRID_SIZE; col++) {
        const column = [];
        for (let row = 0; row < GRID_SIZE; row++) {
            if (grid[row][col] !== 0) {
                column.push(grid[row][col]);
            }
        }
        
        const merged = mergeColumn(column);
        
        for (let row = 0; row < GRID_SIZE; row++) {
            const newValue = merged[row] || 0;
            if (grid[row][col] !== newValue) {
                moved = true;
                grid[row][col] = newValue;
            }
        }
    }
    
    return moved;
}

// 向下移动
function moveDown() {
    let moved = false;
    
    for (let col = 0; col < GRID_SIZE; col++) {
        const column = [];
        for (let row = GRID_SIZE - 1; row >= 0; row--) {
            if (grid[row][col] !== 0) {
                column.push(grid[row][col]);
            }
        }
        
        const merged = mergeColumn(column);
        
        for (let row = GRID_SIZE - 1; row >= 0; row--) {
            const newValue = merged[GRID_SIZE - 1 - row] || 0;
            if (grid[row][col] !== newValue) {
                moved = true;
                grid[row][col] = newValue;
            }
        }
    }
    
    return moved;
}

// 向左移动
function moveLeft() {
    let moved = false;
    
    for (let row = 0; row < GRID_SIZE; row++) {
        const rowValues = grid[row].filter(val => val !== 0);
        const merged = mergeColumn(rowValues);
        
        for (let col = 0; col < GRID_SIZE; col++) {
            const newValue = merged[col] || 0;
            if (grid[row][col] !== newValue) {
                moved = true;
                grid[row][col] = newValue;
            }
        }
    }
    
    return moved;
}

// 向右移动
function moveRight() {
    let moved = false;
    
    for (let row = 0; row < GRID_SIZE; row++) {
        const rowValues = [...grid[row]].reverse().filter(val => val !== 0);
        const merged = mergeColumn(rowValues);
        
        for (let col = GRID_SIZE - 1; col >= 0; col--) {
            const newValue = merged[GRID_SIZE - 1 - col] || 0;
            if (grid[row][col] !== newValue) {
                moved = true;
                grid[row][col] = newValue;
            }
        }
    }
    
    return moved;
}

// 合并列/行
function mergeColumn(arr) {
    const merged = [];
    let i = 0;
    
    while (i < arr.length) {
        if (i + 1 < arr.length && arr[i] === arr[i + 1]) {
            // 合并相同数字
            const newValue = arr[i] * 2;
            merged.push(newValue);
            score += newValue;
            i += 2;
        } else {
            merged.push(arr[i]);
            i++;
        }
    }
    
    return merged;
}

// 检查胜利
function checkWin() {
    if (!hasWon) {
        for (let row = 0; row < GRID_SIZE; row++) {
            for (let col = 0; col < GRID_SIZE; col++) {
                if (grid[row][col] === WIN_NUMBER) {
                    hasWon = true;
                    showVictory();
                    updateBestScore();
                    return;
                }
            }
        }
    }
}

// 检查是否还能移动
function canMove() {
    // 检查是否有空位
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            if (grid[row][col] === 0) {
                return true;
            }
        }
    }
    
    // 检查是否有相邻的相同数字
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            const current = grid[row][col];
            
            // 检查右边
            if (col < GRID_SIZE - 1 && grid[row][col + 1] === current) {
                return true;
            }
            
            // 检查下边
            if (row < GRID_SIZE - 1 && grid[row + 1][col] === current) {
                return true;
            }
        }
    }
    
    return false;
}

// 更新分数
function updateScore() {
    scoreElement.textContent = score;
}

// 更新最高分
function updateBestScore() {
    if (score > bestScore) {
        bestScore = score;
        bestScoreElement.textContent = bestScore;
        localStorage.setItem('bestScore', bestScore.toString());
    }
}

// 显示胜利界面
function showVictory() {
    victoryOverlay.style.display = 'flex';
    updateBestScore();
}

// 显示游戏结束界面
function showGameOver() {
    gameOverlay.style.display = 'flex';
    finalScoreElement.textContent = score;
    updateBestScore();
}

// 隐藏所有覆盖层
function hideOverlays() {
    gameOverlay.style.display = 'none';
    victoryOverlay.style.display = 'none';
}

// 继续游戏
function continueGame() {
    hideOverlays();
    hasWon = false;
}

// 键盘事件处理
function handleKeyDown(event) {
    const keyMap = {
        'ArrowUp': 'up',
        'ArrowDown': 'down',
        'ArrowLeft': 'left',
        'ArrowRight': 'right',
        'w': 'up',
        'W': 'up',
        's': 'down',
        'S': 'down',
        'a': 'left',
        'A': 'left',
        'd': 'right',
        'D': 'right'
    };
    
    const direction = keyMap[event.key];
    if (direction) {
        event.preventDefault();
        move(direction);
    }
}

// 触摸事件处理
let touchStartX = 0;
let touchStartY = 0;

function handleTouchStart(event) {
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
}

function handleTouchEnd(event) {
    const touchEndX = event.changedTouches[0].clientX;
    const touchEndY = event.changedTouches[0].clientY;
    
    const deltaX = touchEndX - touchStartX;
    const deltaY = touchEndY - touchStartY;
    
    const minSwipeDistance = 50;
    
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // 水平滑动
        if (Math.abs(deltaX) > minSwipeDistance) {
            move(deltaX > 0 ? 'right' : 'left');
        }
    } else {
        // 垂直滑动
        if (Math.abs(deltaY) > minSwipeDistance) {
            move(deltaY > 0 ? 'down' : 'up');
        }
    }
}

// 初始化事件监听
function initEventListeners() {
    document.addEventListener('keydown', handleKeyDown);
    gameBoard.addEventListener('touchstart', handleTouchStart);
    gameBoard.addEventListener('touchend', handleTouchEnd);
}

// 页面加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    initGame();
    initEventListeners();
});