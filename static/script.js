class PixelCanvas {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.selectedColor = '#000000';
        this.pixels = {};
        this.isDrawing = false;
        this.zoomLevel = 1;
        this.pixelSize = 6; // Размер для 100x100 пикселей
        
        this.init();
    }
    
    init() {
        this.createCanvas();
        this.setupEventListeners();
        this.loadPixels();
        this.setupAutoRefresh();
        this.updateZoomDisplay();
    }
    
    createCanvas() {
        this.canvas.innerHTML = '';
        this.canvas.style.gridTemplateColumns = `repeat(100, ${this.pixelSize}px)`;
        this.canvas.style.gridTemplateRows = `repeat(100, ${this.pixelSize}px)`;
        
        // Создаем 100x100 пикселей
        for (let y = 0; y < 100; y++) {
            for (let x = 0; x < 100; x++) {
                const pixel = document.createElement('div');
                pixel.className = 'pixel';
                pixel.dataset.x = x;
                pixel.dataset.y = y;
                pixel.style.width = `${this.pixelSize}px`;
                pixel.style.height = `${this.pixelSize}px`;
                pixel.style.backgroundColor = this.pixels[`${x},${y}`] || '#FFFFFF';
                this.canvas.appendChild(pixel);
            }
        }
    }
    
    setupEventListeners() {
        // Выбор цвета
        document.querySelectorAll('.color').forEach(colorEl => {
            colorEl.addEventListener('click', (e) => {
                this.selectedColor = e.target.dataset.color;
                document.getElementById('selected-color').style.backgroundColor = this.selectedColor;
                
                document.querySelectorAll('.color').forEach(el => {
                    el.classList.remove('selected');
                });
                e.target.classList.add('selected');
            });
        });
        
        // Зум
        document.getElementById('zoom-in').addEventListener('click', () => {
            this.zoomIn();
        });
        
        document.getElementById('zoom-out').addEventListener('click', () => {
            this.zoomOut();
        });
        
        // Рисование
        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0 && e.target.classList.contains('pixel')) {
                this.isDrawing = true;
                this.setPixel(e.target);
            }
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (this.isDrawing && e.button === 0 && e.target.classList.contains('pixel')) {
                this.setPixel(e.target);
            }
        });
        
        document.addEventListener('mouseup', () => {
            this.isDrawing = false;
        });
        
        // Предотвращаем перетаскивание
        this.canvas.addEventListener('dragstart', (e) => {
            e.preventDefault();
        });
    }
    
    zoomIn() {
        if (this.pixelSize < 20) {
            this.pixelSize += 2;
            this.zoomLevel = this.pixelSize / 6;
            this.createCanvas();
            this.renderPixels();
            this.updateZoomDisplay();
        }
    }
    
    zoomOut() {
        if (this.pixelSize > 2) {
            this.pixelSize -= 2;
            this.zoomLevel = this.pixelSize / 6;
            this.createCanvas();
            this.renderPixels();
            this.updateZoomDisplay();
        }
    }
    
    updateZoomDisplay() {
        document.getElementById('zoom-level').textContent = `${this.zoomLevel.toFixed(1)}x`;
    }
    
    async setPixel(pixelEl) {
        const x = parseInt(pixelEl.dataset.x);
        const y = parseInt(pixelEl.dataset.y);
        
        try {
            const response = await fetch('/api/pixel', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    x: x,
                    y: y,
                    color: this.selectedColor
                })
            });
            
            if (response.ok) {
                pixelEl.style.backgroundColor = this.selectedColor;
                this.pixels[`${x},${y}`] = this.selectedColor;
                this.updatePixelCount();
            }
        } catch (error) {
            console.error('Error setting pixel:', error);
        }
    }
    
    async loadPixels() {
        try {
            const response = await fetch('/api/pixels');
            const pixels = await response.json();
            this.pixels = pixels;
            this.renderPixels();
            this.updatePixelCount();
        } catch (error) {
            console.error('Error loading pixels:', error);
        }
    }
    
    renderPixels() {
        Object.entries(this.pixels).forEach(([coords, color]) => {
            const [x, y] = coords.split(',').map(Number);
            const pixel = this.canvas.querySelector(`[data-x="${x}"][data-y="${y}"]`);
            if (pixel) {
                pixel.style.backgroundColor = color;
            }
        });
    }
    
    updatePixelCount() {
        const count = Object.keys(this.pixels).length;
        document.getElementById('pixel-count').textContent = count;
    }
    
    setupAutoRefresh() {
        // Обновляем каждые 10 секунд
        setInterval(() => {
            this.loadPixels();
        }, 10000);
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    new PixelCanvas();
    
    // Выбираем первый цвет по умолчанию
    const firstColor = document.querySelector('.color');
    if (firstColor) {
        firstColor.click();
    }
});