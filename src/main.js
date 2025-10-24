import './style.css'

// Game Variables
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const gameOverDiv = document.getElementById('gameOver');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('highScore');
const finalScoreElement = document.getElementById('finalScore');

// Set canvas size
canvas.width = 600;
canvas.height = 400;

// Game state
let gameRunning = false;
let score = 0;
let highScore = localStorage.getItem('stellaHighScore') || 0;
highScoreElement.textContent = highScore;
let gameSpeed = 6;
let obstacleTimer = 0;
let obstacleInterval = 90;

// Stella the cat
const stella = {
  x: 80,
  y: 280,
  width: 40,
  height: 40,
  velocityY: 0,
  isJumping: false,
  isDucking: false,
  jumpPower: -12,
  gravity: 0.6
};

const groundY = 280;
const duckY = 300;

// Obstacles
const obstacles = [];

// Stars background (moving)
const stars = [];
for (let i = 0; i < 50; i++) {
  stars.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    radius: Math.random() * 1.5,
    speed: Math.random() * 2 + 1
  });
}

// Controls
const keys = {};

document.addEventListener('keydown', (e) => {
  keys[e.key] = true;
  if ((e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') && gameRunning && !stella.isJumping) {
    jump();
    e.preventDefault();
  }
  if ((e.key === 'ArrowDown' || e.key === 's') && gameRunning) {
    duck();
    e.preventDefault();
  }
});

document.addEventListener('keyup', (e) => {
  keys[e.key] = false;
  if ((e.key === 'ArrowDown' || e.key === 's') && stella.isDucking) {
    stella.isDucking = false;
    stella.height = 40;
  }
});

// Touch/Click controls
canvas.addEventListener('click', (e) => {
  if (!gameRunning) return;
  const rect = canvas.getBoundingClientRect();
  const clickY = e.clientY - rect.top;

  if (clickY < canvas.height / 2) {
    jump();
  } else {
    duck();
  }
});

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (!gameRunning) return;
  const rect = canvas.getBoundingClientRect();
  const touch = e.touches[0];
  const touchY = touch.clientY - rect.top;

  if (touchY < canvas.height / 2) {
    jump();
  } else {
    duck();
    setTimeout(() => {
      if (stella.isDucking) {
        stella.isDucking = false;
        stella.height = 40;
      }
    }, 300);
  }
});

function jump() {
  if (!stella.isJumping && !stella.isDucking) {
    stella.velocityY = stella.jumpPower;
    stella.isJumping = true;
  }
}

function duck() {
  if (!stella.isJumping) {
    stella.isDucking = true;
    stella.height = 25;
  }
}

// Draw Stella (the cat)
function drawStella() {
  const x = stella.x;
  const y = stella.isDucking ? duckY : stella.y;

  ctx.fillStyle = '#00ff00';

  if (stella.isDucking) {
    // Ducking cat (low profile)
    ctx.fillRect(x, y, stella.width, stella.height);
    // Ears
    ctx.fillRect(x + 5, y - 5, 8, 8);
    ctx.fillRect(x + 27, y - 5, 8, 8);
    // Eyes
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 10, y + 5, 4, 4);
    ctx.fillRect(x + 26, y + 5, 4, 4);
  } else {
    // Regular cat
    // Body
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(x, y, stella.width, stella.height);
    // Ears
    ctx.fillRect(x + 5, y - 10, 10, 10);
    ctx.fillRect(x + 25, y - 10, 10, 10);
    // Eyes
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 10, y + 10, 5, 5);
    ctx.fillRect(x + 25, y + 10, 5, 5);
    // Tail
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(x - 8, y + 5, 8, 3);
  }
}

// Update Stella physics
function updateStella() {
  if (stella.isJumping) {
    stella.velocityY += stella.gravity;
    stella.y += stella.velocityY;

    if (stella.y >= groundY) {
      stella.y = groundY;
      stella.velocityY = 0;
      stella.isJumping = false;
    }
  }
}

// Spawn obstacles
function spawnObstacle() {
  obstacleTimer++;

  if (obstacleTimer > obstacleInterval) {
    obstacleTimer = 0;
    const type = Math.random() > 0.5 ? 'low' : 'high';

    obstacles.push({
      x: canvas.width,
      y: type === 'low' ? groundY : groundY - 30,
      width: 30,
      height: type === 'low' ? 40 : 30,
      type: type
    });

    // Gradually increase difficulty
    if (obstacleInterval > 50) {
      obstacleInterval -= 0.5;
    }
  }
}

// Draw and update obstacles
function drawObstacles() {
  ctx.fillStyle = '#00ff00';
  obstacles.forEach((obstacle, index) => {
    obstacle.x -= gameSpeed;

    // Draw obstacle
    if (obstacle.type === 'low') {
      // Ground obstacle (jump over)
      ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      ctx.strokeStyle = '#00ff00';
      ctx.lineWidth = 2;
      ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    } else {
      // Flying obstacle (duck under)
      ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      ctx.strokeStyle = '#00ff00';
      ctx.lineWidth = 2;
      ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    }

    // Remove off-screen obstacles
    if (obstacle.x + obstacle.width < 0) {
      obstacles.splice(index, 1);
      score += 10;
      updateScore();
    }

    // Check collision (including ears which stick out 10px above head)
    const stellaY = stella.isDucking ? duckY : stella.y;
    const stellaTopY = stella.isDucking ? duckY - 5 : stella.y - 10; // Account for ears
    const stellaBottomY = stellaY + stella.height;

    if (
      obstacle.x < stella.x + stella.width &&
      obstacle.x + obstacle.width > stella.x &&
      obstacle.y < stellaBottomY &&
      obstacle.y + obstacle.height > stellaTopY
    ) {
      gameOver();
    }
  });
}

// Draw ground
function drawGround() {
  ctx.strokeStyle = '#00ff00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY + 40);
  ctx.lineTo(canvas.width, groundY + 40);
  ctx.stroke();

  // Ground pattern
  for (let i = 0; i < canvas.width; i += 40) {
    ctx.strokeRect(i, groundY + 42, 40, 2);
  }
}

// Draw moving stars
function drawStars() {
  ctx.fillStyle = '#00ff00';
  stars.forEach(star => {
    star.x -= star.speed;
    if (star.x < 0) star.x = canvas.width;

    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

function updateScore() {
  scoreElement.textContent = score;

  // Increase speed gradually
  if (score % 100 === 0 && score > 0) {
    gameSpeed += 0.5;
  }
}

function gameOver() {
  gameRunning = false;
  finalScoreElement.textContent = score;
  gameOverDiv.classList.remove('hidden');

  if (score > highScore) {
    highScore = score;
    localStorage.setItem('stellaHighScore', highScore);
    highScoreElement.textContent = highScore;
  }
}

function gameLoop() {
  if (!gameRunning) return;

  // Clear canvas
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw everything
  drawStars();
  drawGround();
  drawStella();
  updateStella();
  spawnObstacle();
  drawObstacles();

  requestAnimationFrame(gameLoop);
}

function startGame() {
  gameRunning = true;
  score = 0;
  gameSpeed = 6;
  obstacleInterval = 90;
  obstacleTimer = 0;
  updateScore();
  obstacles.length = 0;
  stella.y = groundY;
  stella.velocityY = 0;
  stella.isJumping = false;
  stella.isDucking = false;
  stella.height = 40;
  startBtn.style.display = 'none';
  gameOverDiv.classList.add('hidden');
  gameLoop();
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Initial draw
ctx.fillStyle = '#000000';
ctx.fillRect(0, 0, canvas.width, canvas.height);
drawStars();
drawGround();
ctx.fillStyle = '#00ff00';
ctx.font = '24px Orbitron';
ctx.textAlign = 'center';
ctx.fillText('STELLA\'S ADVENTURE', canvas.width / 2, canvas.height / 2 - 20);
ctx.font = '16px Orbitron';
ctx.fillText('JUMP OVER • DUCK UNDER', canvas.width / 2, canvas.height / 2 + 10);
