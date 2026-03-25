// Block Blast Game - Complete Mobile Puzzle Game
class BlockBlastGame {
    constructor() {
        // Initialize game state
        this.gridSize = 8;
        this.grid = [];
        this.currentPieces = [];
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('blockBlastHighScore') || '0');
        this.gamesPlayed = parseInt(localStorage.getItem('blockBlastGamesPlayed') || '0');
        this.combo = 0;
        this.isPaused = false;
        this.isGameOver = false;
        this.soundEnabled = localStorage.getItem('blockBlastSound') !== 'false';
        this.musicEnabled = localStorage.getItem('blockBlastMusic') !== 'false';
        this.currentSkin = localStorage.getItem('blockBlastSkin') || 'classic';
        this.draggedPiece = null;
        this.bombMode = false;
        this.bombTargetCell = null;
        this.powerUps = {
            undo: -1, // Unlimited
            bomb: 3
        };
        // AdMob Configuration
        this.adConfig = {
            appId: 'ca-app-pub-8072621104959145~8911768687',
            bannerId: 'ca-app-pub-8072621104959145/2039238571',
            rewardedId: 'ca-app-pub-8072621104959145/2442429806',
            interstitialId: 'ca-app-pub-8072621104959145/6121686914',
            testMode: false
        };
        this.graphicsQuality = localStorage.getItem('blockBlastGraphicsQuality') || 'high';
        document.documentElement.setAttribute('data-graphics', this.graphicsQuality);
        
        // High Score Breakthrough Tracking
        this.sessionStartHighScore = this.highScore;
        this.highScoreAchievedInSession = false;
        this.lastGameState = null;
        this.eventListenersSetup = false;
        this.cellElements = [];
        this.previewedCells = [];
        this.rainbowPreviewedCells = [];
        this.bombPreviewedCells = [];
        this.dragFrame = null;
        this.pendingDragPosition = null;
        this.lastDragClientX = 0;
        this.lastDragClientY = 0;
        this.lastPreviewOrigin = null;
        this.dragGridMetrics = null;
        this.isCoarsePointer = window.matchMedia('(pointer: coarse), (hover: none)').matches;
        this.dragLift = this.isCoarsePointer ? 42 : 24;
        this.audioContext = null;
        this.masterGain = null;
        this.musicGain = null;
        this.musicOscillators = [];
        this.musicLfo = null;
        this.musicLfoGain = null;
        this.musicActive = false;
        this.soundBuffers = new Map();
        this.soundBufferPromises = new Map();
        this.soundFiles = {
            placeClick: 'u_2fbuaev0zn-select-sound-121244.mp3',
            comboMilestone: 'A_sound_when_we_hit__#2-1774375498152.mp3',
            backgroundMusic: 'bgm.mp3'
        };
        this.comboMilestoneTimer = null;
        this.loadingDuration = this.isCoarsePointer ? 1200 : 1800;
        this.piecePalette = {
            blue: { base: '#2f6cff', edge: '#7ea7ff', shadow: '#1a3aa8' },
            green: { base: '#38df3f', edge: '#8fff8b', shadow: '#1c8e26' },
            purple: { base: '#a85cff', edge: '#d7a4ff', shadow: '#6c2dc8' },
            yellow: { base: '#ffcb21', edge: '#ffe98c', shadow: '#c28c00' },
            cyan: { base: '#34d7ff', edge: '#9ff0ff', shadow: '#1188ae' },
            orange: { base: '#ff6b2d', edge: '#ffb17c', shadow: '#b84312' },
            red: { base: '#ef4b43', edge: '#ff9d96', shadow: '#a92522' }
        };
        this.paletteKeys = Object.keys(this.piecePalette);
        this.cacheElements();
        
        // Initialize loading screen
        this.initializeLoadingScreen();
        
        // Block shapes (Tetris-style pieces)
        this.blockShapes = [
            // Single block
            [[1]],
            // 2x1 horizontal
            [[1, 1]],
            // 2x1 vertical
            [[1], [1]],
            // 2x2 square
            [[1, 1], [1, 1]],
            // L-shape
            [[1, 0], [1, 1]],
            // Reverse L-shape
            [[0, 1], [1, 1]],
            // T-shape
            [[1, 1, 1], [0, 1, 0]],
            // 3x1 horizontal
            [[1, 1, 1]],
            // 3x1 vertical
            [[1], [1], [1]],
            // Z-shape
            [[1, 1, 0], [0, 1, 1]],
            // Reverse Z-shape
            [[0, 1, 1], [1, 1, 0]],
            // Plus shape
            [[0, 1, 0], [1, 1, 1], [0, 1, 0]],
            // Corner shape
            [[1, 1, 0], [1, 0, 0]],
            // 4x1 line
            [[1], [1], [1], [1]],
            // 3x2 L
            [[1, 0, 0], [1, 1, 1]],
            // 3x2 reverse L
            [[0, 0, 1], [1, 1, 1]]
        ];
        
        this.init();
    }
    
    init() {
        this.bindHandlers();
        this.cacheElements();
        this.initializeGrid();
        this.setupEventListeners();
        this.updateUI();
        this.setupAds();
        this.showScreen('mainMenu');
    }

    bindHandlers() {
        if (this.boundHandlers) return;

        this.boundHandlers = {
            touchStart: this.handleTouchStart.bind(this),
            touchMove: this.handleTouchMove.bind(this),
            touchEnd: this.handleTouchEnd.bind(this),
            mouseDown: this.handleMouseDown.bind(this),
            mouseMove: this.handleMouseMove.bind(this),
            mouseUp: this.handleMouseUp.bind(this),
            gridClick: this.handleGridClick.bind(this),
            bombPointerMove: this.handleBombPointerMove.bind(this),
            clearBombHighlight: this.clearBombHighlight.bind(this),
            preventContextMenu: (e) => e.preventDefault()
        };
    }

    cacheElements() {
        this.loadingScreenElement = document.getElementById('loadingScreen');
        this.appElement = document.getElementById('app');
        this.gridElement = document.getElementById('gameGrid');
        this.gameBoardElement = document.querySelector('.game-board');
        this.piecesAreaElement = document.getElementById('piecesArea');
        this.highScoreHudElement = document.getElementById('highScoreHud');
        this.currentScoreElement = document.getElementById('currentScore');
        this.comboStreakBannerElement = document.getElementById('comboStreakBanner');
        this.comboStreakValueElement = document.getElementById('comboStreakValue');
    }
    
    initializeGrid() {
        this.grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(null));
    }
    
    setupEventListeners() {
        if (this.eventListenersSetup) return;

        // Touch events for mobile
        document.addEventListener('touchstart', this.boundHandlers.touchStart, { passive: false });
        document.addEventListener('touchmove', this.boundHandlers.touchMove, { passive: false });
        document.addEventListener('touchend', this.boundHandlers.touchEnd, { passive: false });
        
        // Mouse events for desktop
        document.addEventListener('mousedown', this.boundHandlers.mouseDown);
        document.addEventListener('mousemove', this.boundHandlers.mouseMove);
        document.addEventListener('mouseup', this.boundHandlers.mouseUp);
        
        if (this.gridElement) {
            this.gridElement.addEventListener('click', this.boundHandlers.gridClick);
            this.gridElement.addEventListener('mousemove', this.boundHandlers.bombPointerMove);
            this.gridElement.addEventListener('touchmove', this.boundHandlers.bombPointerMove, { passive: true });
            this.gridElement.addEventListener('mouseleave', this.boundHandlers.clearBombHighlight);
        }
        
        // Prevent context menu on mobile
        document.addEventListener('contextmenu', this.boundHandlers.preventContextMenu);
        window.addEventListener('resize', () => {
            this.dragGridMetrics = null;
        });

        this.eventListenersSetup = true;
    }
    
    // Grid cell click handler for bomb mode
    handleGridClick(e) {
        const cell = e.target.closest('.grid-cell');
        if (this.bombMode && cell) {
            const cellId = cell.id;
            const cellIndex = parseInt(cellId.replace('cell-', ''));
            const x = cellIndex % this.gridSize;
            const y = Math.floor(cellIndex / this.gridSize);
            
            this.executeBomb(x, y);
        }
    }

    handleBombPointerMove(e) {
        if (!this.bombMode) return;

        const point = e.touches ? e.touches[0] : e;
        const target = e.touches
            ? document.elementFromPoint(point.clientX, point.clientY)
            : e.target;
        const cell = target && target.closest('.grid-cell');

        if (!cell) {
            this.clearBombHighlight();
            return;
        }

        this.highlightBombArea(cell);
    }
    
    // Loading Screen Methods
    initializeLoadingScreen() {
        // Show loading screen immediately
        const loadingScreen = this.loadingScreenElement;
        const app = this.appElement;

        if (!loadingScreen || !app) {
            return;
        }

        document.documentElement.style.setProperty('--loading-duration', `${this.loadingDuration}ms`);
        
        // Hide main app initially
        app.style.display = 'none';
        loadingScreen.style.display = 'flex';
        
        // Start loading timer
        setTimeout(() => {
            this.hideLoadingScreen();
        }, this.loadingDuration);
    }
    
    hideLoadingScreen() {
        const loadingScreen = this.loadingScreenElement;
        const app = this.appElement;

        if (!loadingScreen || !app) {
            this.initializeGame();
            return;
        }
        
        // Fade out loading screen
        loadingScreen.style.opacity = '0';
        
        setTimeout(() => {
            loadingScreen.style.display = 'none';
            app.style.display = 'block';
            
            // Initialize game after loading
            this.initializeGame();
        }, 250);
    }
    
    initializeGame() {
        this.cacheElements();
        this.initializeGrid();
        this.preloadSoundAssets();
        this.generateNewPieces();
        this.updateUI();
        this.renderGrid();
        this.renderPieces();
    }
    
    // Touch event handlers
    handleTouchStart(e) {
        const touch = e.touches[0];
        const element = document.elementFromPoint(touch.clientX, touch.clientY);
        
        if (element && element.closest('.piece')) {
            e.preventDefault();
            this.startDrag(element.closest('.piece'), touch.clientX, touch.clientY);
        }
    }
    
    handleTouchMove(e) {
        if (this.draggedPiece) {
            e.preventDefault();
            const touch = e.touches[0];
            this.updateDrag(touch.clientX, touch.clientY);
        }
    }
    
    handleTouchEnd(e) {
        if (this.draggedPiece) {
            e.preventDefault();
            this.endDrag();
        }
    }
    
    // Mouse event handlers
    handleMouseDown(e) {
        if (e.target.closest('.piece')) {
            this.startDrag(e.target.closest('.piece'), e.clientX, e.clientY);
        }
    }
    
    handleMouseMove(e) {
        if (this.draggedPiece) {
            this.updateDrag(e.clientX, e.clientY);
        }
    }
    
    handleMouseUp(e) {
        if (this.draggedPiece) {
            this.endDrag();
        }
    }
    
    startDrag(pieceElement, clientX, clientY) {
        const pieceIndex = parseInt(pieceElement.dataset.pieceIndex);
        if (!Number.isInteger(pieceIndex) || !this.currentPieces[pieceIndex]) return;

        const pieceGrid = pieceElement.querySelector('.piece-grid');
        const pieceRect = (pieceGrid || pieceElement).getBoundingClientRect();
        const pieceData = this.currentPieces[pieceIndex];
        this.draggedPiece = {
            sourceElement: pieceElement,
            index: pieceIndex,
            shape: pieceData.shape,
            color: pieceData.color,
            dragWidth: pieceRect.width,
            dragHeight: pieceRect.height,
            offsetX: clientX - pieceRect.left,
            offsetY: clientY - pieceRect.top
        };
        this.lastDragClientX = clientX;
        this.lastDragClientY = clientY;
        this.lastPreviewOrigin = null;
        this.dragGridMetrics = this.getGridMetrics();
        
        // Keep a tray placeholder while a full-color clone follows the pointer.
        const ghostPiece = this.createGhostPiece(pieceElement);
        this.draggedPiece.ghostElement = ghostPiece;
        pieceElement.parentNode.insertBefore(ghostPiece, pieceElement);

        const dragElement = this.createDragPiece(pieceElement, pieceRect);
        this.draggedPiece.dragElement = dragElement;
        pieceElement.classList.add('source-dragging');
        this.updateDrag(clientX, clientY);
    }
    
    createGhostPiece(originalPiece) {
        const ghost = originalPiece.cloneNode(true);
        ghost.classList.add('ghost-piece');
        return ghost;
    }

    createDragPiece(originalPiece, pieceRect) {
        const pieceGrid = originalPiece.querySelector('.piece-grid');
        const dragPiece = document.createElement('div');
        dragPiece.classList.add('drag-visual');
        if (pieceGrid) {
            dragPiece.appendChild(pieceGrid.cloneNode(true));
        } else {
            dragPiece.appendChild(originalPiece.cloneNode(true));
        }
        dragPiece.style.width = `${pieceRect.width}px`;
        dragPiece.style.height = `${pieceRect.height}px`;
        dragPiece.style.left = `${pieceRect.left}px`;
        dragPiece.style.top = `${pieceRect.top}px`;
        document.body.appendChild(dragPiece);
        return dragPiece;
    }
    
    updateDrag(clientX, clientY) {
        if (!this.draggedPiece) return;

        this.lastDragClientX = clientX;
        this.lastDragClientY = clientY;
        this.pendingDragPosition = { clientX, clientY };

        if (!this.dragFrame) {
            this.dragFrame = requestAnimationFrame(() => this.applyDragUpdate());
        }
    }

    applyDragUpdate() {
        this.dragFrame = null;
        if (!this.draggedPiece || !this.pendingDragPosition) return;

        const { clientX, clientY } = this.pendingDragPosition;
        const piece = this.draggedPiece;
        const dragLeft = clientX - piece.offsetX;
        const dragTop = clientY - piece.offsetY - this.dragLift;
        if (piece.dragElement) {
            piece.dragElement.style.left = `${dragLeft}px`;
            piece.dragElement.style.top = `${dragTop}px`;
        }

        const gridMetrics = this.dragGridMetrics || this.getGridMetrics();
        if (!gridMetrics) return;

        const { gridRect, cellSize } = gridMetrics;
        const gridX = Math.round((dragLeft - gridRect.left) / cellSize);
        const gridY = Math.round((dragTop - gridRect.top) / cellSize);

        if (dragLeft <= gridRect.right &&
            dragLeft + piece.dragWidth >= gridRect.left &&
            dragTop <= gridRect.bottom &&
            dragTop + piece.dragHeight >= gridRect.top) {
            const previewChanged = !this.lastPreviewOrigin ||
                this.lastPreviewOrigin.x !== gridX ||
                this.lastPreviewOrigin.y !== gridY;

            if (previewChanged) {
                this.showPlacementPreview(gridX, gridY, piece.shape);
                this.lastPreviewOrigin = { x: gridX, y: gridY };
            }
        } else {
            this.lastPreviewOrigin = null;
            if (this.previewedCells.length > 0) {
                this.clearPlacementPreview();
            }
        }
    }

    getGridMetrics() {
        if (!this.gridElement) {
            this.cacheElements();
        }

        if (!this.gridElement) return null;

        const gridRect = this.gridElement.getBoundingClientRect();
        return {
            gridRect,
            cellSize: gridRect.width / this.gridSize
        };
    }
    
    endDrag() {
        if (!this.draggedPiece) return;
        
        if (this.dragFrame) {
            cancelAnimationFrame(this.dragFrame);
            this.applyDragUpdate();
        }

        const piece = this.draggedPiece;
        const gridMetrics = this.dragGridMetrics || this.getGridMetrics();
        const gridRect = gridMetrics ? gridMetrics.gridRect : null;
        const cellSize = gridMetrics ? gridMetrics.cellSize : 0;
        const clientX = this.lastDragClientX;
        const clientY = this.lastDragClientY;
        const dragLeft = clientX - piece.offsetX;
        const dragTop = clientY - piece.offsetY - this.dragLift;
        
        let piecePlaced = false;
        
        if (gridRect &&
            dragLeft <= gridRect.right &&
            dragLeft + piece.dragWidth >= gridRect.left &&
            dragTop <= gridRect.bottom &&
            dragTop + piece.dragHeight >= gridRect.top) {
            
            const gridX = Math.round((dragLeft - gridRect.left) / cellSize);
            const gridY = Math.round((dragTop - gridRect.top) / cellSize);
            
            if (this.canPlacePiece(gridX, gridY, piece.shape)) {
                this.placePiece(gridX, gridY, piece.shape, piece.index);
                piecePlaced = true;
            }
        }
        
        // Remove ghost piece if placed, otherwise restore original
        const ghostPiece = piece.ghostElement;
        if (ghostPiece) {
            ghostPiece.remove();
        }

        if (piece.dragElement) {
            piece.dragElement.remove();
        }

        piece.sourceElement.classList.remove('source-dragging');
        
        this.clearPlacementPreview();
        this.draggedPiece = null;
        this.pendingDragPosition = null;
        this.lastPreviewOrigin = null;
        this.dragGridMetrics = null;
    }
    
    showPlacementPreview(gridX, gridY, shape) {
        if (!this.canPlacePiece(gridX, gridY, shape)) {
            this.clearPlacementPreview();
            return;
        }

        const nextPreview = [];
        const virtualGrid = this.grid.map(row => [...row]);
        
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x] === 1) {
                    const cellX = gridX + x;
                    const cellY = gridY + y;

                    if (cellX >= 0 && cellX < this.gridSize &&
                        cellY >= 0 && cellY < this.gridSize) {
                        const cellIndex = cellY * this.gridSize + cellX;
                        nextPreview.push(cellIndex);
                        virtualGrid[cellY][cellX] = 'preview'; // Temporary mark to check completion
                    }
                }
            }
        }

        // Check for completed lines in the virtual grid
        const nextRainbowPreview = [];
        const rowsToHighlight = [];
        const colsToHighlight = [];

        // Check rows
        for (let y = 0; y < this.gridSize; y++) {
            if (virtualGrid[y].every(cell => cell !== null)) {
                rowsToHighlight.push(y);
            }
        }

        // Check columns
        for (let x = 0; x < this.gridSize; x++) {
            let columnFull = true;
            for (let y = 0; y < this.gridSize; y++) {
                if (virtualGrid[y][x] === null) {
                    columnFull = false;
                    break;
                }
            }
            if (columnFull) {
                colsToHighlight.push(x);
            }
        }

        // Collect all cell indices for highlighted lines
        rowsToHighlight.forEach(y => {
            for (let x = 0; x < this.gridSize; x++) {
                nextRainbowPreview.push(y * this.gridSize + x);
            }
        });

        colsToHighlight.forEach(x => {
            for (let y = 0; y < this.gridSize; y++) {
                const cellIndex = y * this.gridSize + x;
                if (!nextRainbowPreview.includes(cellIndex)) {
                    nextRainbowPreview.push(cellIndex);
                }
            }
        });

        this.updateCellClassList(this.previewedCells, nextPreview, 'preview');
        this.previewedCells = nextPreview;

        this.updateCellClassList(this.rainbowPreviewedCells, nextRainbowPreview, 'rainbow-preview');
        this.rainbowPreviewedCells = nextRainbowPreview;
    }
    
    clearPlacementPreview() {
        this.updateCellClassList(this.previewedCells, [], 'preview');
        this.previewedCells = [];
        this.updateCellClassList(this.rainbowPreviewedCells, [], 'rainbow-preview');
        this.rainbowPreviewedCells = [];
    }

    updateCellClassList(previousCells, nextCells, className) {
        const nextSet = new Set(nextCells);

        previousCells.forEach((cellIndex) => {
            if (!nextSet.has(cellIndex) && this.cellElements[cellIndex]) {
                this.cellElements[cellIndex].classList.remove(className);
            }
        });

        nextCells.forEach((cellIndex) => {
            if (this.cellElements[cellIndex]) {
                this.cellElements[cellIndex].classList.add(className);
            }
        });
    }
    
    canPlacePiece(gridX, gridY, shape) {
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x] === 1) {
                    const cellX = gridX + x;
                    const cellY = gridY + y;
                    
                    if (cellX < 0 || cellX >= this.gridSize || 
                        cellY < 0 || cellY >= this.gridSize || 
                        this.grid[cellY][cellX] !== null) {
                        return false;
                    }
                }
            }
        }
        return true;
    }
    
    placePiece(gridX, gridY, shape, pieceIndex) {
        // Save game state for undo
        this.saveGameState();
        const pieceColor = this.currentPieces[pieceIndex].color;
        const impactCenter = this.getShapeScreenCenter(gridX, gridY, shape);
        
        // Place the piece on the grid
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x] === 1) {
                    const cellX = gridX + x;
                    const cellY = gridY + y;
                    this.grid[cellY][cellX] = pieceColor;
                    
                    const cellIndex = cellY * this.gridSize + cellX;
                    const cellElement = this.cellElements[cellIndex];
                    if (cellElement) {
                        cellElement.classList.add('filled');
                        this.applyBlockTheme(cellElement, pieceColor);
                        this.addTransientClass(cellElement, 'juice-pop-cell', 280);
                    }
                }
            }
        }
        
        // Remove the used piece
        this.currentPieces.splice(pieceIndex, 1);
        
        // Check for completed lines
        const clearedLines = this.checkAndClearLines();
        
        // Update combo state
        if (clearedLines > 0) {
            this.combo++;
        } else {
            this.combo = 0;
        }
        
        // Calculate score with combo multiplier (Starts at 2x bonus on 3rd combo)
        let comboMultiplier = 1;
        if (this.combo >= 3) {
            comboMultiplier = this.combo - 1; // 3x combo gives 2x points, 4x gives 3x points, etc.
        }
        
        const baseScore = shape.flat().filter(cell => cell === 1).length * 10;
        const lineBonus = clearedLines * 100;
        const totalScore = (baseScore + lineBonus) * comboMultiplier;
        
        this.score += totalScore;
        
        // Show score popup
        this.showScorePopup(totalScore);

        // Check for new high score
        if (this.score > this.sessionStartHighScore && !this.highScoreAchievedInSession && this.sessionStartHighScore > 0) {
            this.highScoreAchievedInSession = true;
            this.showHighScoreBanner();
        }
        
        // Generate new pieces if needed
        if (this.currentPieces.length === 0) {
            this.generateNewPieces();
        }
        
        // Check game over
        if (!this.canPlaceAnyPiece()) {
            this.gameOver();
        }
        
        // Update UI
        this.updateUI();
        this.renderPieces();
        
        if (this.graphicsQuality === 'high') {
            this.createImpactBurst(impactCenter.x, impactCenter.y, pieceColor, clearedLines > 0 ? 18 : 10);
            this.pulseScoreDisplay(clearedLines > 0 ? 'big' : 'light');
            this.flashBoard(clearedLines > 0 ? 'big' : 'light');
        } else {
            // Minimal animations for low graphics
            this.pulseScoreDisplay('light');
        }
        
        this.triggerHaptic(clearedLines > 0 ? [16, 24, 20] : 10);
        this.playSound('place');

        if (this.isComboMilestone(this.combo)) {
            this.showComboMilestone(this.combo);
            this.playSound('comboMilestone');
            this.triggerHaptic([20, 24, 20, 28]);
        }
    }
    
    checkAndClearLines() {
        let clearedLines = 0;
        const rowsToClear = [];
        const colsToClear = [];
        
        // Check rows
        for (let y = 0; y < this.gridSize; y++) {
            if (this.grid[y].every((cell) => cell !== null)) {
                rowsToClear.push(y);
            }
        }
        
        // Check columns
        for (let x = 0; x < this.gridSize; x++) {
            let columnFull = true;
            for (let y = 0; y < this.gridSize; y++) {
                if (this.grid[y][x] === null) {
                    columnFull = false;
                    break;
                }
            }
            if (columnFull) {
                colsToClear.push(x);
            }
        }
        
        // Clear rows
        rowsToClear.forEach(y => {
            this.clearRow(y);
            clearedLines++;
        });
        
        // Clear columns
        colsToClear.forEach(x => {
            this.clearColumn(x);
            clearedLines++;
        });
        
        if (clearedLines > 0) {
            this.triggerHaptic([18, 22, 18]);
            this.playSound('clear');
            this.renderGrid();
        }
        
        return clearedLines;
    }
    
    setupAds() {
        console.log('Initializing Ads with App ID:', this.adConfig.appId);
        // This is where you would initialize native AdMob if using Capacitor/Cordova
        // For now, we'll manage the web-view banner visibility
        this.showBannerAd();
    }

    showBannerAd() {
        const banner = document.getElementById('bannerAdContainer');
        if (banner) {
            banner.style.display = 'flex';
            console.log('Loading Banner Ad:', this.adConfig.bannerId);
        }
    }

    hideBannerAd() {
        const banner = document.getElementById('bannerAdContainer');
        if (banner) {
            banner.style.display = 'none';
        }
    }

    showInterstitialAd() {
        console.log('Requesting Interstitial Ad Unit:', this.adConfig.interstitialId);
        // Create and show premium interstitial ad mockup in the web view
        const existingAd = document.querySelector('.interstitial-ad-overlay');
        if (existingAd) return;
        
        const adElement = document.createElement('div');
        adElement.className = 'interstitial-ad-overlay';
        adElement.style.cssText = `
            position: fixed;
            inset: 0;
            background: #0f122f;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            z-index: 6000;
            color: white;
            padding: 2rem;
            text-align: center;
            font-family: 'Poppins', sans-serif;
            animation: fadeIn 0.3s ease-out;
        `;
        adElement.innerHTML = `
            <div style="width: 100%; max-width: 400px; display: flex; flex-direction: column; align-items: center;">
                <div style="font-size: 1.25rem; font-weight: 600; margin-bottom: 2rem; color: #7287d8;">ADVERTISEMENT</div>
                
                <div style="width: 100%; height: 320px; background: #1a2046; border-radius: 20px; border: 2px solid #2d366b; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative;">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">📱</div>
                    <div style="font-size: 1.1rem; color: #fff; font-weight: 500;">Block Blast Mobile Ad</div>
                    <div style="font-size: 0.8rem; color: #7287d8; margin-top: 0.5rem;">INTERSTITIAL UNIT ID: ${this.adConfig.interstitialId}</div>
                    
                    <button id="closeAdBtn" style="position: absolute; top: -15px; right: -15px; width: 40px; height: 40px; border-radius: 50%; background: #ff5252; border: 4px solid #0f122f; color: white; display: none; align-items: center; justify-content: center; cursor: pointer; font-size: 20px; font-weight: bold;">✕</button>
                </div>
                
                <div id="adTimer" style="margin-top: 2rem; font-size: 1rem; color: #7287d8;">Closing in <span id="adCountdown">3</span>...</div>
            </div>
        `;
        
        document.body.appendChild(adElement);
        
        let timeLeft = 3;
        const timerInterval = setInterval(() => {
            timeLeft--;
            const cdEl = document.getElementById('adCountdown');
            if (cdEl) cdEl.innerText = timeLeft;
            
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                const closeBtn = document.getElementById('closeAdBtn');
                const timerEl = document.getElementById('adTimer');
                if (timerEl) timerEl.innerHTML = '<span style="color: #4cd137;">Ad Complete!</span>';
                if (closeBtn) {
                    closeBtn.style.display = 'flex';
                    closeBtn.onclick = () => {
                        adElement.style.opacity = '0';
                        adElement.style.transition = 'opacity 0.2s ease';
                        setTimeout(() => adElement.remove(), 200);
                    };
                }
            }
        }, 1000);
    }

    watchAdToContinue() {
        console.log('Requesting Rewarded Ad Unit:', this.adConfig.rewardedId);
        // Mocking the premium rewarded ad experience in the web view
        const adElement = document.createElement('div');
        adElement.className = 'rewarded-ad-overlay';
        adElement.style.cssText = `
            position: fixed;
            inset: 0;
            background: rgba(10, 15, 38, 0.98);
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            z-index: 4000;
            color: white;
            text-align: center;
            font-family: 'Poppins', sans-serif;
        `;
        adElement.innerHTML = `
            <div style="width: 100%; max-width: 320px; padding: 2rem;">
                <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">🎮 Reward Loading</div>
                <div style="font-size: 1rem; color: #7287d8; margin-bottom: 2rem;">Watch video to continue playing</div>
                
                <div style="width: 100%; height: 180px; background: #273161; border-radius: 20px; border: 2px solid #39457d; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center;">
                    <div id="rewardProgress" style="position: absolute; left: 0; top: 0; bottom: 0; width: 0%; background: linear-gradient(90deg, #5da2d4, #71c2ed); transition: width 0.1s linear;"></div>
                    <div style="z-index: 10; font-size: 3rem;">📺</div>
                </div>

                <div id="rewardTimer" style="margin-top: 1.5rem; font-size: 1.1rem; font-weight: 600; color: #ffd229;">AD UNIT ID: ${this.adConfig.rewardedId}</div>
                <div style="margin-top: 0.5rem; font-size: 0.9rem; opacity: 0.6;">Reward granted in <span id="rewardCountdown">5</span>s</div>
            </div>
        `;
        
        document.body.appendChild(adElement);
        
        let progress = 0;
        const duration = 5000; // 5 seconds duration for the simulation
        const step = 100;
        const interval = setInterval(() => {
            progress += (step / duration) * 100;
            const progressEl = document.getElementById('rewardProgress');
            const cdEl = document.getElementById('rewardCountdown');
            if (progressEl) progressEl.style.width = `${progress}%`;
            if (cdEl) cdEl.innerText = Math.ceil((100 - progress) / 20);
            
            if (progress >= 100) {
                clearInterval(interval);
                setTimeout(() => {
                    adElement.style.opacity = '0';
                    adElement.style.transition = 'opacity 0.3s ease';
                    setTimeout(() => {
                        adElement.remove();
                        this.handleRewardGranted();
                    }, 300);
                }, 500);
            }
        }, step);
    }

    handleRewardGranted() {
        console.log('Reward granted! Clearing grid and continuing...');
        this.isGameOver = false;
        this.hideModal('gameOverModal');
        
        // Phase 1: Cascade clear animation on all filled cells
        let delayBase = 0;
        const totalCells = this.gridSize * this.gridSize;
        
        for (let i = 0; i < totalCells; i++) {
            const y = Math.floor(i / this.gridSize);
            const x = i % this.gridSize;
            const cellElement = this.cellElements[i];
            
            if (this.grid[y][x] !== null && cellElement) {
                // Diagonal delay for a sweeping effect
                const delay = (x + y) * 20;
                setTimeout(() => {
                    cellElement.classList.add('clearing');
                    if (this.graphicsQuality === 'high') {
                        const rect = cellElement.getBoundingClientRect();
                        this.createImpactBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, this.grid[y][x], 4);
                    }
                }, delay);
            }
            
            // Internal state reset
            this.grid[y][x] = null;
        }

        // Phase 2: Complete the reset after animation finishes
        setTimeout(() => {
            this.renderGrid();
            this.generateNewPieces();
            this.renderPieces();
            this.updateUI();
            this.playSound('continue');
            this.triggerHaptic([20, 25, 20]);
        }, 600);
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) modal.classList.remove('active');
    }
    
    clearRow(row) {
        for (let x = 0; x < this.gridSize; x++) {
            const cellIndex = row * this.gridSize + x;
            const cellElement = this.cellElements[cellIndex];
            if (cellElement) {
                cellElement.classList.add('clearing');
                setTimeout(() => {
                    cellElement.classList.remove('filled', 'clearing');
                    cellElement.removeAttribute('style');
                }, 500);
            }
        }
        this.grid[row] = Array(this.gridSize).fill(null);
    }
    
    clearColumn(col) {
        for (let y = 0; y < this.gridSize; y++) {
            const cellIndex = y * this.gridSize + col;
            const cellElement = this.cellElements[cellIndex];
            if (cellElement) {
                cellElement.classList.add('clearing');
                setTimeout(() => {
                    cellElement.classList.remove('filled', 'clearing');
                    cellElement.removeAttribute('style');
                }, 500);
            }
            this.grid[y][col] = null;
        }
    }
    
    canPlaceAnyPiece() {
        for (const piece of this.currentPieces) {
            for (let y = 0; y < this.gridSize; y++) {
                for (let x = 0; x < this.gridSize; x++) {
                    if (this.canPlacePiece(x, y, piece.shape)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    getOccupiedCellCount() {
        return this.grid.reduce((total, row) => (
            total + row.filter(cell => cell !== null).length
        ), 0);
    }

    getPlaceableShapes() {
        return this.blockShapes.filter((shape) => {
            for (let y = 0; y < this.gridSize; y++) {
                for (let x = 0; x < this.gridSize; x++) {
                    if (this.canPlacePiece(x, y, shape)) {
                        return true;
                    }
                }
            }
            return false;
        });
    }

    getShapeSignature(shape) {
        return shape.map(row => row.join('')).join('|');
    }

    evaluatePlacementScore(gridX, gridY, shape) {
        const placementCells = [];
        const touchedRows = new Map();
        const touchedCols = new Map();
        let score = 0;

        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x] !== 1) continue;

                const cellX = gridX + x;
                const cellY = gridY + y;
                placementCells.push({ x: cellX, y: cellY });
                touchedRows.set(cellY, (touchedRows.get(cellY) || 0) + 1);
                touchedCols.set(cellX, (touchedCols.get(cellX) || 0) + 1);
                score += 6;

                const neighbors = [
                    [1, 0],
                    [-1, 0],
                    [0, 1],
                    [0, -1]
                ];

                neighbors.forEach(([dx, dy]) => {
                    const nextX = cellX + dx;
                    const nextY = cellY + dy;
                    if (
                        nextX < 0 || nextX >= this.gridSize ||
                        nextY < 0 || nextY >= this.gridSize ||
                        this.grid[nextY][nextX] !== null
                    ) {
                        score += 5;
                    }
                });
            }
        }

        touchedRows.forEach((placedCount, rowIndex) => {
            const filledBefore = this.grid[rowIndex].filter(cell => cell !== null).length;
            const filledAfter = filledBefore + placedCount;
            const spacesLeft = this.gridSize - filledAfter;
            if (spacesLeft === 0) {
                score += 240;
            } else if (spacesLeft === 1) {
                score += 120;
            } else if (spacesLeft === 2) {
                score += 70;
            }
        });

        touchedCols.forEach((placedCount, colIndex) => {
            let filledBefore = 0;
            for (let y = 0; y < this.gridSize; y++) {
                if (this.grid[y][colIndex] !== null) {
                    filledBefore++;
                }
            }

            const filledAfter = filledBefore + placedCount;
            const spacesLeft = this.gridSize - filledAfter;
            if (spacesLeft === 0) {
                score += 240;
            } else if (spacesLeft === 1) {
                score += 120;
            } else if (spacesLeft === 2) {
                score += 70;
            }
        });

        return score;
    }

    getAdaptiveShapeCandidates() {
        const candidates = [];

        this.getPlaceableShapes().forEach((shape) => {
            let bestScore = -Infinity;

            for (let y = 0; y < this.gridSize; y++) {
                for (let x = 0; x < this.gridSize; x++) {
                    if (!this.canPlacePiece(x, y, shape)) continue;
                    const score = this.evaluatePlacementScore(x, y, shape);
                    if (score > bestScore) {
                        bestScore = score;
                    }
                }
            }

            if (bestScore > -Infinity) {
                candidates.push({
                    shape,
                    score: bestScore,
                    signature: this.getShapeSignature(shape)
                });
            }
        });

        return candidates.sort((a, b) => b.score - a.score);
    }

    pickAdaptiveShape(candidates, usedSignatures = new Set()) {
        const filteredCandidates = candidates.filter(candidate => !usedSignatures.has(candidate.signature));
        const pool = (filteredCandidates.length > 0 ? filteredCandidates : candidates).slice(0, 6);
        if (pool.length === 0) return null;

        const totalWeight = pool.reduce((sum, candidate, index) => sum + Math.max(1, 8 - index), 0);
        let roll = Math.random() * totalWeight;

        for (let index = 0; index < pool.length; index++) {
            const weight = Math.max(1, 8 - index);
            roll -= weight;
            if (roll <= 0) {
                return pool[index].shape;
            }
        }

        return pool[0].shape;
    }
    
    generateNewPieces() {
        this.currentPieces = [];

        const occupiedCells = this.getOccupiedCellCount();
        const halfFullThreshold = Math.ceil((this.gridSize * this.gridSize) / 2);
        const placeableShapes = this.getPlaceableShapes();
        const adaptiveCandidates = occupiedCells >= halfFullThreshold
            ? this.getAdaptiveShapeCandidates()
            : [];
        const smartPieceCount = occupiedCells >= halfFullThreshold
            ? Math.min(3, occupiedCells >= 44 ? 3 : 2)
            : 0;
        const usedSignatures = new Set();

        for (let i = 0; i < 3; i++) {
            let nextShape = null;

            if (i < smartPieceCount) {
                nextShape = this.pickAdaptiveShape(adaptiveCandidates, usedSignatures);
            }

            if (!nextShape && placeableShapes.length > 0) {
                nextShape = placeableShapes[Math.floor(Math.random() * placeableShapes.length)];
            }

            if (!nextShape) {
                nextShape = this.blockShapes[Math.floor(Math.random() * this.blockShapes.length)];
            }

            usedSignatures.add(this.getShapeSignature(nextShape));
            this.currentPieces.push({
                shape: nextShape.map((row) => [...row]),
                color: this.getRandomPieceColor()
            });
        }
    }

    getRandomPieceColor() {
        return this.paletteKeys[Math.floor(Math.random() * this.paletteKeys.length)];
    }

    getColorData(colorKey) {
        return this.piecePalette[colorKey] || this.piecePalette.blue;
    }

    applyBlockTheme(element, colorKey) {
        const palette = this.getColorData(colorKey);
        element.style.setProperty('--tile-base', palette.base);
        element.style.setProperty('--tile-edge', palette.edge);
        element.style.setProperty('--tile-shadow', palette.shadow);
    }

    addTransientClass(element, className, duration = 260) {
        if (!element) return;
        element.classList.remove(className);
        void element.offsetWidth;
        element.classList.add(className);
        window.setTimeout(() => {
            element.classList.remove(className);
        }, duration);
    }

    pulseScoreDisplay(intensity = 'light') {
        const className = intensity === 'big' ? 'juice-celebrate' : 'juice-pop';
        this.addTransientClass(this.currentScoreElement, className, intensity === 'big' ? 520 : 320);
    }

    flashBoard(intensity = 'light') {
        const className = intensity === 'big' ? 'juice-flash-big' : 'juice-flash';
        this.addTransientClass(this.gameBoardElement, className, intensity === 'big' ? 480 : 260);
        this.addTransientClass(this.gridElement, 'juice-shake', 260);
    }

    isComboMilestone(comboValue) {
        return comboValue >= 3 && comboValue % 2 === 1;
    }

    showComboMilestone(comboValue) {
        if (!this.comboStreakBannerElement || !this.comboStreakValueElement) return;

        if (this.comboMilestoneTimer) {
            window.clearTimeout(this.comboMilestoneTimer);
            this.comboMilestoneTimer = null;
        }

        this.comboStreakValueElement.textContent = `${comboValue}x`;
        this.comboStreakBannerElement.setAttribute('aria-hidden', 'false');
        this.comboStreakBannerElement.classList.remove('active');
        void this.comboStreakBannerElement.offsetWidth;
        this.comboStreakBannerElement.classList.add('active');

        this.comboMilestoneTimer = window.setTimeout(() => {
            this.comboStreakBannerElement.classList.remove('active');
            this.comboStreakBannerElement.setAttribute('aria-hidden', 'true');
            this.comboMilestoneTimer = null;
        }, 1450);
    }

    hideComboMilestone() {
        if (!this.comboStreakBannerElement) return;
        if (this.comboMilestoneTimer) {
            window.clearTimeout(this.comboMilestoneTimer);
            this.comboMilestoneTimer = null;
        }
        this.comboStreakBannerElement.classList.remove('active');
        this.comboStreakBannerElement.setAttribute('aria-hidden', 'true');
    }

    triggerHaptic(pattern) {
        if (!this.isCoarsePointer || !navigator.vibrate) return;
        navigator.vibrate(pattern);
    }

    getShapeScreenCenter(gridX, gridY, shape) {
        const metrics = this.getGridMetrics();
        if (!metrics) {
            return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        }

        let occupied = 0;
        let sumX = 0;
        let sumY = 0;
        shape.forEach((row, y) => {
            row.forEach((cell, x) => {
                if (cell === 1) {
                    occupied++;
                    sumX += gridX + x + 0.5;
                    sumY += gridY + y + 0.5;
                }
            });
        });

        if (occupied === 0) {
            return {
                x: metrics.gridRect.left + metrics.gridRect.width / 2,
                y: metrics.gridRect.top + metrics.gridRect.height / 2
            };
        }

        return {
            x: metrics.gridRect.left + (sumX / occupied) * metrics.cellSize,
            y: metrics.gridRect.top + (sumY / occupied) * metrics.cellSize
        };
    }

    createImpactBurst(x, y, colorKey, amount = 10) {
        const palette = this.getColorData(colorKey);
        for (let i = 0; i < amount; i++) {
            const particle = document.createElement('span');
            particle.className = 'juice-particle';
            particle.style.left = `${x}px`;
            particle.style.top = `${y}px`;
            particle.style.setProperty('--particle-color', palette.edge);
            particle.style.setProperty('--particle-shadow', palette.base);
            particle.style.setProperty('--particle-x', `${(Math.random() - 0.5) * 110}px`);
            particle.style.setProperty('--particle-y', `${-30 - Math.random() * 90}px`);
            particle.style.setProperty('--particle-rotate', `${(Math.random() - 0.5) * 120}deg`);
            particle.style.setProperty('--particle-size', `${6 + Math.random() * 8}px`);
            document.body.appendChild(particle);
            window.setTimeout(() => {
                particle.remove();
            }, 650);
        }
    }
    
    // Game Control Methods
    startGame() {
        this.initializeGrid();
        this.score = 0;
        this.combo = 0;
        this.isGameOver = false;
        this.isPaused = false;
        this.sessionStartHighScore = this.highScore;
        this.highScoreAchievedInSession = false;
        this.hideComboMilestone();
        this.generateNewPieces();
        this.showScreen('gameScreen');
        this.renderGrid();
        this.renderPieces();
        this.updateUI();
        this.startBackgroundMusic();
        this.playSound('start');
    }
    
    restartGame() {
        this.closeModal('gameOverModal');
        this.startGame();
    }
    
    togglePause() {
        if (this.isGameOver) return;
        
        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            this.stopBackgroundMusic();
            this.showModal('pauseMenu');
        } else {
            this.startBackgroundMusic();
            this.closeModal('pauseMenu');
        }
    }
    
    resumeGame() {
        this.isPaused = false;
        this.startBackgroundMusic();
        this.closeModal('pauseMenu');
    }
    
    gameOver() {
        this.isGameOver = true;
        this.gamesPlayed++;
        this.hideComboMilestone();
        
        // Check for high score
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('blockBlastHighScore', this.highScore.toString());
            document.getElementById('newHighScore').style.display = 'block';
        } else {
            document.getElementById('newHighScore').style.display = 'none';
        }
        
        localStorage.setItem('blockBlastGamesPlayed', this.gamesPlayed.toString());
        
        // Show game over modal
        document.getElementById('finalScore').textContent = this.score;
        this.showModal('gameOverModal');
        this.stopBackgroundMusic();
        this.triggerHaptic([24, 40, 28]);
        this.playSound('gameOver');

        // Show interstitial ad every 3 games
        if (this.gamesPlayed % 3 === 0) {
            setTimeout(() => this.showInterstitialAd(), 400);
        }
    }
    
    // Power-up Methods
    usePowerUp(type) {
        if (this.isGameOver || this.isPaused) return;
        
        if (type === 'undo' && this.lastGameState) {
            this.restoreGameState();
            this.updateUI();
            this.playSound('powerUp');
        } else if (type === 'bomb' && this.powerUps.bomb > 0) {
            if (this.bombMode) {
                this.bombMode = false;
                if (this.gridElement) {
                    this.gridElement.style.cursor = 'default';
                    this.gridElement.classList.remove('bomb-mode');
                }
                this.clearBombHighlight();
            } else {
                this.bombMode = true;
                if (this.gridElement) {
                    this.gridElement.style.cursor = 'crosshair';
                }
                this.showBombCursor();
                this.powerUps.bomb--;
            }
            this.updateUI();
            this.playSound('powerUp');
        }
    }
    
    showBombCursor() {
        if (this.gridElement) {
            this.gridElement.classList.add('bomb-mode');
        }
    }
    
    highlightBombArea(cell) {
        if (!this.bombMode || !cell) return;

        const cellId = cell.id;
        const cellIndex = parseInt(cellId.replace('cell-', ''));
        const x = cellIndex % this.gridSize;
        const y = Math.floor(cellIndex / this.gridSize);
        
        const nextPreview = [];
        
        // Highlight 5x5 area
        for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
                const nx = x + dx;
                const ny = y + dy;
                
                if (nx >= 0 && nx < this.gridSize && ny >= 0 && ny < this.gridSize) {
                    const targetIndex = ny * this.gridSize + nx;
                    const cellElement = this.cellElements[targetIndex];
                    if (cellElement && !cellElement.classList.contains('filled')) {
                        nextPreview.push(targetIndex);
                    }
                }
            }
        }

        this.updateCellClassList(this.bombPreviewedCells, nextPreview, 'bomb-preview');
        this.bombPreviewedCells = nextPreview;
    }
    
    clearBombHighlight() {
        this.updateCellClassList(this.bombPreviewedCells, [], 'bomb-preview');
        this.bombPreviewedCells = [];
    }
    
    executeBomb(centerX, centerY) {
        let clearedCells = 0;
        
        // Clear 5x5 area
        for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
                const nx = centerX + dx;
                const ny = centerY + dy;
                
                if (nx >= 0 && nx < this.gridSize && ny >= 0 && ny < this.gridSize) {
                    if (this.grid[ny][nx] !== null) {
                        this.grid[ny][nx] = null;
                        clearedCells++;
                        
                        const cellIndex = ny * this.gridSize + nx;
                        const cellElement = this.cellElements[cellIndex];
                        if (cellElement) {
                            cellElement.classList.add('clearing');
                            setTimeout(() => {
                                cellElement.classList.remove('filled', 'clearing');
                                cellElement.removeAttribute('style');
                            }, 500);
                        }
                    }
                }
            }
        }
        
        // Exit bomb mode
        this.bombMode = false;
        if (this.gridElement) {
            this.gridElement.style.cursor = 'default';
            this.gridElement.classList.remove('bomb-mode');
        }
        this.clearBombHighlight();
        
        // Update score for cleared blocks
        if (clearedCells > 0) {
            this.score += clearedCells * 20;
            this.showScorePopup(clearedCells * 20);
            this.updateUI();
            this.playSound('powerUp');
        }
        
        // Check for completed lines after bomb
        setTimeout(() => {
            this.checkAndClearLines();
            this.renderGrid();
        }, 600);
    }
    
    saveGameState() {
        this.lastGameState = {
            grid: this.grid.map(row => [...row]),
            score: this.score,
            combo: this.combo,
            currentPieces: this.currentPieces.map((piece) => ({
                color: piece.color,
                shape: piece.shape.map((row) => [...row])
            })),
            powerUps: { ...this.powerUps }
        };
    }
    
    restoreGameState() {
        if (!this.lastGameState) return;
        
        this.grid = this.lastGameState.grid.map(row => [...row]);
        this.score = this.lastGameState.score;
        this.combo = this.lastGameState.combo;
        this.currentPieces = this.lastGameState.currentPieces.map((piece) => ({
            color: piece.color,
            shape: piece.shape.map((row) => [...row])
        }));
        this.powerUps = { ...this.lastGameState.powerUps };
        
        this.renderGrid();
        this.renderPieces();
        this.updateUI();
    }
    
        
        
    // UI Methods
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
    }
    
    showModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    }
    
    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    }
    
    showMainMenu() {
        this.hideComboMilestone();
        this.stopBackgroundMusic();
        this.showScreen('mainMenu');
        this.closeModal('pauseMenu');
        this.closeModal('gameOverModal');
        this.updateUI();
    }
    
    renderGrid() {
        const gridElement = this.gridElement || document.getElementById('gameGrid');
        if (!gridElement) return;

        if (this.cellElements.length !== this.gridSize * this.gridSize) {
            gridElement.innerHTML = '';
            this.cellElements = [];
            const fragment = document.createDocumentFragment();
            
            for (let y = 0; y < this.gridSize; y++) {
                for (let x = 0; x < this.gridSize; x++) {
                    const cell = document.createElement('div');
                    cell.className = 'grid-cell';
                    cell.id = `cell-${y * this.gridSize + x}`;
                    this.cellElements.push(cell);
                    fragment.appendChild(cell);
                }
            }

            gridElement.appendChild(fragment);
        }

        this.cellElements.forEach((cell, index) => {
            const y = Math.floor(index / this.gridSize);
            const x = index % this.gridSize;
            const colorKey = this.grid[y][x];
            const isFilled = colorKey !== null;
            cell.classList.toggle('filled', isFilled);
            if (isFilled) {
                this.applyBlockTheme(cell, colorKey);
            } else if (!cell.classList.contains('preview') && !cell.classList.contains('bomb-preview')) {
                cell.removeAttribute('style');
            }
        });
    }
    
    renderPieces() {
        const piecesArea = this.piecesAreaElement || document.getElementById('piecesArea');
        if (!piecesArea) return;
        piecesArea.innerHTML = '';
        
        this.currentPieces.forEach((piece, index) => {
            const pieceElement = document.createElement('div');
            pieceElement.className = 'piece';
            pieceElement.dataset.pieceIndex = index;
            pieceElement.dataset.color = piece.color;
            
            const pieceGrid = document.createElement('div');
            pieceGrid.className = 'piece-grid';
            pieceGrid.style.gridTemplateColumns = `repeat(${piece.shape[0].length}, 1fr)`;
            
            piece.shape.forEach((row) => {
                row.forEach(cell => {
                    const cellElement = document.createElement('div');
                    if (cell === 1) {
                        cellElement.className = 'piece-cell';
                        this.applyBlockTheme(cellElement, piece.color);
                    } else {
                        cellElement.className = 'piece-empty-cell';
                    }
                    pieceGrid.appendChild(cellElement);
                });
            });
            
            pieceElement.appendChild(pieceGrid);
            piecesArea.appendChild(pieceElement);
        });
    }
    
    updateUI() {
        // Update scores
        if (this.currentScoreElement) {
            this.currentScoreElement.textContent = this.score;
        }
        document.getElementById('highScore').textContent = this.highScore;
        if (this.highScoreHudElement) {
            this.highScoreHudElement.textContent = this.highScore;
        }
        document.getElementById('gamesPlayed').textContent = this.gamesPlayed;
        
        // Update combo display (Multiplier starts at combo 3)
        const comboElement = document.getElementById('combo');
        if (this.combo >= 3) {
            comboElement.style.display = 'inline-flex';
            const multiplier = this.combo - 1;
            document.getElementById('comboMultiplier').textContent = `${multiplier}x`;
            comboElement.classList.add('combo-boost');
        } else if (this.combo > 1) {
            comboElement.style.display = 'inline-flex';
            document.getElementById('comboMultiplier').textContent = this.combo;
            comboElement.classList.remove('combo-boost');
        } else {
            comboElement.style.display = 'none';
            comboElement.classList.remove('combo-boost');
        }
        
        // Update sound/music/skin toggle states
        document.querySelectorAll('.setting-item[data-type="sound"]').forEach(el => {
            el.classList.toggle('disabled', !this.soundEnabled);
        });
        document.querySelectorAll('.setting-item[data-type="music"]').forEach(el => {
            el.classList.toggle('disabled', !this.musicEnabled);
        });
        document.querySelectorAll('.setting-item[data-type="skin"]').forEach(el => {
            // Skin is always "enabled" but we could show different states
        });

        // Update power-up buttons
        const undoBtn = document.querySelector('button[onclick="game.usePowerUp(\'undo\')"]');
        const bombBtn = document.querySelector('button[onclick="game.usePowerUp(\'bomb\')"]');
        
        if (undoBtn) {
            undoBtn.textContent = `↩️ Undo`;
            undoBtn.disabled = !this.lastGameState || this.isGameOver || this.isPaused;
        }
        
        if (bombBtn) {
            bombBtn.textContent = `💣 Bomb (${this.powerUps.bomb})`;
            bombBtn.disabled = this.powerUps.bomb <= 0 || this.isGameOver || this.isPaused;
        }

        // Update graphics toggle button
        document.querySelectorAll('.graphics-quality-text').forEach(btn => {
            btn.textContent = this.graphicsQuality === 'high' ? '✨ Graphics: High' : '🔋 Graphics: Reduced';
        });
    }

    showHighScoreBanner() {
        const banner = document.getElementById('highScoreBanner');
        if (!banner) return;

        banner.classList.add('active');
        this.playSound('highScore');
        this.triggerHaptic([50, 80, 50, 100]);
        
        // Create sparkles
        const sparkleContainer = banner.querySelector('.banner-sparkle-container');
        if (sparkleContainer && this.graphicsQuality === 'high') {
            for (let i = 0; i < 40; i++) {
                setTimeout(() => {
                    const sparkle = document.createElement('div');
                    sparkle.className = 'banner-sparkle';
                    sparkle.style.left = `${Math.random() * 100}%`;
                    sparkle.style.top = `${Math.random() * 100}%`;
                    sparkle.style.setProperty('--dx', `${(Math.random() - 0.5) * 400}px`);
                    sparkle.style.setProperty('--dy', `${(Math.random() - 0.5) * 400}px`);
                    sparkleContainer.appendChild(sparkle);
                    setTimeout(() => sparkle.remove(), 1000);
                }, i * 15);
            }
        }

        setTimeout(() => {
            banner.classList.remove('active');
        }, 3000);
    }
    
    showScorePopup(score) {
        const popup = document.createElement('div');
        popup.className = 'score-popup';
        popup.textContent = `+${score}`;
        popup.style.left = '50%';
        popup.style.top = '50%';
        popup.style.transform = 'translate(-50%, -50%)';
        
        document.body.appendChild(popup);
        
        setTimeout(() => {
            popup.remove();
        }, 1000);
    }
    
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        localStorage.setItem('blockBlastSound', this.soundEnabled);
        this.updateUI();
    }

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        localStorage.setItem('blockBlastMusic', this.musicEnabled);
        if (this.musicEnabled) {
            if (!this.isGameOver && document.getElementById('gameScreen')?.classList.contains('active')) {
                this.startBackgroundMusic();
            }
        } else {
            this.stopBackgroundMusic();
        }
        this.updateUI();
    }

    toggleSkin() {
        // Placeholder for skin/theme toggle
        const skins = ['classic', 'neon', 'pastel'];
        let idx = skins.indexOf(this.currentSkin);
        this.currentSkin = skins[(idx + 1) % skins.length];
        localStorage.setItem('blockBlastSkin', this.currentSkin);
        this.updateUI();
        this.playSound('powerUp');
    }

    toggleGraphics() {
        this.graphicsQuality = this.graphicsQuality === 'high' ? 'low' : 'high';
        localStorage.setItem('blockBlastGraphicsQuality', this.graphicsQuality);
        
        // Apply immediate changes to root element to affect CSS
        document.documentElement.setAttribute('data-graphics', this.graphicsQuality);
        
        if (this.graphicsQuality === 'low') {
            console.log("Graphics quality set to REDUCED (Performance mode)");
            // Optional: reset any active filters or expensive effects
        }
        
        this.updateUI();
    }
    
    // Create or get background music element
    getMusicElement() {
        if (!this.musicElement) {
            console.log("Initializing background music with:", this.soundFiles.backgroundMusic);
            this.musicElement = new Audio();
            this.musicElement.loop = true;
            this.musicElement.src = this.soundFiles.backgroundMusic;
            
            // Set volume to 75% for better audibility
            this.musicElement.volume = 0.75;
            
            this.musicElement.addEventListener('error', (e) => {
                console.error("Music playback failed. Path might be incorrect or codec not supported.");
            });
            this.musicElement.addEventListener('canplaythrough', () => {
                console.log("Music is ready to play!");
            });
        }
        return this.musicElement;
    }

    ensureAudioContext() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;

        if (!this.audioContext) {
            this.audioContext = new AudioContextClass();
            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value = 0.8; // Set master to 80%
            this.masterGain.connect(this.audioContext.destination);
            
            this.musicGain = this.audioContext.createGain();
            this.musicGain.gain.value = 1.0; 
            this.musicGain.connect(this.masterGain);
        }

        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume().catch(() => {});
        }

        return this.audioContext;
    }

    startBackgroundMusic() {
        console.log("Attempting to start background music...");
        if (!this.musicEnabled || this.musicActive) {
            console.log("Skipping music start - Enabled:", this.musicEnabled, "Active:", this.musicActive);
            return;
        }
        
        this.ensureAudioContext(); 
        const musicElement = this.getMusicElement();
        if (!musicElement) return;

        // Smoothly fade in volume quickly
        musicElement.volume = 0;
        const targetVolume = 0.75;
        const fadeInterval = setInterval(() => {
            if (musicElement.volume < targetVolume) {
                musicElement.volume = Math.min(targetVolume, musicElement.volume + 0.1);
            } else {
                clearInterval(fadeInterval);
            }
        }, 100);
        
        const playPromise = musicElement.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                console.log("Music started successfully!");
                this.musicActive = true;
            }).catch(error => {
                console.error("Music block detected:", error);
                
                // Add a fallback for user interaction
                const onUserInteract = () => {
                    if (!this.musicActive && this.soundEnabled) {
                        musicElement.play().then(() => {
                            this.musicActive = true;
                            document.removeEventListener('click', onUserInteract);
                            document.removeEventListener('touchstart', onUserInteract);
                        }).catch(() => {});
                    }
                };
                document.addEventListener('click', onUserInteract);
                document.addEventListener('touchstart', onUserInteract);
            });
        }
    }

    stopBackgroundMusic() {
        if (!this.musicActive) return;
        
        const musicElement = this.musicElement;
        if (musicElement) {
            // Smoothly fade out volume directly
            const fadeInterval = setInterval(() => {
                if (musicElement.volume > 0.05) {
                    musicElement.volume -= 0.05;
                } else {
                    musicElement.volume = 0;
                    musicElement.pause();
                    clearInterval(fadeInterval);
                }
            }, 60);
        }

        this.musicActive = false;
    }

    preloadSoundAssets() {
        if (this.soundAssetsPreloaded) return;
        this.soundAssetsPreloaded = true;

        Object.keys(this.soundFiles).forEach((key) => {
            // Skip preloading background music as a buffer (it's too large)
            if (key !== 'backgroundMusic') {
                this.loadSoundBuffer(key);
            }
        });
    }

    getSoundUrl(path) {
        return encodeURI(path).replace(/#/g, '%23');
    }

    loadSoundBuffer(key) {
        if (this.soundBuffers.has(key)) {
            return Promise.resolve(this.soundBuffers.get(key));
        }

        if (this.soundBufferPromises.has(key)) {
            return this.soundBufferPromises.get(key);
        }

        const path = this.soundFiles[key];
        if (!path) {
            return Promise.resolve(null);
        }

        const loader = fetch(this.getSoundUrl(path))
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Failed to load sound: ${path}`);
                }
                return response.arrayBuffer();
            })
            .then(arrayBuffer => {
                const context = this.ensureAudioContext();
                if (!context) return null;
                return context.decodeAudioData(arrayBuffer.slice(0));
            })
            .then(buffer => {
                if (buffer) {
                    this.soundBuffers.set(key, buffer);
                }
                return buffer || null;
            })
            .catch(error => {
                console.warn('Audio preload failed', key, error);
                return null;
            });

        this.soundBufferPromises.set(key, loader);
        return loader;
    }

    playBufferedSound(key, volumeBoost = 1) {
        const context = this.ensureAudioContext();
        const buffer = this.soundBuffers.get(key);
        if (!context || !buffer) return false;

        const source = context.createBufferSource();
        const gainNode = context.createGain();
        source.buffer = buffer;
        gainNode.gain.value = volumeBoost;
        source.connect(gainNode);
        
        // Connect to masterGain if it exists, otherwise use destination
        if (this.masterGain) {
            gainNode.connect(this.masterGain);
        } else {
            gainNode.connect(context.destination);
        }
        
        source.start();
        return true;
    }

    playCustomSound(key, volumeBoost = 1) {
        const context = this.ensureAudioContext();
        if (!context) return false;

        // Try to play the buffered sound immediately
        if (this.playBufferedSound(key, volumeBoost)) {
            return true;
        }

        // If not buffered, start loading it and return false
        // This allows the caller to fall back to a synthetic sound for this instance
        this.loadSoundBuffer(key);
        return false;
    }
    
    playSound(type) {
        if (!this.soundEnabled) return;

        const context = this.ensureAudioContext();
        if (!context) return;

        const customSoundMap = {
            place: { key: 'placeClick', volumeBoost: 1.2 }, // Volume adjusted for masterGain connection
            comboMilestone: { key: 'comboMilestone', volumeBoost: 1.5 }
        };

        const customSound = customSoundMap[type];
        if (customSound && this.playCustomSound(customSound.key, customSound.volumeBoost)) {
            return;
        }

        const soundMap = {
            place: {
                layers: [
                    { type: 'square', frequency: 520, targetFrequency: 420, volume: 0.035, duration: 0.07 },
                    { type: 'triangle', frequency: 740, targetFrequency: 620, volume: 0.02, duration: 0.06 }
                ]
            },
            clear: {
                layers: [
                    { type: 'triangle', frequency: 680, targetFrequency: 920, volume: 0.04, duration: 0.16 },
                    { type: 'sine', frequency: 980, targetFrequency: 1320, volume: 0.03, duration: 0.22 }
                ]
            },
            gameOver: {
                layers: [
                    { type: 'sawtooth', frequency: 280, targetFrequency: 180, volume: 0.035, duration: 0.3 },
                    { type: 'triangle', frequency: 210, targetFrequency: 150, volume: 0.02, duration: 0.4 }
                ]
            },
            powerUp: {
                layers: [
                    { type: 'triangle', frequency: 720, targetFrequency: 980, volume: 0.03, duration: 0.18 },
                    { type: 'sine', frequency: 980, targetFrequency: 1240, volume: 0.02, duration: 0.22 }
                ]
            },
            reward: {
                layers: [
                    { type: 'triangle', frequency: 920, targetFrequency: 1320, volume: 0.035, duration: 0.24 },
                    { type: 'sine', frequency: 1280, targetFrequency: 1580, volume: 0.018, duration: 0.28 }
                ]
            },
            start: {
                layers: [
                    { type: 'triangle', frequency: 480, targetFrequency: 620, volume: 0.03, duration: 0.12 },
                    { type: 'sine', frequency: 640, targetFrequency: 780, volume: 0.018, duration: 0.14 }
                ]
            },
            continue: {
                layers: [
                    { type: 'triangle', frequency: 620, targetFrequency: 860, volume: 0.03, duration: 0.18 },
                    { type: 'sine', frequency: 880, targetFrequency: 1180, volume: 0.018, duration: 0.2 }
                ]
            },
            highScore: {
                layers: [
                    { type: 'square', frequency: 440, targetFrequency: 880, volume: 0.04, duration: 0.15 },
                    { type: 'square', frequency: 554, targetFrequency: 1108, volume: 0.04, duration: 0.15, delay: 0.15 },
                    { type: 'sine', frequency: 659, targetFrequency: 1318, volume: 0.06, duration: 0.4, delay: 0.3 }
                ]
            }
        };

        const sound = soundMap[type];
        if (!sound || !this.masterGain) return;
        const now = context.currentTime;

        sound.layers.forEach((layer, index) => {
            const oscillator = context.createOscillator();
            const gainNode = context.createGain();
            const startAt = now + index * 0.012;

            oscillator.type = layer.type;
            oscillator.frequency.setValueAtTime(layer.frequency, startAt);
            oscillator.frequency.exponentialRampToValueAtTime(
                Math.max(40, layer.targetFrequency || layer.frequency),
                startAt + layer.duration
            );
            gainNode.gain.setValueAtTime(0.0001, startAt);
            gainNode.gain.exponentialRampToValueAtTime(layer.volume, startAt + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + layer.duration);

            oscillator.connect(gainNode);
            gainNode.connect(this.masterGain);
            oscillator.start(startAt);
            oscillator.stop(startAt + layer.duration + 0.03);
        });
    }
}

// Initialize game when page loads
let game;
document.addEventListener('DOMContentLoaded', () => {
    game = new BlockBlastGame();
    // Note: Game initialization is now handled by loading screen
});

// Service Worker for PWA functionality
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
