document.addEventListener('DOMContentLoaded', () => {
    // --- State Variables --- //
    const appParams = {
        calcValue: '0',
        expr: '',
        isPlaying: false
    };

    // --- DOM Elements --- //
    const appContainer = document.getElementById('app');
    const calcDisplay = document.getElementById('calcResult');
    const calcExpr = document.getElementById('calcExpr');
    
    // Keys
    const numKeys = document.querySelectorAll('.num-key');
    const opKeys = document.querySelectorAll('.op-key');
    const actionKeys = document.querySelectorAll('.action-key');
    const equalsKey = document.querySelector('.equals-key');
    
    // Game Elements
    const gameCanvas = document.getElementById('gameCanvas');
    const ctx = gameCanvas.getContext('2d');
    const scoreEl = document.getElementById('score');
    const highScoreEl = document.getElementById('highScore');
    const gameOverMenu = document.getElementById('gameOverMenu');
    const restartBtn = document.getElementById('restartBtn');
    const backBtn = document.getElementById('backBtn');
    
    // D-Pad
    const btnUp = document.getElementById('btnUp');
    const btnDown = document.getElementById('btnDown');
    const btnLeft = document.getElementById('btnLeft');
    const btnRight = document.getElementById('btnRight');

    let highScore = localStorage.getItem('snalculatorHighScore') || 0;
    highScoreEl.innerText = highScore;

    // --- Calculator Logic --- //
    
    function updateDisplay(result = appParams.calcValue, expression = appParams.expr) {
        calcDisplay.innerText = result;
        calcExpr.innerText = expression;
    }

    numKeys.forEach(btn => {
        btn.addEventListener('click', () => {
            const val = btn.getAttribute('data-value');
            if(appParams.isPlaying) return;
            
            if (appParams.calcValue === '0' && val !== '.') {
                appParams.calcValue = val;
            } else {
                if (val === '.' && appParams.calcValue.includes('.')) return;
                appParams.calcValue += val;
            }
            updateDisplay();
        });
    });

    opKeys.forEach(btn => {
        btn.addEventListener('click', () => {
            if(appParams.isPlaying) return;
            const op = btn.getAttribute('data-value');
            if (appParams.calcValue !== '') {
                appParams.expr += appParams.calcValue + ' ' + op + ' ';
                appParams.calcValue = '0';
                updateDisplay();
            }
        });
    });

    actionKeys.forEach(btn => {
        btn.addEventListener('click', () => {
            if(appParams.isPlaying) return;
            const action = btn.getAttribute('data-action');
            if (action === 'clear') {
                appParams.calcValue = '0';
                appParams.expr = '';
            } else if (action === 'delete') {
                if (appParams.calcValue.length > 1) {
                    appParams.calcValue = appParams.calcValue.slice(0, -1);
                } else {
                    appParams.calcValue = '0';
                }
            }
            updateDisplay();
        });
    });

    function calculateResult() {
        if(appParams.isPlaying) return;
        if (appParams.expr === '' && appParams.calcValue === '0') return; // nothing to calculate
        
        const fullExpr = appParams.expr + appParams.calcValue;
        try {
            // Replace visual symbols for JS eval
            const evalExpr = fullExpr.replace(/×/g, '*').replace(/÷/g, '/');
            const result = eval(evalExpr);
            
            // Format result to avoid huge decimals
            const formattedResult = Number.isInteger(result) ? result : parseFloat(result.toFixed(6));
            
            appParams.calcValue = String(formattedResult);
            appParams.expr = fullExpr + ' =';
            updateDisplay();
            
            // Transition to Game after short delay
            setTimeout(() => {
                startTransitionToGame();
            }, 800);
            
        } catch (e) {
            appParams.calcValue = 'Error';
            updateDisplay();
            setTimeout(() => {
                appParams.calcValue = '0';
                appParams.expr = '';
                updateDisplay();
            }, 1500);
        }
    }

    equalsKey.addEventListener('click', calculateResult);
    
    // Keyboard support
    document.addEventListener('keydown', (e) => {
        if(appParams.isPlaying) return;
        
        const key = e.key;
        if (/[0-9.]/.test(key)) {
            const btn = Array.from(numKeys).find(b => b.getAttribute('data-value') === key);
            if(btn) btn.click();
        } else if (['+','-','*','/'].includes(key)) {
            let searchKey = key;
            if (key === '*') searchKey = '×';
            if (key === '/') searchKey = '÷';
            const btn = Array.from(opKeys).find(b => b.getAttribute('data-value') === searchKey || b.getAttribute('data-value') === key);
            if(btn) btn.click();
        } else if (key === 'Enter' || key === '=') {
            e.preventDefault();
            calculateResult();
        } else if (key === 'Backspace') {
            const btn = Array.from(actionKeys).find(b => b.getAttribute('data-action') === 'delete');
            if(btn) btn.click();
        } else if (key === 'Escape') {
            const btn = Array.from(actionKeys).find(b => b.getAttribute('data-action') === 'clear');
            if(btn) btn.click();
        }
    });


    // --- Game Logic --- //
    const gridSize = 15; 
    const tileCount = 20; // 300px / 15px = 20
    
    let snake = [];
    let food = {};
    let dx = 0;
    let dy = 0;
    let score = 0;
    let gameLoop;
    let gameSpeed = 130; 
    let isGameOver = false;

    function startTransitionToGame() {
        if (appParams.isPlaying) return;
        appParams.isPlaying = true;
        
        appContainer.classList.add('playing-game');
        
        // Wait for CSS transition (0.6s), then start game
        setTimeout(() => {
            initGame();
        }, 600);
    }

    function initGame() {
        snake = [
            {x: 10, y: 10},
            {x: 10, y: 11},
            {x: 10, y: 12}
        ];
        dx = 0;
        dy = -1; // Moving up initially
        score = 0;
        isGameOver = false;
        gameSpeed = 150;
        scoreEl.innerText = score;
        gameOverMenu.classList.add('hidden');
        
        spawnFood();
        
        if (gameLoop) clearInterval(gameLoop);
        gameLoop = setInterval(update, gameSpeed);
    }

    function spawnFood() {
        food = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
        // Ensure food doesn't directly spawn on the snake
        for (let part of snake) {
            if (part.x === food.x && part.y === food.y) {
                spawnFood();
            }
        }
    }

    function update() {
        if (isGameOver) return;
        
        // Move Snake
        const head = { x: snake[0].x + dx, y: snake[0].y + dy };
        
        // Wall Collision
        if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
            triggerGameOver();
            return;
        }

        // Self Collision
        for (let part of snake) {
            if (part.x === head.x && part.y === head.y) {
                triggerGameOver();
                return;
            }
        }

        snake.unshift(head); // Add new head

        // Food eating
        if (head.x === food.x && head.y === food.y) {
            score += 10;
            scoreEl.innerText = score;
            if (score > highScore) {
                highScore = score;
                highScoreEl.innerText = highScore;
                localStorage.setItem('snalculatorHighScore', highScore);
            }
            
            // Adjust speed (get faster up to a limit)
            if(gameSpeed > 60) {
                gameSpeed -= 3;
                clearInterval(gameLoop);
                gameLoop = setInterval(update, gameSpeed);
            }
            
            spawnFood();
        } else {
            snake.pop(); // Remove tail if not eating
        }

        draw();
    }

    function draw() {
        // Clear Background
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
        
        // Draw grid lines optional for premium feel (subtle)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i < tileCount; i++) {
            ctx.beginPath();
            ctx.moveTo(i * gridSize, 0);
            ctx.lineTo(i * gridSize, gameCanvas.height);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * gridSize);
            ctx.lineTo(gameCanvas.width, i * gridSize);
            ctx.stroke();
        }

        // Draw Food (Glow effect)
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#f85149';
        ctx.fillStyle = '#f85149';
        ctx.beginPath();
        ctx.arc(food.x * gridSize + gridSize/2, food.y * gridSize + gridSize/2, gridSize/2 - 2, 0, 2 * Math.PI);
        ctx.fill();

        // Draw Snake
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#58a6ff';
        snake.forEach((part, index) => {
            if (index === 0) {
                // Head
                ctx.fillStyle = '#f0f6fc';
                ctx.beginPath();
                ctx.roundRect(part.x * gridSize + 1, part.y * gridSize + 1, gridSize - 2, gridSize - 2, 4);
                ctx.fill();
            } else {
                ctx.fillStyle = '#58a6ff';
                const shrink = (index / snake.length) * 4; // Taper effect
                ctx.beginPath();
                ctx.roundRect(part.x * gridSize + shrink/2 + 1, part.y * gridSize + shrink/2 + 1, gridSize - 2 - shrink, gridSize - 2 - shrink, 4);
                ctx.fill();
            }
        });
        
        // Reset Shadow for next frame
        ctx.shadowBlur = 0;
    }

    function triggerGameOver() {
        isGameOver = true;
        clearInterval(gameLoop);
        gameOverMenu.classList.remove('hidden');
    }

    // Controls
    document.addEventListener('keydown', (e) => {
        if (!appParams.isPlaying || isGameOver) return;
        
        // Prevent default scrolling for arrows
        if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(e.code) > -1) {
            e.preventDefault();
        }

        switch(e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                if (dy !== 1) { dx = 0; dy = -1; }
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                if (dy !== -1) { dx = 0; dy = 1; }
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                if (dx !== 1) { dx = -1; dy = 0; }
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                if (dx !== -1) { dx = 1; dy = 0; }
                break;
        }
    });

    // D-Pad Event listeners
    btnUp.addEventListener('click', () => { if(dy !== 1) {dx=0; dy=-1;} });
    btnDown.addEventListener('click', () => { if(dy !== -1) {dx=0; dy=1;} });
    btnLeft.addEventListener('click', () => { if(dx !== 1) {dx=-1; dy=0;} });
    btnRight.addEventListener('click', () => { if(dx !== -1) {dx=1; dy=0;} });

    // Menu Buttons
    restartBtn.addEventListener('click', () => {
        initGame();
    });

    backBtn.addEventListener('click', () => {
        gameOverMenu.classList.add('hidden');
        appContainer.classList.remove('playing-game');
        appParams.isPlaying = false;
        appParams.calcValue = '0';
        appParams.expr = '';
        updateDisplay();
    });
});
