const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const API_BASE = '';

let currentTrapper = 'red';
let captureCount = 0;
let storage = [];

const animalIcons = {
    red: ['🐅', '🦁', '🐊'],
    gold: ['🐺', '🐕', '🦊'],
    green: ['🐇', '🦌', '🐑']
};

const animalColors = {
    red: '#ff6b6b',
    gold: '#feca57',
    green: '#5f27cd'
};

const trapperColors = {
    red: '#ff6b6b',
    gold: '#feca57',
    green: '#48dbfb'
};

const player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 25,
    speed: 5,
    color: '#48dbfb'
};

const keys = {
    w: false,
    s: false,
    a: false,
    d: false,
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    ' ': false
};

let isCaptureCooldown = false;
const captureCooldown = 500;

let animals = [];
const animalSpawnInterval = 1500;
const animalMaxCount = 18;
const animalMinCount = 5;
const animalMoveInterval = 50;

class Animal {
    constructor(type) {
        this.type = type;
        this.radius = 20;
        
        if (type === 'red') {
            this.speed = 1.5 + Math.random() * 1;
        } else if (type === 'gold') {
            this.speed = 1 + Math.random() * 0.8;
        } else {
            this.speed = 0.5 + Math.random() * 0.5;
        }
        
        this.direction = Math.random() * Math.PI * 2;
        this.moveTimer = 0;
        
        do {
            this.x = Math.random() * (canvas.width - this.radius * 2) + this.radius;
            this.y = Math.random() * (canvas.height - this.radius * 2) + this.radius;
        } while (this.isCollidingWithPlayer());
        
        this.icon = animalIcons[type][Math.floor(Math.random() * animalIcons[type].length)];
        this.lifetime = 25000 + Math.random() * 15000;
        this.createdAt = Date.now();
    }
    
    isCollidingWithPlayer() {
        const dx = this.x - player.x;
        const dy = this.y - player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < this.radius + player.radius + 50;
    }
    
    update() {
        this.moveTimer++;
        
        if (this.moveTimer > 60) {
            this.moveTimer = 0;
            if (Math.random() < 0.3) {
                this.direction += (Math.random() - 0.5) * Math.PI / 2;
            }
        }
        
        this.x += Math.cos(this.direction) * this.speed;
        this.y += Math.sin(this.direction) * this.speed;
        
        if (this.x < this.radius || this.x > canvas.width - this.radius) {
            this.direction = Math.PI - this.direction;
            this.x = Math.max(this.radius, Math.min(canvas.width - this.radius, this.x));
        }
        if (this.y < this.radius || this.y > canvas.height - this.radius) {
            this.direction = -this.direction;
            this.y = Math.max(this.radius, Math.min(canvas.height - this.radius, this.y));
        }
    }
    
    draw() {
        const timeLeft = this.lifetime - (Date.now() - this.createdAt);
        const flashAlpha = timeLeft < 3000 ? (Math.sin(Date.now() / 100) + 1) / 4 + 0.5 : 1;
        
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 8, 0, Math.PI * 2);
        ctx.fillStyle = animalColors[this.type] + Math.floor(flashAlpha * 50).toString(16).padStart(2, '0');
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = animalColors[this.type] + Math.floor(flashAlpha * 200).toString(16).padStart(2, '0');
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.icon, this.x, this.y);
    }
    
    isExpired() {
        return Date.now() - this.createdAt > this.lifetime;
    }
}

function spawnAnimals() {
    if (animals.length >= animalMaxCount) return;
    
    const currentCount = animals.length;
    const needForceSpawn = currentCount < animalMinCount;
    
    const spawnChances = [
        { type: 'red', chance: needForceSpawn ? 50 : 10 },
        { type: 'gold', chance: needForceSpawn ? 70 : 20 },
        { type: 'green', chance: needForceSpawn ? 95 : 80 }
    ];
    
    let newAnimalsCount = 0;
    spawnChances.forEach(({ type, chance }) => {
        if (animals.length < animalMaxCount && Math.random() * 100 < chance) {
            animals.push(new Animal(type));
            newAnimalsCount++;
        }
    });
    
    if (newAnimalsCount > 0 && animals.length <= animalMaxCount - 2) {
        showMessage(`${newAnimalsCount} 只小动物出现了！`, 'info');
    }
}

function getTypeText(type) {
    const texts = { red: '红色', gold: '金色', green: '绿色' };
    return texts[type] || type;
}

function drawPlayer() {
    const trapperColor = trapperColors[currentTrapper];
    
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 35, 0, Math.PI * 2);
    ctx.strokeStyle = trapperColor + '40';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = trapperColor;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    ctx.font = 'bold 12px Arial';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('捕捉器', player.x, player.y);
}

function updatePlayer() {
    let dx = 0;
    let dy = 0;
    
    if (keys.w || keys.ArrowUp) dy -= 1;
    if (keys.s || keys.ArrowDown) dy += 1;
    if (keys.a || keys.ArrowLeft) dx -= 1;
    if (keys.d || keys.ArrowRight) dx += 1;
    
    if (dx !== 0 && dy !== 0) {
        const length = Math.sqrt(dx * dx + dy * dy);
        dx /= length;
        dy /= length;
    }
    
    player.x += dx * player.speed;
    player.y += dy * player.speed;
    
    player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#90EE90');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#228B22';
    ctx.beginPath();
    ctx.arc(100, 450, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(700, 100, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(600, 420, 35, 0, Math.PI * 2);
    ctx.fill();
}

function drawCaptureRange() {
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 35, 0, Math.PI * 2);
    ctx.strokeStyle = trapperColors[currentTrapper] + '60';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function getClickedAnimal(mouseX, mouseY) {
    for (let i = animals.length - 1; i >= 0; i--) {
        const animal = animals[i];
        const dx = mouseX - animal.x;
        const dy = mouseY - animal.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < animal.radius + 10) {
            return i;
        }
    }
    return -1;
}

function isInCaptureRange(animal) {
    const dx = animal.x - player.x;
    const dy = animal.y - player.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < player.radius + 35 + animal.radius;
}

function getNearestAnimalInRange() {
    let nearestIndex = -1;
    let nearestDistance = Infinity;
    
    for (let i = 0; i < animals.length; i++) {
        const animal = animals[i];
        if (isInCaptureRange(animal)) {
            const dx = animal.x - player.x;
            const dy = animal.y - player.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestIndex = i;
            }
        }
    }
    
    return nearestIndex;
}

function triggerCapture() {
    if (isCaptureCooldown) return;
    
    const animalIndex = getNearestAnimalInRange();
    if (animalIndex !== -1) {
        isCaptureCooldown = true;
        attemptCapture(animalIndex);
        setTimeout(() => {
            isCaptureCooldown = false;
        }, captureCooldown);
    } else {
        showMessage('附近没有可捕捉的小动物！', 'info');
    }
}

async function attemptCapture(animalIndex) {
    const animal = animals[animalIndex];
    
    if (!isInCaptureRange(animal)) {
        showMessage('距离太远了！靠近一点再捕捉。', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/api/capture`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                trapperType: currentTrapper,
                animalType: animal.type
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage(`🎉 ${result.message}`, 'success');
            animals.splice(animalIndex, 1);
            captureCount++;
            document.getElementById('capture-count').textContent = captureCount;
            await loadStorage();
        } else {
            showMessage(`😢 ${result.message}`, 'error');
            animals.splice(animalIndex, 1);
        }
    } catch (error) {
        console.error('捕捉请求失败:', error);
        showMessage('网络错误，请稍后重试。', 'error');
    }
}

async function loadStorage() {
    try {
        const response = await fetch(`${API_BASE}/api/storage`);
        const result = await response.json();
        storage = result.storage;
        renderStorage();
    } catch (error) {
        console.error('加载仓库失败:', error);
    }
}

function renderStorage() {
    const container = document.getElementById('storageList');
    
    if (storage.length === 0) {
        container.innerHTML = '<p class="empty-text">仓库空空如也...</p>';
        return;
    }
    
    const typeIcons = { red: '🔴', gold: '🟡', green: '🟢' };
    const typeNames = { red: '红色', gold: '金色', green: '绿色' };
    
    container.innerHTML = storage.map(item => `
        <div class="storage-item">
            <span class="animal-icon">${item.icon}</span>
            <div class="animal-info">
                <div class="animal-name">${item.name}</div>
                <div class="animal-type">
                    ${typeIcons[item.type]} ${typeNames[item.type]} | 
                    ${typeIcons[item.trapperType]} ${typeNames[item.trapperType]}捕捉器
                </div>
            </div>
        </div>
    `).reverse().join('');
}

async function clearStorage() {
    if (!confirm('确定要清空仓库吗？')) return;
    
    try {
        await fetch(`${API_BASE}/api/storage`, { method: 'DELETE' });
        storage = [];
        captureCount = 0;
        document.getElementById('capture-count').textContent = '0';
        renderStorage();
        showMessage('仓库已清空', 'info');
    } catch (error) {
        console.error('清空仓库失败:', error);
        showMessage('清空仓库失败', 'error');
    }
}

function showMessage(text, type = 'info') {
    const container = document.getElementById('messageContainer');
    const message = document.createElement('div');
    message.className = `message ${type}`;
    message.textContent = text;
    container.appendChild(message);
    
    setTimeout(() => {
        message.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => message.remove(), 300);
    }, 3000);
}

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    drawBackground();
    
    updatePlayer();
    
    animals = animals.filter(animal => !animal.isExpired());
    
    animals.forEach(animal => {
        animal.update();
        animal.draw();
    });
    
    drawCaptureRange();
    drawPlayer();
    
    requestAnimationFrame(gameLoop);
}

function init() {
    document.addEventListener('keydown', (e) => {
        if (e.key === ' ') {
            e.preventDefault();
            triggerCapture();
        } else if (e.key in keys) {
            keys[e.key] = true;
            e.preventDefault();
        }
    });
    
    document.addEventListener('keyup', (e) => {
        if (e.key in keys) {
            keys[e.key] = false;
        }
    });
    
    document.querySelectorAll('.trapper-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.trapper-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentTrapper = btn.dataset.type;
            showMessage(`已切换为${getTypeText(currentTrapper)}捕捉器`, 'info');
        });
    });
    
    canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        const animalIndex = getClickedAnimal(mouseX, mouseY);
        if (animalIndex !== -1) {
            attemptCapture(animalIndex);
        }
    });
    
    document.getElementById('clearStorage').addEventListener('click', clearStorage);
    
    spawnAnimals();
    setInterval(spawnAnimals, animalSpawnInterval);
    
    loadStorage();
    
    gameLoop();
    
    showMessage('欢迎来到动物捕捉游戏！使用 WASD 移动，空格键捕捉附近的小动物。', 'info');
}

init();
