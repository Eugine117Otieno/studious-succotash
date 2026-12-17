
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const W = canvas.width;
const H = canvas.height;

let player;
let litter;
let coins;
let spots;
let trees;

let score = 0;
let coinCount = 0;
let trashCount = 0;
let timeLeft = 90;

let running = false;
let won = false;
let timer = null;

const keys = new Set();

const goal = {
    trash: 5,
    trees: 5,
    coins: 10
};

// Random object placement
function rand(m = 45) {
    return {
        x: m + Math.random() * (W - 2 * m),
        y: m + Math.random() * (H - 2 * m)
    };
}

// Distance between objects
function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

// Reset game
function reset() {
    clearInterval(timer);

    player = {
        x: 400,
        y: 260,
        speed: 3.1
    };

    litter = Array.from(
        { length: 9 },
        () => ({ ...rand(), collected: false })
    );

    coins = Array.from(
        { length: 14 },
        () => ({ ...rand(), collected: false })
    );

    spots = Array.from(
        { length: 5 },
        () => ({ ...rand(70), planted: false })
    );

    trees = [];

    score = 0;
    coinCount = 0;
    trashCount = 0;
    timeLeft = 90;

    running = false;
    won = false;

    hud();
    draw();

    message(
        "🏝️",
        "Welcome, Island Explorer!",
        "Clean the island, plant 5 trees, and collect 10 coins before time runs out.",
        "Start Adventure"
    );
}

// Display game messages
function message(icon, title, txt, button) {
    $("message").innerHTML = `
        <div class="message-card">
            <div class="big-icon">${icon}</div>
            <h2>${title}</h2>
            <p>${txt}</p>
            <button class="btn primary" id="startBtn">
                ${button}
            </button>
        </div>
    `;

    $("message").classList.remove("hidden");

    $("startBtn").onclick = start;
}

// Start game
function start() {
    if (won || timeLeft <= 0) {
        reset();
    }

    running = true;

    $("message").classList.add("hidden");

    clearInterval(timer);

    timer = setInterval(() => {
        if (!running) return;

        timeLeft--;

        hud();

        if (timeLeft <= 0) {
            end(false);
        }
    }, 1000);

    requestAnimationFrame(loop);
}

// Game animation loop
function loop() {
    if (!running) return;

    update();
    draw();

    requestAnimationFrame(loop);
}

// Update game logic
function update() {
    let dx = 0;
    let dy = 0;

    if (keys.has("ArrowLeft") || keys.has("a")) dx--;
    if (keys.has("ArrowRight") || keys.has("d")) dx++;
    if (keys.has("ArrowUp") || keys.has("w")) dy--;
    if (keys.has("ArrowDown") || keys.has("s")) dy++;

    // Normalize diagonal movement
    if (dx && dy) {
        dx *= Math.SQRT1_2;
        dy *= Math.SQRT1_2;
    }

    // Player movement
    player.x = Math.max(
        22,
        Math.min(W - 22, player.x + dx * player.speed)
    );

    player.y = Math.max(
        22,
        Math.min(H - 22, player.y + dy * player.speed)
    );

    // Collect litter
    litter.forEach(item => {
        if (!item.collected && dist(player, item) < 27) {
            item.collected = true;

            trashCount++;
            score += 10;

            hud();
        }
    });

    // Collect coins
    coins.forEach(item => {
        if (!item.collected && dist(player, item) < 25) {
            item.collected = true;

            coinCount++;
            score += 5;

            hud();
        }
    });

    // Plant trees with Spacebar
    if (keys.has(" ")) {
        let spot = spots.find(
            item => !item.planted && dist(player, item) < 38
        );

        if (spot) {
            spot.planted = true;

            trees.push({
                x: spot.x,
                y: spot.y
            });

            score += 25;

            hud();

            keys.delete(" ");
        }
    }

    // Win condition
    if (
        trashCount >= goal.trash &&
        trees.length >= goal.trees &&
        coinCount >= goal.coins
    ) {
        end(true);
    }
}

// Update score and timer display
function hud() {
    $("score").textContent = score;
    $("coins").textContent = coinCount;
    $("trees").textContent = `${trees.length}/5`;
    $("time").textContent = timeLeft;

    // Update mission page elements if present
    if ($("trashProgress")) {
        $("trashProgress").textContent = `${trashCount}/5`;
    }

    if ($("treeProgress")) {
        $("treeProgress").textContent = `${trees.length}/5`;
    }

    if ($("coinProgress")) {
        $("coinProgress").textContent = `${coinCount}/10`;
    }

    if ($("progress")) {
        let total =
            Math.min(trashCount, 5) +
            Math.min(trees.length, 5) +
            Math.min(coinCount, 10);

        $("progress").style.width = `${total / 20 * 100}%`;
    }

    // Save high score
    localStorage.setItem(
        "ecoIslandBest",
        Math.max(
            score,
            Number(localStorage.getItem("ecoIslandBest") || 0)
        )
    );
}

// End game
function end(win) {
    running = false;
    won = win;

    clearInterval(timer);

    message(
        win ? "🏆" : "⏰",
        win ? "Island Restored!" : "Time's Up!",
        win
            ? `You saved the island with ${score} points!`
            : `You earned ${score} points. Try again!`,
        win ? "Play Again" : "Try Again"
    );
}

// Draw island
function render() {
    ctx.fillStyle = "#86d49a";
    ctx.fillRect(0, 0, W, H);

    // Sand island
    ctx.fillStyle = "#f3d88d";

    ctx.beginPath();
    ctx.ellipse(400, 260, 370, 235, 0, 0, Math.PI * 2);
    ctx.fill();

    // Grass
    ctx.fillStyle = "#a8e5a6";

    ctx.beginPath();
    ctx.ellipse(400, 260, 345, 210, 0, 0, Math.PI * 2);
    ctx.fill();

    // Water patches
    water(120, 120);
    water(670, 390);
    water(620, 115);

    // Flowers
    for (let i = 0; i < 32; i++) {
        ctx.fillStyle = i % 2 ? "#fff4a6" : "#ffb8d0";

        ctx.beginPath();
        ctx.arc(
            (i * 97 + 31) % 760 + 20,
            (i * 61 + 45) % 480 + 20,
            3,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    // Planting spots
    spots.forEach(spot => {
        if (!spot.planted) {
            ctx.fillStyle = "#fff5b3";

            ctx.beginPath();
            ctx.arc(spot.x, spot.y, 20, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#b3dc4f";

            ctx.beginPath();
            ctx.arc(spot.x, spot.y, 11, 0, Math.PI * 2);
            ctx.fill();

            ctx.font = "15px sans-serif";
            ctx.textAlign = "center";

            ctx.fillText("✨", spot.x, spot.y + 5);
        }
    });

    // Trees
    trees.forEach(treeItem => {
        tree(treeItem.x, treeItem.y);
    });

    // Litter
    litter.forEach(item => {
        if (!item.collected) {
            ctx.font = "22px sans-serif";
            ctx.textAlign = "center";

            ctx.fillText("🗑️", item.x, item.y + 7);
        }
    });

    // Coins
    coins.forEach(item => {
        if (!item.collected) {
            ctx.font = "21px sans-serif";
            ctx.textAlign = "center";

            ctx.fillText("🪙", item.x, item.y + 7);
        }
    });

    // Player
    drawPlayer();
}

// Water
function water(x, y) {
    ctx.fillStyle = "#74c9e8";

    ctx.beginPath();
    ctx.ellipse(x, y, 46, 25, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#b5edfa";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.ellipse(x - 5, y - 2, 24, 9, -0.25, 0, Math.PI * 2);
    ctx.stroke();
}

// Tree
function tree(x, y) {
    ctx.fillStyle = "#8b5a32";
    ctx.fillRect(x - 4, y + 2, 8, 18);

    ctx.fillStyle = "#258c52";

    ctx.beginPath();
    ctx.arc(x, y - 7, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#43b96c";

    ctx.beginPath();
    ctx.arc(x - 9, y - 12, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#70d77c";

    ctx.beginPath();
    ctx.arc(x + 8, y - 13, 9, 0, Math.PI * 2);
    ctx.fill();
}

// Player character
function drawPlayer() {
    // Shadow
    ctx.fillStyle = "rgba(28,80,50,.2)";

    ctx.beginPath();
    ctx.ellipse(
        player.x,
        player.y + 14,
        15,
        6,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Body
    ctx.fillStyle = "#f5b34b";
    ctx.fillRect(player.x - 10, player.y - 2, 20, 18);

    // Head
    ctx.fillStyle = "#e9a06c";

    ctx.beginPath();
    ctx.arc(player.x, player.y - 10, 12, 0, Math.PI * 2);
    ctx.fill();

    // Hat
    ctx.fillStyle = "#286cba";
    ctx.fillRect(player.x - 12, player.y - 18, 24, 7);

    // Eyes
    ctx.fillStyle = "#173b32";
    ctx.fillRect(player.x - 5, player.y - 11, 2, 3);
    ctx.fillRect(player.x + 4, player.y - 11, 2, 3);

    // Shoes
    ctx.fillStyle = "#4c6fce";
    ctx.fillRect(player.x - 10, player.y + 15, 7, 5);
    ctx.fillRect(player.x + 3, player.y + 15, 7, 5);
}

// Render game
function draw() {
    render();
}

// Keyboard controls
document.addEventListener("keydown", event => {
    let key = event.key.length === 1
        ? event.key.toLowerCase()
        : event.key;

    if (
        ["ArrowUp", "ArrowDown", "ArrowLeft",
         "ArrowRight", " "].includes(event.key)
    ) {
        event.preventDefault();
    }

    keys.add(key);
});

document.addEventListener("keyup", event => {
    let key = event.key.length === 1
        ? event.key.toLowerCase()
        : event.key;

    keys.delete(key);
});

// Restart button is optional
if ($("restartBtn")) {
    $("restartBtn").onclick = reset;
}

// Initialize game
reset();
