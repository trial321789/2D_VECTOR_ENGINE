
/* =========================================================
   2D VECTOR CARTOON ENGINE
   Version: 1.0
   Renderer: HTML Canvas 2D
   Animation: GSAP
   Output: WebM
========================================================= */

const canvas = document.getElementById("storyCanvas");
const ctx = canvas.getContext("2d");

const playBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const exportBtn = document.getElementById("exportBtn");

const timelineInput = document.getElementById("timeline");
const timeDisplay = document.getElementById("timeDisplay");
const statusDisplay = document.getElementById("status");
const sceneInfo = document.getElementById("sceneInfo");
const exportStatus = document.getElementById("exportStatus");

const environmentPresetInput = document.getElementById("environmentPreset");
const environmentSkyInput = document.getElementById("environmentSky");
const environmentGroundInput = document.getElementById("environmentGround");

const ENVIRONMENT_STORAGE_KEY = "VECTOR_ENGINE_ENVIRONMENT_V1";

const DEFAULT_ENVIRONMENT = {
    preset: "countryside",
    sky: "#79c5ef",
    ground: "#7bbd59"
};

function loadEnvironment() {
    try {
        const saved = JSON.parse(localStorage.getItem(ENVIRONMENT_STORAGE_KEY));
        return saved && typeof saved === "object"
            ? { ...DEFAULT_ENVIRONMENT, ...saved }
            : { ...DEFAULT_ENVIRONMENT };
    } catch (error) {
        console.warn("Could not load environment settings:", error);
        return { ...DEFAULT_ENVIRONMENT };
    }
}

const environment = loadEnvironment();

function saveEnvironment() {
    try {
        localStorage.setItem(
            ENVIRONMENT_STORAGE_KEY,
            JSON.stringify(environment)
        );
    } catch (error) {
        console.warn("Could not save environment settings:", error);
    }
}

function syncEnvironmentControls() {
    environmentPresetInput.value = environment.preset;
    environmentSkyInput.value = environment.sky;
    environmentGroundInput.value = environment.ground;
}

function updateEnvironment(preset, sky, ground) {
    environment.preset = preset;
    environment.sky = sky;
    environment.ground = ground;
    saveEnvironment();
    render();
    exportStatus.textContent = "Environment updated and saved.";
}

syncEnvironmentControls();

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;
let DURATION = 30;

const state = {
    time: 0,
    playing: false,
    exporting: false,
    lastFrame: 0,
    recorder: null,
    chunks: [],
    cameraZoom: 1,
    cameraX: 0,
    characterA: {
        x: 245,
        y: 880,
        walk: 0,
        arm: 0,
        blink: 0
    },
    characterB: {
        x: 485,
        y: 880,
        walk: 0,
        arm: 0,
        blink: 0
    }
};

const COLORS = {
    skyTop: "#79c5ef",
    skyBottom: "#e3f5fc",
    grass: "#7bbd59",
    grassDark: "#57964a",
    road: "#777b7d",
    roadEdge: "#555b5d",
    skin: "#f2bd91",
    ink: "#253344",
    shirtA: "#e75e49",
    shirtB: "#3978d5"
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function easeInOut(t) {
    return t < 0.5
        ? 2 * t * t
        : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function smoothMove(start, end, t) {
    return start + (end - start) * easeInOut(clamp(t, 0, 1));
}

function sceneProgress(start, end) {
    return clamp((state.time - start) / (end - start), 0, 1);
}

function roundedRect(x, y, w, h, r, color, strokeColor, strokeWidth = 3) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();

    if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.stroke();
    }
}

function ellipse(x, y, rx, ry, color, strokeColor, strokeWidth = 3) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.stroke();
    }
}

function line(x1, y1, x2, y2, color, width = 5) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.stroke();
}

function text(value, x, y, size, color, weight = "bold") {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText(value, x, y);
}

/* =========================================================
   BACKGROUND
========================================================= */

function drawCloud(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ellipse(0, 0, 55, 23, "#ffffff");
    ellipse(-28, 5, 30, 20, "#ffffff");
    ellipse(25, -8, 32, 28, "#ffffff");
    ellipse(52, 5, 24, 18, "#ffffff");

    ctx.restore();
}

function drawTree(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    roundedRect(-12, -100, 24, 110, 8, "#805337");

    ellipse(0, -125, 55, 55, "#4e9d53");
    ellipse(-35, -105, 38, 38, "#67b75e");
    ellipse(35, -105, 40, 42, "#3f8e4b");
    ellipse(-8, -155, 37, 35, "#70bf66");

    ctx.restore();
}

function drawPastelBokeh() {
    const colors = ["#ffffff88", "#ffd9ec99", "#e6d9ff99", "#cfeaff99", "#fff3d699"];

    for (let i = 0; i < 24; i++) {
        const seed = ((i * 97) % 101) / 101;
        const drift = (state.time * (0.02 + seed * 0.03) + seed) % 1.2;
        const x = ((i * 173) % WIDTH) + Math.sin(state.time * 0.3 + i) * 32;
        const y = HEIGHT - drift * (HEIGHT + 140);
        const radius = 8 + (i % 5) * 7;

        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawForestTree(x, groundY, width, height, color) {
    ctx.fillStyle = color;

    ctx.beginPath();
    ctx.moveTo(x - width / 2, groundY);
    ctx.quadraticCurveTo(x - width * 0.34, groundY - height * 0.5, x - width * 0.2, groundY - height);
    ctx.lineTo(x + width * 0.2, groundY - height);
    ctx.quadraticCurveTo(x + width * 0.34, groundY - height * 0.5, x + width / 2, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineCap = "round";

    for (let i = 0; i < 3; i++) {
        const branchY = groundY - height * (0.45 + i * 0.16);
        const side = i % 2 === 0 ? 1 : -1;
        const length = width * (1.6 - i * 0.3);

        ctx.lineWidth = Math.max(4, width * 0.18);
        ctx.beginPath();
        ctx.moveTo(x, branchY);
        ctx.quadraticCurveTo(
            x + side * length * 0.5,
            branchY - length * 0.35,
            x + side * length,
            branchY - length * 0.55
        );
        ctx.stroke();
    }

    ctx.lineWidth = Math.max(4, width * 0.16);
    ctx.beginPath();
    ctx.moveTo(x, groundY - 8);
    ctx.quadraticCurveTo(x - width, groundY + 6, x - width * 1.6, groundY + 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, groundY - 8);
    ctx.quadraticCurveTo(x + width, groundY + 6, x + width * 1.6, groundY + 16);
    ctx.stroke();
}

function drawForestLayer({ groundY, color, count, width, height, offset = 0, alpha = 1, edgeOnly = false }) {
    ctx.save();
    ctx.globalAlpha = alpha;

    for (let i = 0; i < count; i++) {
        const seed = ((i * 53 + offset * 17) % 100) / 100;
        const x = edgeOnly
            ? (i % 2 === 0 ? 30 + seed * 110 : WIDTH - 30 - seed * 110)
            : 30 + seed * (WIDTH - 60);

        const scale = 0.75 + ((i * 37 + offset) % 50) / 100;
        drawForestTree(x, groundY, width * scale, height * scale, color);
    }

    ctx.restore();
}

function drawCanopy() {
    const colors = ["#0c231e", "#103029", "#153a30"];

    ctx.save();

    colors.forEach((color, layerIndex) => {
        ctx.fillStyle = color;

        for (let i = 0; i < 9; i++) {
            const seed = ((i * 41 + layerIndex * 23) % 100) / 100;
            const x = seed * WIDTH;
            const rx = 70 + ((i * 31) % 60);
            const ry = 55 + ((i * 17) % 40);

            ctx.beginPath();
            ctx.ellipse(x, -40 - layerIndex * 10 + ry, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    ctx.strokeStyle = "#123a30";
    ctx.lineWidth = 3;

    for (let i = 0; i < 8; i++) {
        const x = 40 + i * 90;
        const length = 50 + (i % 4) * 40;

        ctx.beginPath();
        ctx.moveTo(x, 40);
        ctx.quadraticCurveTo(x + 10, 40 + length * 0.6, x - 6, 40 + length);
        ctx.stroke();
    }

    ctx.restore();
}

function drawDeerSilhouette(x, y, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";

    // Body
    ctx.beginPath();
    ctx.ellipse(0, -92, 44, 25, -0.06, 0, Math.PI * 2);
    ctx.fill();

    // Neck and head
    ctx.beginPath();
    ctx.moveTo(26, -108);
    ctx.quadraticCurveTo(48, -132, 52, -160);
    ctx.quadraticCurveTo(58, -172, 70, -168);
    ctx.quadraticCurveTo(70, -158, 62, -152);
    ctx.quadraticCurveTo(52, -128, 44, -96);
    ctx.closePath();
    ctx.fill();

    // Ear
    ctx.beginPath();
    ctx.moveTo(60, -170);
    ctx.lineTo(72, -186);
    ctx.lineTo(76, -168);
    ctx.closePath();
    ctx.fill();

    // Antlers
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(64, -174);
    ctx.quadraticCurveTo(70, -208, 50, -228);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(62, -190);
    ctx.quadraticCurveTo(84, -208, 96, -216);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(56, -208);
    ctx.quadraticCurveTo(38, -224, 30, -238);
    ctx.stroke();

    // Legs
    ctx.lineWidth = 6;
    [
        [22, -80, 28, 0],
        [30, -78, 40, 0],
        [-26, -80, -34, 0],
        [-18, -78, -12, 0]
    ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    });

    // Tail
    ctx.beginPath();
    ctx.ellipse(-46, -98, 8, 4, 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawEnchantedFireflies() {
    for (let i = 0; i < 26; i++) {
        const seed = ((i * 67) % 97) / 97;
        const x = ((i * 149) % WIDTH) + Math.sin(state.time * 0.5 + i) * 24;
        const y = 500 + ((seed * 600 + state.time * 18 * (0.4 + seed)) % 600);
        const glow = 0.25 + 0.75 * Math.abs(Math.sin(state.time * 1.8 + i));

        const gradient = ctx.createRadialGradient(x, y, 0, x, y, 10);
        gradient.addColorStop(0, "rgba(255, 234, 160, " + glow + ")");
        gradient.addColorStop(1, "rgba(255, 234, 160, 0)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 246, 200, " + glow + ")";
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawEnchantedForest() {
    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#081a1e");
    sky.addColorStop(0.4, "#0d2f2c");
    sky.addColorStop(0.7, "#1d5040");
    sky.addColorStop(1, "#4d7d55");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Warm center glow
    const glow = ctx.createRadialGradient(360, 780, 30, 360, 780, 440);
    glow.addColorStop(0, "#ffe9a877");
    glow.addColorStop(0.45, "#ffd98a22");
    glow.addColorStop(1, "#ffd98a00");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 340, WIDTH, 940);

    // Light rays
    ctx.save();
    ctx.globalAlpha = 0.08;

    for (let i = 0; i < 6; i++) {
        const x = 250 + i * 45;
        ctx.fillStyle = "#ffe9b0";
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 34 + i * 8, 0);
        ctx.lineTo(x + 150 + i * 26, 1160);
        ctx.lineTo(x + 46 + i * 18, 1160);
        ctx.closePath();
        ctx.fill();
    }

    ctx.restore();

    // Far fog trees
    drawForestLayer({ groundY: 760, color: "#1c4a42", count: 7, width: 24, height: 420, offset: 1, alpha: 0.5 });

    // Ground
    const ground = ctx.createLinearGradient(0, 820, 0, HEIGHT);
    ground.addColorStop(0, "#1f5040");
    ground.addColorStop(1, "#0a1f19");
    ctx.fillStyle = ground;
    ctx.fillRect(0, 820, WIDTH, HEIGHT - 820);

    // Path
    ctx.fillStyle = "#3a6a51";
    ctx.beginPath();
    ctx.moveTo(300, 840);
    ctx.quadraticCurveTo(340, 1010, 250, HEIGHT);
    ctx.lineTo(480, HEIGHT);
    ctx.quadraticCurveTo(400, 1010, 420, 840);
    ctx.closePath();
    ctx.fill();

    // Grass tufts
    for (let i = 0; i < 40; i++) {
        const x = (i * 97 + 23) % WIDTH;
        const y = 850 + ((i * 71) % 430);
        line(x, y, x - 5, y - 12, "#2f6b4d", 3);
        line(x, y, x + 5, y - 9, "#3d7f58", 3);
    }

    // Glowing mushrooms
    for (let i = 0; i < 7; i++) {
        const x = 90 + i * 95;
        const y = 880 + (i % 3) * 110;
        roundedRect(x - 3, y, 6, 16, 2, "#e8dcc0");
        ellipse(x, y, 12, 7, i % 2 ? "#ff9fc4" : "#ffd95a");
        ellipse(x - 4, y - 2, 2, 1.5, "#ffffff88");
    }

    // Mid trees
    drawForestLayer({ groundY: 900, color: "#0f332c", count: 5, width: 48, height: 640, offset: 7 });

    // Deer silhouette
    drawDeerSilhouette(505, 905, 0.9, "#081b17");

    // Near framing trees
    drawForestLayer({ groundY: 980, color: "#071713", count: 4, width: 96, height: 980, offset: 13, edgeOnly: true });

    // Canopy
    drawCanopy();

    // Fireflies
    drawEnchantedFireflies();
}

function drawEnvironmentPreset() {
    const preset = environment.preset;
    const skyColor = environment.sky;
    const groundColor = environment.ground;

    if (preset === "countryside") return false;

    if (preset === "pastel") {
        const pastelSky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
        pastelSky.addColorStop(0, "#ffd9ec");
        pastelSky.addColorStop(0.45, "#e6d9ff");
        pastelSky.addColorStop(0.75, "#cfeaff");
        pastelSky.addColorStop(1, "#fff3d6");

        ctx.fillStyle = pastelSky;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        const sunGlow = ctx.createRadialGradient(540, 240, 20, 540, 240, 280);
        sunGlow.addColorStop(0, "#fff6c9cc");
        sunGlow.addColorStop(1, "#fff6c900");
        ctx.fillStyle = sunGlow;
        ctx.fillRect(240, 0, 600, 540);

        ellipse(540, 240, 55, 55, "#fff6c9");

        const hills = ["#f7c8e4", "#e3c9f7", "#c9def7"];

        hills.forEach((color, index) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(0, 760 + index * 60);
            ctx.quadraticCurveTo(WIDTH * 0.35, 610 + index * 55, WIDTH * 0.7, 750 + index * 60);
            ctx.quadraticCurveTo(WIDTH, 670 + index * 60, WIDTH, 1000);
            ctx.lineTo(WIDTH, HEIGHT);
            ctx.lineTo(0, HEIGHT);
            ctx.closePath();
            ctx.fill();
        });

        const ground = ctx.createLinearGradient(0, 940, 0, HEIGHT);
        ground.addColorStop(0, "#ffe9f2");
        ground.addColorStop(1, "#f7d8e8");
        ctx.fillStyle = ground;
        ctx.fillRect(0, 940, WIDTH, HEIGHT - 940);

        drawPastelBokeh();

        return true;
    }

    if (preset === "enchanted") {
        drawEnchantedForest();
        return true;
    }

    if (preset === "twilight") {
        const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
        sky.addColorStop(0, "#2b2a4a");
        sky.addColorStop(0.4, "#5b4b7e");
        sky.addColorStop(0.7, "#b87ea6");
        sky.addColorStop(0.85, "#f2b5a8");
        sky.addColorStop(1, "#ffd9a8");

        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Moon glow
        const moonGlow = ctx.createRadialGradient(540, 220, 30, 540, 220, 190);
        moonGlow.addColorStop(0, "#fff6d8cc");
        moonGlow.addColorStop(1, "#fff6d800");
        ctx.fillStyle = moonGlow;
        ctx.fillRect(300, 0, 480, 460);

        ellipse(540, 220, 60, 60, "#fff6d8");
        ellipse(520, 205, 10, 8, "#f0e2b8");
        ellipse(556, 240, 14, 10, "#f0e2b8");

        // Twinkling stars
        for (let i = 0; i < 60; i++) {
            const seed = ((i * 89) % 97) / 97;
            const x = (i * 131) % WIDTH;
            const y = 30 + seed * 420;
            const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(state.time * (0.8 + seed) + i));

            ctx.fillStyle = "rgba(255, 246, 216, " + twinkle + ")";
            ctx.beginPath();
            ctx.arc(x, y, 1.4 + (i % 3), 0, Math.PI * 2);
            ctx.fill();
        }

        // Shooting star
        const cycle = state.time % 7;

        if (cycle < 0.8) {
            const t = cycle / 0.8;
            const x = 180 + t * 260;
            const y = 120 + t * 130;
            const alpha = Math.sin(t * Math.PI);

            ctx.strokeStyle = "rgba(255, 246, 216, " + alpha + ")";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 60, y - 30);
            ctx.stroke();
        }

        // Distant hills
        ctx.fillStyle = "#4a3f68";
        ctx.beginPath();
        ctx.moveTo(0, 780);
        ctx.quadraticCurveTo(220, 640, 420, 770);
        ctx.quadraticCurveTo(600, 660, 720, 760);
        ctx.lineTo(720, HEIGHT);
        ctx.lineTo(0, HEIGHT);
        ctx.fill();

        // Ground
        const twilightGround = ctx.createLinearGradient(0, 820, 0, HEIGHT);
        twilightGround.addColorStop(0, "#3d3557");
        twilightGround.addColorStop(1, "#2a2440");
        ctx.fillStyle = twilightGround;
        ctx.fillRect(0, 820, WIDTH, HEIGHT - 820);

        // Fireflies
        for (let i = 0; i < 16; i++) {
            const seed = ((i * 71) % 89) / 89;
            const x = ((i * 157) % WIDTH) + Math.sin(state.time * 0.4 + i) * 26;
            const y = 830 + ((seed * 380 + state.time * 12 * (0.5 + seed)) % 380);
            const glow = 0.3 + 0.7 * Math.abs(Math.sin(state.time * 1.5 + i));

            ctx.fillStyle = "rgba(255, 230, 140, " + (glow * 0.8) + ")";
            ctx.beginPath();
            ctx.arc(x, y, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }

        return true;
    }

    ctx.fillStyle = skyColor;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const groundY = preset === "room" ? 760 : 690;

    if (preset === "room") {
        ctx.fillStyle = groundColor;
        ctx.fillRect(0, groundY, WIDTH, HEIGHT - groundY);

        ctx.fillStyle = "#f3d9b5";
        ctx.fillRect(70, 170, 190, 250);
        ctx.fillStyle = "#83c9ef";
        ctx.fillRect(88, 188, 154, 214);
        line(165, 188, 165, 402, "#ffffff", 8);
        line(88, 295, 242, 295, "#ffffff", 8);

        roundedRect(390, 570, 230, 120, 15, "#9b6746");
        roundedRect(415, 500, 180, 80, 14, "#d69b68");
        return true;
    }

    ctx.fillStyle = groundColor;
    ctx.fillRect(0, groundY, WIDTH, HEIGHT - groundY);

    if (preset === "city") {
        const buildingColors = ["#8797aa", "#b6a18e", "#71849b", "#d0b48d"];
        for (let i = 0; i < 6; i++) {
            const x = i * 125 - 5;
            const height = 180 + ((i * 67) % 190);
            roundedRect(x, groundY - height, 112, height, 5, buildingColors[i % buildingColors.length]);
            for (let row = 0; row < 4; row++) {
                for (let col = 0; col < 2; col++) {
                    roundedRect(x + 18 + col * 48, groundY - height + 25 + row * 42, 24, 27, 3, "#f8df9a");
                }
            }
        }
        ctx.fillStyle = "#555c68";
        ctx.fillRect(0, 900, WIDTH, 380);
        line(0, 1080, WIDTH, 1080, "#f6e7a2", 7);
        return true;
    }

    if (preset === "village") {
        for (let i = 0; i < 4; i++) {
            const x = 35 + i * 175;
            roundedRect(x, 490, 145, 190, 8, i % 2 ? "#e5c08b" : "#d99c72");
            ctx.fillStyle = "#9b5140";
            ctx.beginPath();
            ctx.moveTo(x - 15, 500);
            ctx.lineTo(x + 72, 405);
            ctx.lineTo(x + 160, 500);
            ctx.closePath();
            ctx.fill();
            roundedRect(x + 52, 555, 42, 125, 5, "#714b36");
            roundedRect(x + 12, 525, 32, 38, 4, "#9bd4ee");
        }
        return true;
    }

    if (preset === "forest" || preset === "park") {
        for (let i = 0; i < 9; i++) {
            const x = 35 + i * 82;
            const y = 610 + (i % 3) * 30;
            roundedRect(x - 9, y - 90, 18, 115, 5, "#795337");
            ellipse(x, y - 120, 45, 55, preset === "forest" ? "#246d3d" : "#4d9d50");
            ellipse(x - 23, y - 105, 30, 35, "#69b85f");
        }
        if (preset === "park") {
            ctx.fillStyle = "#c7b28a";
            ctx.beginPath();
            ctx.moveTo(270, 700);
            ctx.lineTo(450, 700);
            ctx.lineTo(720, 1280);
            ctx.lineTo(0, 1280);
            ctx.closePath();
            ctx.fill();
            roundedRect(500, 780, 150, 18, 7, "#8b5d3c");
            roundedRect(515, 740, 120, 45, 8, "#b47a4c");
        }
        return true;
    }

    return false;
}

function drawBackground() {
    if (drawEnvironmentPreset()) return;
    const sky = ctx.createLinearGradient(0, 0, 0, 850);
    sky.addColorStop(0, COLORS.skyTop);
    sky.addColorStop(1, COLORS.skyBottom);

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Sun glow
    const sunGlow = ctx.createRadialGradient(570, 160, 20, 570, 160, 150);
    sunGlow.addColorStop(0, "#ffe9a8");
    sunGlow.addColorStop(0.45, "#ffdc7955");
    sunGlow.addColorStop(1, "#ffdc7900");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(410, 0, 320, 320);

    // Sun
    ellipse(570, 160, 65, 65, "#ffdc79");

    drawCloud(130, 190, 1.1);
    drawCloud(430, 270, 0.8);

    // Distant hills
    ctx.fillStyle = "#b9e0a0";
    ctx.beginPath();
    ctx.moveTo(0, 620);
    ctx.quadraticCurveTo(170, 400, 340, 610);
    ctx.quadraticCurveTo(530, 380, 720, 600);
    ctx.lineTo(720, 900);
    ctx.lineTo(0, 900);
    ctx.fill();

    ctx.fillStyle = "#a1d28a";
    ctx.beginPath();
    ctx.moveTo(0, 670);
    ctx.quadraticCurveTo(200, 500, 380, 660);
    ctx.quadraticCurveTo(560, 500, 720, 650);
    ctx.lineTo(720, 900);
    ctx.lineTo(0, 900);
    ctx.fill();

    // Grass
    const grass = ctx.createLinearGradient(0, 650, 0, HEIGHT);
    grass.addColorStop(0, COLORS.grass);
    grass.addColorStop(1, COLORS.grassDark);
    ctx.fillStyle = grass;
    ctx.fillRect(0, 650, WIDTH, 630);

    drawTree(90, 810, 1.0);
    drawTree(640, 800, 0.9);
    drawTree(570, 690, 0.55);

    // Road
    ctx.fillStyle = COLORS.roadEdge;
    ctx.beginPath();
    ctx.moveTo(190, 700);
    ctx.lineTo(530, 700);
    ctx.lineTo(850, 1280);
    ctx.lineTo(-130, 1280);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = COLORS.road;
    ctx.beginPath();
    ctx.moveTo(205, 710);
    ctx.lineTo(515, 710);
    ctx.lineTo(810, 1280);
    ctx.lineTo(-90, 1280);
    ctx.closePath();
    ctx.fill();

    // Road markings
    ctx.save();
    ctx.strokeStyle = "#fff2b0";
    ctx.lineWidth = 8;
    ctx.setLineDash([40, 35]);
    ctx.beginPath();
    ctx.moveTo(360, 740);
    ctx.lineTo(360, 1280);
    ctx.stroke();
    ctx.restore();

    // Small grass details
    for (let i = 0; i < 35; i++) {
        const x = (i * 97 + 23) % WIDTH;
        const y = 700 + ((i * 71) % 530);

        line(x, y, x - 5, y - 12, "#4e963e", 3);
        line(x, y, x + 5, y - 9, "#4e963e", 3);
    }
}

/* =========================================================
   CHARACTER CAST (CHARACTER BUILDER INTEGRATION)
========================================================= */

const CHARACTER_STORAGE_KEY = "VECTOR_ENGINE_CHARACTERS_V1";
const CAST_STORAGE_KEY = "VECTOR_ENGINE_CAST_V1";

const DEFAULT_DESIGNS = {
    a: {
        skin: "#f6d3b8",
        hair: "#5a3b4a",
        hairStyle: "long",
        shirt: "#ff9fc4",
        pants: "#6a5a8e",
        eye: "#3a2b3f",
        expression: "happy"
    },
    b: {
        skin: "#e8b48f",
        hair: "#2c2136",
        hairStyle: "short",
        shirt: "#8fd3e8",
        pants: "#4a5a7a",
        eye: "#2b2b3f",
        expression: "surprised"
    }
};

const castAInput = document.getElementById("castAInput");
const castBInput = document.getElementById("castBInput");
const safeZonesInput = document.getElementById("safeZonesInput");

function loadSavedCharacters() {
    try {
        const parsed = JSON.parse(localStorage.getItem(CHARACTER_STORAGE_KEY));
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.warn("Could not load saved characters:", error);
        return [];
    }
}

function loadCast() {
    try {
        const parsed = JSON.parse(localStorage.getItem(CAST_STORAGE_KEY));
        return {
            a: parsed && typeof parsed.a === "string" ? parsed.a : null,
            b: parsed && typeof parsed.b === "string" ? parsed.b : null
        };
    } catch (error) {
        console.warn("Could not load cast:", error);
        return { a: null, b: null };
    }
}

let savedCharacters = loadSavedCharacters();
const cast = loadCast();

function saveCast() {
    try {
        localStorage.setItem(CAST_STORAGE_KEY, JSON.stringify(cast));
    } catch (error) {
        console.warn("Could not save cast:", error);
    }
}

function fillCastSelect(select, slot, fallbackLabel) {
    select.innerHTML = "";

    const none = document.createElement("option");
    none.value = "";
    none.textContent = fallbackLabel;
    select.appendChild(none);

    savedCharacters.forEach(saved => {
        const option = document.createElement("option");
        option.value = saved.id;
        option.textContent = saved.name || "Unnamed character";
        select.appendChild(option);
    });

    select.value = cast[slot] || "";
}

function refreshCastUI() {
    savedCharacters = loadSavedCharacters();
    fillCastSelect(castAInput, "a", "Default - Alex");
    fillCastSelect(castBInput, "b", "Default - Sam");
}

function getCastDesign(slot) {
    const saved = savedCharacters.find(item => item.id === cast[slot]);
    const fallback = DEFAULT_DESIGNS[slot] || DEFAULT_DESIGNS.a;

    if (!saved) return fallback;

    return {
        skin: saved.skinColor || fallback.skin,
        hair: saved.hairColor || fallback.hair,
        hairStyle: saved.hairStyle || fallback.hairStyle,
        shirt: saved.shirtColor || fallback.shirt,
        pants: saved.pantsColor || fallback.pants,
        eye: saved.eyeColor || fallback.eye,
        expression: saved.expression || fallback.expression
    };
}

castAInput.addEventListener("change", () => {
    cast.a = castAInput.value || null;
    saveCast();
    render();
});

castBInput.addEventListener("change", () => {
    cast.b = castBInput.value || null;
    saveCast();
    render();
});

safeZonesInput.addEventListener("change", render);

window.addEventListener("focus", refreshCastUI);

refreshCastUI();

/* =========================================================
   PROCEDURAL AUDIO
========================================================= */

const soundBtn = document.getElementById("soundBtn");

const audioState = {
    context: null,
    master: null,
    ambient: null,
    enabled: true
};

let lastSfxSceneIndex = -1;

function ensureAudio() {
    if (audioState.context) {
        if (audioState.context.state === "suspended") {
            audioState.context.resume();
        }
        return audioState.context;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return null;

    audioState.context = new AudioContextClass();
    audioState.master = audioState.context.createGain();
    audioState.master.gain.value = 0.3;
    audioState.master.connect(audioState.context.destination);

    return audioState.context;
}

function playTone({ frequency = 440, endFrequency = null, duration = 0.25, type = "sine", volume = 0.2, delay = 0 }) {
    if (!audioState.enabled) return;

    const ctx = ensureAudio();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);

    if (endFrequency) {
        oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    oscillator.connect(gain);
    gain.connect(audioState.master);

    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
}

function playSceneSfx(scene) {
    if (!audioState.enabled) return;

    if (scene.prop === "red") {
        playTone({ frequency: 140, endFrequency: 45, duration: 0.5, type: "sawtooth", volume: 0.16 });
        playTone({ frequency: 320, endFrequency: 620, duration: 0.3, type: "triangle", volume: 0.1, delay: 0.05 });
    } else if (scene.prop === "green") {
        playTone({ frequency: 660, duration: 0.18, type: "sine", volume: 0.12 });
        playTone({ frequency: 880, duration: 0.22, type: "sine", volume: 0.1, delay: 0.12 });
    } else if (scene.prop === "yellow") {
        playTone({ frequency: 520, endFrequency: 700, duration: 0.2, type: "triangle", volume: 0.12 });
    } else {
        playTone({ frequency: 392, duration: 0.18, type: "sine", volume: 0.08 });
    }
}

function startAmbient() {
    if (!audioState.enabled || audioState.ambient) return;

    const ctx = ensureAudio();
    if (!ctx) return;

    const ambience = ctx.createGain();
    ambience.gain.value = 0.0001;
    ambience.connect(audioState.master);

    const frequencies = [220, 277.18, 329.63, 440];

    const oscillators = frequencies.map((frequency, index) => {
        const oscillator = ctx.createOscillator();
        const voiceGain = ctx.createGain();

        oscillator.type = index % 2 ? "sine" : "triangle";
        oscillator.frequency.value = frequency;
        voiceGain.gain.value = 0.05 / (index + 1);

        oscillator.connect(voiceGain);
        voiceGain.connect(ambience);
        oscillator.start();

        return oscillator;
    });

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 0.04;
    lfo.connect(lfoGain);
    lfoGain.connect(ambience.gain);
    lfo.start();

    ambience.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 3);

    audioState.ambient = { ambience, oscillators, lfo };
}

function stopAmbient() {
    if (!audioState.ambient || !audioState.context) return;

    const ctx = audioState.context;
    const { ambience, oscillators, lfo } = audioState.ambient;

    ambience.gain.cancelScheduledValues(ctx.currentTime);
    ambience.gain.setValueAtTime(Math.max(0.0001, ambience.gain.value), ctx.currentTime);
    ambience.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.8);

    setTimeout(() => {
        oscillators.forEach(oscillator => oscillator.stop());
        lfo.stop();
        ambience.disconnect();
    }, 900);

    audioState.ambient = null;
}

function setSoundEnabled(enabled) {
    audioState.enabled = enabled;
    soundBtn.textContent = enabled ? "SOUND ON" : "SOUND OFF";
    soundBtn.classList.toggle("primary", enabled);

    if (!enabled) {
        stopAmbient();
    } else if (state.playing) {
        startAmbient();
    }
}

soundBtn.addEventListener("click", () => {
    setSoundEnabled(!audioState.enabled);
});

/* =========================================================
   VOICE OVER (WEB SPEECH)
========================================================= */

const VOICE_STORAGE_KEY = "VECTOR_ENGINE_VOICE_V1";

const voiceSelect = document.getElementById("voiceSelect");
const voiceRate = document.getElementById("voiceRate");
const voiceRateValue = document.getElementById("voiceRateValue");
const autoVoiceInput = document.getElementById("autoVoiceInput");

const voiceState = {
    voices: [],
    voiceURI: "",
    rate: 1,
    auto: true
};

function loadVoiceSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem(VOICE_STORAGE_KEY));
        if (saved && typeof saved === "object") {
            voiceState.voiceURI = typeof saved.voiceURI === "string" ? saved.voiceURI : "";
            voiceState.rate = clamp(Number(saved.rate) || 1, 0.6, 1.6);
            voiceState.auto = saved.auto !== false;
        }
    } catch (error) {
        console.warn("Could not load voice settings:", error);
    }
}

function saveVoiceSettings() {
    try {
        localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify({
            voiceURI: voiceState.voiceURI,
            rate: voiceState.rate,
            auto: voiceState.auto
        }));
    } catch (error) {
        console.warn("Could not save voice settings:", error);
    }
}

function refreshVoices() {
    if (!("speechSynthesis" in window)) return;

    voiceState.voices = window.speechSynthesis.getVoices();

    voiceSelect.innerHTML = "";

    if (!voiceState.voices.length) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No voices available";
        voiceSelect.appendChild(option);
        return;
    }

    voiceState.voices.forEach(voice => {
        const option = document.createElement("option");
        option.value = voice.voiceURI;
        option.textContent = voice.name + (voice.lang ? " (" + voice.lang + ")" : "");
        voiceSelect.appendChild(option);
    });

    if (!voiceState.voices.some(voice => voice.voiceURI === voiceState.voiceURI)) {
        voiceState.voiceURI = voiceState.voices[0].voiceURI;
    }

    voiceSelect.value = voiceState.voiceURI;
}

function speak(text, force = false) {
    if (!("speechSynthesis" in window) || !text || !text.trim()) return;
    if (!force && !voiceState.auto) return;

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = voiceState.voices.find(item => item.voiceURI === voiceState.voiceURI);

    if (voice) utterance.voice = voice;

    utterance.rate = voiceState.rate;
    utterance.pitch = 1.05;

    window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }
}

loadVoiceSettings();

voiceRate.value = voiceState.rate;
voiceRateValue.textContent = voiceState.rate.toFixed(2) + "x";
autoVoiceInput.checked = voiceState.auto;

if ("speechSynthesis" in window) {
    refreshVoices();
    if (typeof window.speechSynthesis.addEventListener === "function") {
        window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
    }
}

voiceSelect.addEventListener("change", () => {
    voiceState.voiceURI = voiceSelect.value;
    saveVoiceSettings();
});

voiceRate.addEventListener("input", () => {
    voiceState.rate = clamp(Number(voiceRate.value) || 1, 0.6, 1.6);
    voiceRateValue.textContent = voiceState.rate.toFixed(2) + "x";
    saveVoiceSettings();
});

autoVoiceInput.addEventListener("change", () => {
    voiceState.auto = autoVoiceInput.checked;
    saveVoiceSettings();
});

document.getElementById("speakSceneBtn").addEventListener("click", () => {
    const scene = scenes[selectedSceneIndex];
    if (!scene) return;
    stopSpeaking();
    speak(scene.voiceover || scene.dialogue, true);
});

/* =========================================================
   CARTOON CHARACTER
========================================================= */

function drawCharacter(character, design, name) {
    const walk = Math.sin(character.walk);
    const bob = Math.abs(walk) * 3;
    const arm = character.arm;

    const x = character.x;
    const y = character.y;

    const skin = design.skin;
    const suit = design.shirt;
    const ink = "#20262e";

    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ellipse(0, 8, 50, 12, "#00000025");

    ctx.translate(0, -bob);

    // Stick legs
    const legSwing = walk * 8;

    line(-12, -140, -16 + legSwing, -6, ink, 7);
    line(12, -140, 16 - legSwing, -6, ink, 7);

    // Shoes
    ellipse(-22 + legSwing, -4, 14, 6, design.pants);
    ellipse(22 - legSwing, -4, 14, 6, design.pants);

    // Stick arms
    line(-26, -225, -46 + arm * 16, -160, ink, 6);
    line(26, -225, 46 - arm * 16, -160, ink, 6);

    // Hands
    ellipse(-48 + arm * 16, -158, 7, 7, skin, ink, 2);
    ellipse(48 - arm * 16, -158, 7, 7, skin, ink, 2);

    // Suit body
    roundedRect(-32, -245, 64, 112, 26, suit, ink, 3);

    // Shirt collar
    ctx.fillStyle = "#f4efe6";
    ctx.beginPath();
    ctx.moveTo(-12, -240);
    ctx.lineTo(0, -212);
    ctx.lineTo(12, -240);
    ctx.closePath();
    ctx.fill();

    // Tie
    ctx.fillStyle = "#c94f4f";
    ctx.beginPath();
    ctx.moveTo(0, -216);
    ctx.lineTo(-7, -198);
    ctx.lineTo(0, -182);
    ctx.lineTo(7, -198);
    ctx.closePath();
    ctx.fill();

    // Neck
    roundedRect(-9, -262, 18, 24, 6, skin, ink, 2);

    // Head
    ellipse(0, -300, 46, 46, skin, ink, 3);

    drawCharacterHair(design);
    drawCharacterFace(character, design);

    ctx.restore();
}

function drawCharacterHair(design) {
    const hair = design.hair;

    if (design.hairStyle === "bald") return;

    if (design.hairStyle === "long") {
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(-44, -316);
        ctx.quadraticCurveTo(-52, -352, 0, -350);
        ctx.quadraticCurveTo(52, -352, 44, -316);
        ctx.lineTo(40, -258);
        ctx.quadraticCurveTo(30, -274, 28, -304);
        ctx.quadraticCurveTo(0, -320, -28, -304);
        ctx.quadraticCurveTo(-30, -274, -40, -258);
        ctx.closePath();
        ctx.fill();
        return;
    }

    if (design.hairStyle === "spiky") {
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(-40, -330);
        ctx.lineTo(-32, -362);
        ctx.lineTo(-18, -340);
        ctx.lineTo(-8, -372);
        ctx.lineTo(4, -342);
        ctx.lineTo(16, -374);
        ctx.lineTo(26, -342);
        ctx.lineTo(38, -360);
        ctx.lineTo(40, -330);
        ctx.quadraticCurveTo(0, -348, -40, -330);
        ctx.closePath();
        ctx.fill();
        return;
    }

    // short: bowler hat
    ellipse(0, -338, 40, 9, hair);

    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-26, -338);
    ctx.quadraticCurveTo(-24, -372, 0, -372);
    ctx.quadraticCurveTo(24, -372, 26, -338);
    ctx.closePath();
    ctx.fill();

    roundedRect(-26, -345, 52, 8, 4, "#3a3f47");
}

function drawCharacterFace(character, design) {
    const blink = character.blink;
    const eyeY = -308;
    const ink = "#20262e";

    // Eyes
    ellipse(-14, eyeY, 7, blink ? 1 : 9, "#ffffff", ink, 2);
    ellipse(14, eyeY, 7, blink ? 1 : 9, "#ffffff", ink, 2);

    if (!blink) {
        ellipse(-14, eyeY + 2, 3, 4, design.eye);
        ellipse(14, eyeY + 2, 3, 4, design.eye);
    }

    // Brows
    if (design.expression === "angry") {
        line(-24, -322, -6, -316, ink, 3);
        line(24, -322, 6, -316, ink, 3);
    } else if (design.expression === "sad") {
        line(-24, -318, -6, -324, ink, 3);
        line(24, -318, 6, -324, ink, 3);
    } else {
        line(-24, -320, -6, -322, ink, 3);
        line(24, -320, 6, -322, ink, 3);
    }

    // Mouth
    ctx.strokeStyle = "#6b4a3a";
    ctx.lineWidth = 2.5;

    if (design.expression === "surprised") {
        ctx.fillStyle = "#6b4a3a";
        ctx.beginPath();
        ctx.ellipse(0, -283, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
    } else if (design.expression === "sad" || design.expression === "angry") {
        ctx.beginPath();
        ctx.arc(0, -276, 8, Math.PI + 0.2, -0.2);
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.arc(0, -286, 8, 0.2, Math.PI - 0.2);
        ctx.stroke();
    }
}

/* =========================================================
   SPEECH BUBBLE
========================================================= */

function drawSpeechBubble(message, x, y, alpha = 1, scale = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-x, -y);

    const width = 440;
    const height = 105;

    const left = x - width / 2;
    const top = y - height;

    ctx.shadowColor = "#00000025";
    ctx.shadowBlur = 15;
    ctx.shadowOffsetY = 6;

    roundedRect(left, top, width, height, 25, "#ffffff");

    ctx.shadowColor = "transparent";

    // Bubble pointer
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(x - 15, top + height - 2);
    ctx.lineTo(x + 15, top + height - 2);
    ctx.lineTo(x, top + height + 25);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = COLORS.ink;
    ctx.font = "bold 28px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(message, x, top + height / 2);

    ctx.restore();
}

/* =========================================================
   CAPTION
========================================================= */

function drawCaption(message, progress = 1) {
    ctx.save();

    roundedRect(45, 985, 630, 85, 18, "#172538dd");

    const words = message.split(/\s+/).filter(Boolean);

    if (!words.length) {
        ctx.restore();
        return;
    }

    const reveal = clamp(progress / 0.45, 0, 1);
    const shown = Math.max(1, Math.ceil(reveal * words.length));
    const visible = words.slice(0, shown);

    ctx.font = "bold 31px Arial";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    let cursorX = WIDTH / 2 - ctx.measureText(visible.join(" ")).width / 2;

    visible.forEach((word, index) => {
        const isCurrent = index === visible.length - 1 && shown < words.length;
        ctx.fillStyle = isCurrent ? "#ffd95a" : "#ffffff";
        ctx.fillText(word, cursorX, 1027);
        cursorX += ctx.measureText(word + " ").width;
    });

    ctx.restore();
}

/* =========================================================
   STORY SCENES
========================================================= */

function drawTitle() {
    ctx.save();

    const alpha = 1 - sceneProgress(2.5, 4);

    ctx.globalAlpha = alpha;

    roundedRect(55, 90, 610, 140, 22, "#172538dd");

    text("THE WRONG BUTTON", 360, 150, 42, "#ffffff");
    text("A SHORT CARTOON STORY", 360, 195, 19, "#bcd5ee");

    ctx.restore();
}

function updateCharacters() {
    const t = state.time;

    const walkA = clamp(t / 6, 0, 1);
    const walkB = clamp((t - 1) / 5, 0, 1);

    state.characterA.x = smoothMove(210, 260, walkA);
    state.characterB.x = smoothMove(510, 450, walkB);

    state.characterA.walk = t * 7;
    state.characterB.walk = t * 7 + 1;

    state.characterA.arm = Math.sin(t * 2.5);
    state.characterB.arm = Math.sin(t * 2.2 + 1);

    state.characterA.blink =
        Math.sin(t * 3.5) > 0.985 ? 1 : 0;

    state.characterB.blink =
        Math.sin(t * 3.1 + 1) > 0.985 ? 1 : 0;
}

/* =========================================================
   RENDER LOOP
========================================================= */

function updateCamera() {
    const current = getSceneAtTime(state.time);
    const scene = current.scene;
    const span = Math.max(0.001, current.end - current.start);
    const progress = clamp((state.time - current.start) / span, 0, 1);

    const baseZoom = clamp(Number(scene.cameraZoom) || 1, 1, 1.6);
    const motion = scene.cameraMotion || "auto";

    const resolved = motion === "auto"
        ? (scene.prop === "red" ? "shake" : "push-in")
        : motion;

    const target = Math.max(
        baseZoom,
        resolved === "shake" ? 1.08 :
        resolved === "push-in" ? 1.05 :
        baseZoom
    );

    let zoom;

    if (resolved === "pull-out") {
        zoom = target - (target - 1) * easeInOut(progress);
    } else if (resolved === "static") {
        zoom = baseZoom;
    } else {
        zoom = 1 + (target - 1) * easeInOut(progress);
    }

    // Quick punch-in at the start of every scene.
    zoom *= 1 + 0.03 * Math.sin(Math.min(progress / 0.12, 1) * Math.PI);

    let focusX = WIDTH / 2;

    if (scene.prop && scene.prop !== "none") {
        focusX = 360;
    } else if (scene.showA && scene.showB) {
        focusX = (Number(scene.charAX) + Number(scene.charBX)) / 2;
    } else if (scene.showA) {
        focusX = Number(scene.charAX);
    } else if (scene.showB) {
        focusX = Number(scene.charBX);
    }

    if (resolved === "pan-left") focusX += 70 * (1 - 2 * progress);
    if (resolved === "pan-right") focusX -= 70 * (1 - 2 * progress);

    let offsetX = (WIDTH / 2 - focusX) * (zoom - 1) * 0.8;

    if (resolved === "shake") {
        offsetX += Math.sin(state.time * 53) * 7;
    }

    state.cameraZoom = zoom;
    state.cameraX = offsetX;
}

function drawSafeZones() {
    if (!safeZonesInput.checked) return;

    ctx.save();

    const top = HEIGHT * (100 / 1920);
    const bottom = HEIGHT * (250 / 1920);

    ctx.fillStyle = "#ff3b5c22";
    ctx.fillRect(0, 0, WIDTH, top);
    ctx.fillRect(0, HEIGHT - bottom, WIDTH, bottom);

    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = "#ff3b5c99";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.lineTo(WIDTH, top);
    ctx.moveTo(0, HEIGHT - bottom);
    ctx.lineTo(WIDTH, HEIGHT - bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    text("REEL UI SAFE ZONE", WIDTH / 2, top / 2, 15, "#ffffffaa");
    text("CAPTION / UI SAFE ZONE", WIDTH / 2, HEIGHT - bottom / 2, 15, "#ffffffaa");

    ctx.restore();
}

function drawVignette() {
    const gradient = ctx.createRadialGradient(
        WIDTH / 2, HEIGHT / 2, HEIGHT * 0.35,
        WIDTH / 2, HEIGHT / 2, HEIGHT * 0.72
    );
    gradient.addColorStop(0, "#00000000");
    gradient.addColorStop(1, "#0a0e16aa");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    updateCamera();

    ctx.save();

    const zoom = state.cameraZoom;

    ctx.translate(
        WIDTH / 2 + state.cameraX,
        HEIGHT / 2
    );

    ctx.scale(zoom, zoom);

    ctx.translate(-WIDTH / 2, -HEIGHT / 2);

    drawStory();

    ctx.restore();

    drawVignette();
    drawSafeZones();

    updateInterface();
}

/* =========================================================
   PLAYBACK
========================================================= */

function animate(timestamp) {
    if (!state.playing) return;

    if (!state.lastFrame) {
        state.lastFrame = timestamp;
    }

    const delta = Math.min(
        (timestamp - state.lastFrame) / 1000,
        0.05
    );

    state.lastFrame = timestamp;

    state.time += delta;

    if (state.time >= DURATION) {
        state.time = DURATION;
        state.playing = false;
        state.lastFrame = 0;
        stopAmbient();
    }

    render();

    if (state.playing) {
        requestAnimationFrame(animate);
    }
}

function play() {
    if (state.time >= DURATION) {
        state.time = 0;
    }

    if (state.playing) return;

    state.playing = true;
    state.lastFrame = 0;

    startAmbient();

    requestAnimationFrame(animate);
}

function pause() {
    state.playing = false;
    state.lastFrame = 0;

    stopSpeaking();
    stopAmbient();

    render();
}

function reset() {
    pause();

    state.time = 0;
    state.cameraZoom = 1;
    state.cameraX = 0;

    render();
}

/* =========================================================
   VIDEO EXPORT
========================================================= */

async function exportVideo() {
    if (state.exporting) return;

    const supported = [
        "video/mp4;codecs=avc1",
        "video/mp4",
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm"
    ];

    const mimeType = supported.find(type =>
        MediaRecorder.isTypeSupported(type)
    );

    if (!mimeType) {
        exportStatus.textContent =
            "Video recording is not supported by this browser.";
        return;
    }

    pause();

    state.exporting = true;
    state.chunks = [];
    state.time = 0;

    render();

    const stream = canvas.captureStream(FPS);

    state.recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8000000
    });

    state.recorder.ondataavailable = event => {
        if (event.data.size > 0) {
            state.chunks.push(event.data);
        }
    };

    state.recorder.onstop = () => {
        const blob = new Blob(state.chunks, {
            type: mimeType
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "2D_VECTOR_STORY." + (mimeType.includes("mp4") ? "mp4" : "webm");

        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

        state.exporting = false;
        state.recorder = null;

        exportStatus.textContent =
            "Video exported successfully.";

        statusDisplay.textContent = "READY";

        state.time = 0;
        render();
    };

    state.recorder.start(250);

    exportBtn.disabled = true;
    exportStatus.textContent = "Rendering video...";

    const frameDuration = 1 / FPS;
    const totalFrames = DURATION * FPS;

    for (let frame = 0; frame <= totalFrames; frame++) {
        state.time = frame * frameDuration;

        render();

        await new Promise(resolve =>
            setTimeout(resolve, 1000 / FPS)
        );
    }

    state.recorder.stop();
    stream.getTracks().forEach(track => track.stop());

    exportBtn.disabled = false;
}

/* =========================================================
   EVENT LISTENERS
========================================================= */

environmentPresetInput.addEventListener("change", () => {
    updateEnvironment(
        environmentPresetInput.value,
        environment.sky,
        environment.ground
    );
});

environmentSkyInput.addEventListener("input", () => {
    updateEnvironment(
        environment.preset,
        environmentSkyInput.value,
        environment.ground
    );
});

environmentGroundInput.addEventListener("input", () => {
    updateEnvironment(
        environment.preset,
        environment.sky,
        environmentGroundInput.value
    );
});

playBtn.addEventListener("click", play);
pauseBtn.addEventListener("click", pause);
resetBtn.addEventListener("click", reset);

exportBtn.addEventListener("click", exportVideo);

timelineInput.addEventListener("input", event => {
    state.time = clamp(Number(event.target.value), 0, DURATION);

    pause();
});

/* =========================================================
   STAGE 5 - TIMELINE AND SCENE EDITOR
========================================================= */

const SCENE_STORAGE_KEY = "VECTOR_ENGINE_SCENES_V2";

const DEFAULT_SCENES = [
    {
        id: "scene-1",
        title: "The Fall",
        duration: 5,
        dialogue: "",
        caption: "Something fell from the sky...",
        voiceover: "Something fell from the sky.",
        environment: "enchanted",
        prop: "none",
        showA: true,
        showB: false,
        charAX: 300,
        charBX: 520,
        cameraZoom: 1.12,
        cameraMotion: "push-in"
    },
    {
        id: "scene-2",
        title: "The Finding",
        duration: 6,
        dialogue: "Are you lost, little one?",
        caption: "",
        voiceover: "In the tall grass, a tiny light was waiting.",
        environment: "enchanted",
        prop: "star",
        showA: true,
        showB: false,
        charAX: 230,
        charBX: 520,
        cameraZoom: 1.2,
        cameraMotion: "push-in"
    },
    {
        id: "scene-3",
        title: "The Grip",
        duration: 6,
        dialogue: "It's mine! Keep it!",
        caption: "",
        voiceover: "Her friend said: keep it. But the more she held on, the dimmer it glowed.",
        environment: "enchanted",
        prop: "star",
        showA: true,
        showB: true,
        charAX: 245,
        charBX: 485,
        cameraZoom: 1.28,
        cameraMotion: "shake"
    },
    {
        id: "scene-4",
        title: "The Choice",
        duration: 6,
        dialogue: "You belong up there, don't you?",
        caption: "",
        voiceover: "She looked up... and finally understood.",
        environment: "enchanted",
        prop: "star",
        showA: true,
        showB: false,
        charAX: 280,
        charBX: 520,
        cameraZoom: 1.22,
        cameraMotion: "pan-left"
    },
    {
        id: "scene-5",
        title: "The Sky",
        duration: 8,
        dialogue: "",
        caption: "So she let go... and the whole sky lit up.",
        voiceover: "So she let go... and the whole sky lit up.",
        environment: "enchanted",
        prop: "star",
        showA: true,
        showB: true,
        charAX: 245,
        charBX: 485,
        cameraZoom: 1.35,
        cameraMotion: "pull-out"
    }
];

function loadScenes() {
    try {
        const saved = JSON.parse(localStorage.getItem(SCENE_STORAGE_KEY));
        if (Array.isArray(saved) && saved.length > 0) {
            return saved.map((scene, index) => ({
                ...DEFAULT_SCENES[index % DEFAULT_SCENES.length],
                ...scene,
                id: scene.id || "scene-" + index,
                duration: clamp(Number(scene.duration) || 5, 1, 120),
                charAX: clamp(Number(scene.charAX) || 245, 50, 670),
                charBX: clamp(Number(scene.charBX) || 485, 50, 670),
                cameraZoom: clamp(Number(scene.cameraZoom) || 1, 1, 1.6),
                cameraMotion: typeof scene.cameraMotion === "string" ? scene.cameraMotion : "auto",
                voiceover: typeof scene.voiceover === "string" ? scene.voiceover : ""
            }));
        }
    } catch (error) {
        console.warn("Could not load saved scenes:", error);
    }
    return DEFAULT_SCENES.map(scene => ({
        ...scene,
        cameraZoom: clamp(Number(scene.cameraZoom) || 1, 1, 1.6)
    }));
}

let scenes = loadScenes();
let selectedSceneIndex = 0;

const sceneEditorElements = {
    list: document.getElementById("sceneList"),
    title: document.getElementById("sceneTitleInput"),
    duration: document.getElementById("sceneDurationInput"),
    dialogue: document.getElementById("sceneDialogueInput"),
    caption: document.getElementById("sceneCaptionInput"),
    environment: document.getElementById("sceneEnvironmentInput"),
    prop: document.getElementById("scenePropInput"),
    showA: document.getElementById("sceneShowAInput"),
    showB: document.getElementById("sceneShowBInput"),
    charAX: document.getElementById("sceneCharAXInput"),
    charBX: document.getElementById("sceneCharBXInput"),
    cameraZoom: document.getElementById("sceneCameraInput"),
    cameraMotion: document.getElementById("sceneCameraMotionInput"),
    voiceover: document.getElementById("sceneVoiceoverInput"),
    status: document.getElementById("sceneEditorStatus"),
    total: document.getElementById("totalDurationDisplay"),
    add: document.getElementById("addSceneBtn"),
    resetStory: document.getElementById("resetStoryBtn"),
    remove: document.getElementById("deleteSceneBtn"),
    up: document.getElementById("moveSceneUpBtn"),
    down: document.getElementById("moveSceneDownBtn")
};

function saveScenes() {
    try {
        localStorage.setItem(SCENE_STORAGE_KEY, JSON.stringify(scenes));
        return true;
    } catch (error) {
        console.error("Could not save scenes:", error);
        sceneEditorElements.status.textContent = "Could not save scenes. Browser storage may be unavailable.";
        return false;
    }
}

function recalculateDuration() {
    DURATION = scenes.reduce((total, scene) => total + clamp(Number(scene.duration) || 1, 1, 120), 0);
    DURATION = Math.max(1, DURATION);
    state.time = clamp(state.time, 0, DURATION);
    timelineInput.max = String(DURATION);
    sceneEditorElements.total.textContent = "Total duration: " + DURATION + " seconds";
}

/* =========================================================
   STAGE 6 - PROFESSIONAL EDITOR WORKSPACE
========================================================= */

let timelineZoom = 1;

function formatTimelineTime(seconds) {
    const value = Math.max(0, Math.floor(seconds));
    return String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");
}

function renderTimeline() {
    const sceneTrack = document.getElementById("timelineSceneTrack");
    const backgroundTrack = document.getElementById("timelineBackgroundTrack");
    const characterTrack = document.getElementById("timelineCharacterTrack");
    const propTrack = document.getElementById("timelinePropTrack");
    const dialogueTrack = document.getElementById("timelineDialogueTrack");
    const ruler = document.getElementById("timelineRuler");
    if (!sceneTrack || !ruler) return;

    const total = Math.max(1, DURATION);
    const trackWidth = Math.max(700, total * 55 * timelineZoom);
    document.querySelectorAll(".timeline-ruler, .timeline-track-content").forEach(el => {
        el.style.width = trackWidth + "px";
        el.style.minWidth = trackWidth + "px";
    });

    ruler.innerHTML = "";
    const interval = total > 90 ? 10 : total > 45 ? 5 : 5;
    for (let second = 0; second <= total; second += interval) {
        const mark = document.createElement("span");
        mark.className = "ruler-mark";
        mark.style.left = (second / total * 100) + "%";
        mark.textContent = second + "s";
        ruler.appendChild(mark);
    }

    [sceneTrack, backgroundTrack, characterTrack, propTrack, dialogueTrack].forEach(track => {
        track.innerHTML = "";
    });

    scenes.forEach((scene, index) => {
        const duration = Math.max(1, Number(scene.duration) || 1);
        const makeClip = (track, className, label) => {
            const clip = document.createElement("div");
            clip.className = "timeline-clip " + className + (index === selectedSceneIndex ? " selected" : "");
            clip.style.flex = duration + " 1 0";
            clip.style.minWidth = Math.max(70, duration * 12) + "px";
            clip.title = scene.title + " — " + duration + " seconds";
            clip.textContent = label;
            clip.addEventListener("click", () => selectTimelineScene(index));
            track.appendChild(clip);
        };

        makeClip(sceneTrack, "clip-scene", (index + 1) + ". " + scene.title);
        makeClip(backgroundTrack, "clip-background", scene.environment === "current" ? "Environment" : scene.environment);
        makeClip(characterTrack, "clip-character", (scene.showA ? "A" : "") + (scene.showB ? " + B" : "") || "Hidden");
        makeClip(propTrack, "clip-prop", scene.prop === "none" ? "No prop" : scene.prop + " prop");
        makeClip(dialogueTrack, "clip-dialogue", scene.dialogue ? "Dialogue" : (scene.caption ? "Caption" : "—"));
    });

    const count = document.getElementById("timelineSceneCount");
    if (count) count.textContent = scenes.length + " SCENES";
    const totalLabel = document.getElementById("timelineTotal");
    if (totalLabel) totalLabel.textContent = "TOTAL: " + formatTimelineTime(DURATION);
    updateTimelinePlayhead();
}

function selectTimelineScene(index) {
    selectedSceneIndex = clamp(index, 0, scenes.length - 1);
    const start = scenes.slice(0, selectedSceneIndex).reduce((sum, scene) => sum + Number(scene.duration), 0);
    pause();
    state.time = start;
    syncSceneEditor();
    render();
}

function updateTimelinePlayhead() {
    const playhead = document.getElementById("timelinePlayhead");
    if (!playhead) return;
    playhead.style.left = (clamp(state.time / Math.max(1, DURATION), 0, 1) * 100) + "%";
}

function initializeEditorWorkspace() {
    const transport = document.querySelector(".transport");
    const transportTarget = document.getElementById("timelineTransport");
    if (transport && transportTarget) transportTarget.appendChild(transport);

    document.querySelectorAll("[data-dock]").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll("[data-dock]").forEach(tab => tab.classList.toggle("active", tab === button));
            document.querySelectorAll(".dock-content").forEach(panel => {
                panel.hidden = panel.id !== button.dataset.dock;
            });
        });
    });

    document.getElementById("timelineZoomIn")?.addEventListener("click", () => {
        timelineZoom = Math.min(3, timelineZoom * 1.25);
        renderTimeline();
    });
    document.getElementById("timelineZoomOut")?.addEventListener("click", () => {
        timelineZoom = Math.max(0.5, timelineZoom / 1.25);
        renderTimeline();
    });
    document.getElementById("timelineFit")?.addEventListener("click", () => {
        timelineZoom = 1;
        renderTimeline();
    });

    document.querySelectorAll(".tool-button").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll(".tool-button").forEach(tool => tool.classList.toggle("active", tool === button));
        });
    });
}

function renderSceneList() {
    sceneEditorElements.list.innerHTML = "";

    scenes.forEach((scene, index) => {
        const button = document.createElement("button");
        const start = scenes.slice(0, index).reduce((sum, item) => sum + Number(item.duration), 0);
        const end = start + Number(scene.duration);

        button.type = "button";
        button.className = index === selectedSceneIndex ? "active-scene" : "";
        button.textContent = (index + 1) + ". " + scene.title + "  |  " + start + "–" + end + "s";
        button.addEventListener("click", () => {
            selectedSceneIndex = index;
            syncSceneEditor();
            state.time = start;
            pause();
            render();
        });

        sceneEditorElements.list.appendChild(button);
    });
    renderTimeline();
}

function syncSceneEditor() {
    const scene = scenes[selectedSceneIndex];
    if (!scene) return;

    sceneEditorElements.title.value = scene.title;
    sceneEditorElements.duration.value = scene.duration;
    sceneEditorElements.dialogue.value = scene.dialogue;
    sceneEditorElements.caption.value = scene.caption;
    sceneEditorElements.environment.value = scene.environment;
    sceneEditorElements.prop.value = scene.prop;
    sceneEditorElements.showA.checked = scene.showA;
    sceneEditorElements.showB.checked = scene.showB;
    sceneEditorElements.charAX.value = scene.charAX;
    sceneEditorElements.charBX.value = scene.charBX;
    sceneEditorElements.cameraZoom.value = scene.cameraZoom ?? 1;
    sceneEditorElements.cameraMotion.value = scene.cameraMotion || "auto";
    sceneEditorElements.voiceover.value = scene.voiceover || "";

    sceneEditorElements.remove.disabled = scenes.length <= 1;
    sceneEditorElements.up.disabled = selectedSceneIndex === 0;
    sceneEditorElements.down.disabled = selectedSceneIndex === scenes.length - 1;

    renderSceneList();
}

function updateSelectedScene(field, value) {
    const scene = scenes[selectedSceneIndex];
    if (!scene) return;

    if (field === "duration") {
        value = clamp(Math.round(Number(value) || 1), 1, 120);
        sceneEditorElements.duration.value = value;
    }

    if (field === "charAX" || field === "charBX") {
        value = clamp(Math.round(Number(value) || 50), 50, 670);
        sceneEditorElements[field].value = value;
    }

    if (field === "cameraZoom") {
        value = clamp(Number(value) || 1, 1, 1.6);
        sceneEditorElements.cameraZoom.value = value;
    }

    scene[field] = value;

    recalculateDuration();
    saveScenes();
    renderSceneList();
    sceneEditorElements.status.textContent = "Updated: " + scene.title;
    render();
}

sceneEditorElements.title.addEventListener("input", event => updateSelectedScene("title", event.target.value));
sceneEditorElements.duration.addEventListener("change", event => updateSelectedScene("duration", event.target.value));
sceneEditorElements.dialogue.addEventListener("input", event => updateSelectedScene("dialogue", event.target.value));
sceneEditorElements.caption.addEventListener("input", event => updateSelectedScene("caption", event.target.value));
sceneEditorElements.environment.addEventListener("change", event => updateSelectedScene("environment", event.target.value));
sceneEditorElements.prop.addEventListener("change", event => updateSelectedScene("prop", event.target.value));
sceneEditorElements.showA.addEventListener("change", event => updateSelectedScene("showA", event.target.checked));
sceneEditorElements.showB.addEventListener("change", event => updateSelectedScene("showB", event.target.checked));
sceneEditorElements.charAX.addEventListener("change", event => updateSelectedScene("charAX", event.target.value));
sceneEditorElements.charBX.addEventListener("change", event => updateSelectedScene("charBX", event.target.value));
sceneEditorElements.cameraZoom.addEventListener("change", event => updateSelectedScene("cameraZoom", event.target.value));
sceneEditorElements.cameraMotion.addEventListener("change", event => updateSelectedScene("cameraMotion", event.target.value));
sceneEditorElements.voiceover.addEventListener("input", event => updateSelectedScene("voiceover", event.target.value));

sceneEditorElements.add.addEventListener("click", () => {
    const source = scenes[selectedSceneIndex] || DEFAULT_SCENES[0];
    const newScene = {
        ...source,
        id: "scene-" + Date.now() + "-" + Math.random().toString(16).slice(2),
        title: "New Scene",
        duration: 5,
        dialogue: "",
        caption: "",
        environment: "current",
        prop: "none"
    };

    scenes.splice(selectedSceneIndex + 1, 0, newScene);
    selectedSceneIndex++;
    recalculateDuration();
    saveScenes();
    syncSceneEditor();
    sceneEditorElements.status.textContent = "New scene added.";
    render();
});

sceneEditorElements.remove.addEventListener("click", () => {
    if (scenes.length <= 1) return;
    scenes.splice(selectedSceneIndex, 1);
    selectedSceneIndex = Math.min(selectedSceneIndex, scenes.length - 1);
    recalculateDuration();
    saveScenes();
    syncSceneEditor();
    sceneEditorElements.status.textContent = "Scene deleted.";
    render();
});

sceneEditorElements.up.addEventListener("click", () => {
    if (selectedSceneIndex <= 0) return;
    [scenes[selectedSceneIndex - 1], scenes[selectedSceneIndex]] = [scenes[selectedSceneIndex], scenes[selectedSceneIndex - 1]];
    selectedSceneIndex--;
    recalculateDuration();
    saveScenes();
    syncSceneEditor();
    sceneEditorElements.status.textContent = "Scene moved up.";
    render();
});

sceneEditorElements.down.addEventListener("click", () => {
    if (selectedSceneIndex >= scenes.length - 1) return;
    [scenes[selectedSceneIndex + 1], scenes[selectedSceneIndex]] = [scenes[selectedSceneIndex], scenes[selectedSceneIndex + 1]];
    selectedSceneIndex++;
    recalculateDuration();
    saveScenes();
    syncSceneEditor();
    sceneEditorElements.status.textContent = "Scene moved down.";
    render();
});

sceneEditorElements.resetStory.addEventListener("click", () => {
    if (!confirm("Reset the story to its default scenes? Saved scene edits will be lost.")) return;

    scenes = DEFAULT_SCENES.map(scene => ({ ...scene }));
    selectedSceneIndex = 0;
    recalculateDuration();
    saveScenes();
    syncSceneEditor();
    state.time = 0;
    pause();
    render();
    sceneEditorElements.status.textContent = "Story reset to defaults.";
});

function getSceneAtTime(time) {
    let start = 0;
    for (let index = 0; index < scenes.length; index++) {
        const scene = scenes[index];
        const end = start + Number(scene.duration);
        if (time < end || index === scenes.length - 1) {
            return { scene, index, start, end };
        }
        start = end;
    }
    return { scene: scenes[0], index: 0, start: 0, end: scenes[0].duration };
}

function starPath(x, y, spikes, outerRadius, innerRadius) {
    ctx.beginPath();

    for (let i = 0; i < spikes * 2; i++) {
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;

        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }

    ctx.closePath();
}

function drawStarProp() {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 2.2);
    const radius = 66 + pulse * 10;

    const glow = ctx.createRadialGradient(360, 690, 8, 360, 690, radius * 2.4);
    glow.addColorStop(0, "#fff6c9");
    glow.addColorStop(0.35, "#ffd95a88");
    glow.addColorStop(1, "#ffd95a00");
    ctx.fillStyle = glow;
    ctx.fillRect(360 - radius * 2.4, 690 - radius * 2.4, radius * 4.8, radius * 4.8);

    starPath(360, 690, 5, 30 + pulse * 4, 14 + pulse * 2);
    ctx.fillStyle = "#fff3b0";
    ctx.fill();
    ctx.strokeStyle = "#e8b53a";
    ctx.lineWidth = 3;
    ctx.stroke();

    for (let i = 0; i < 10; i++) {
        const angle = i * 0.7 + state.time * 0.8;
        const distance = 52 + Math.sin(state.time * 2 + i) * 16;
        const x = 360 + Math.cos(angle) * distance;
        const y = 690 + Math.sin(angle) * distance * 0.7;

        ctx.fillStyle = "#fff6c9cc";
        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 3) * 1.2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawSceneProp(prop) {
    if (!prop || prop === "none") return;

    if (prop === "star") {
        drawStarProp();
        return;
    }

    const buttonColor = prop === "red" ? "#ff4b3e" : prop === "green" ? "#30b66a" : "#273d56";
    const glowColor = prop === "red" ? "#ff4b3e" : prop === "green" ? "#30b66a" : "#ffd95a";

    const pulse = 0.5 + 0.5 * Math.sin(state.time * 3);
    const glowRadius = 130 + pulse * 35;

    const glow = ctx.createRadialGradient(360, 657, 15, 360, 657, glowRadius);
    glow.addColorStop(0, glowColor + "66");
    glow.addColorStop(1, glowColor + "00");
    ctx.fillStyle = glow;
    ctx.fillRect(360 - glowRadius, 657 - glowRadius, glowRadius * 2, glowRadius * 2);

    roundedRect(300, 610, 120, 95, 15, "#e6b84c", "#8a6420", 3);
    roundedRect(325, 630, 70, 55, 8, buttonColor, "#1f2b3c", 2);
    ellipse(360, 657, prop === "yellow" ? 8 : 18, prop === "yellow" ? 8 : 18, prop === "yellow" ? "#ffffff" : buttonColor);
    ellipse(352, 647, prop === "yellow" ? 3 : 6, 4, "#ffffff55");
}

function drawConfetti(progress) {
    const colors = ["#ffd95a", "#ff6b6b", "#6bd5ff", "#7dff9b", "#ff9de2"];

    for (let i = 0; i < 26; i++) {
        const seed = ((i * 137) % 100) / 100;
        const fall = (progress * 1.6 + seed) % 1;
        const x = 360 + Math.sin(i * 2.3 + progress * 6) * (110 + seed * 200);
        const y = 120 + fall * 700;
        const size = 5 + (i % 3) * 3;
        const alpha = Math.sin(fall * Math.PI);

        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = colors[i % colors.length];
        ctx.translate(x, y);
        ctx.rotate(progress * 8 + i);
        ctx.fillRect(-size / 2, -size / 2, size, size * 1.6);
        ctx.restore();
    }
}

function drawStory() {
    updateCharacters();

    const current = getSceneAtTime(state.time);
    const scene = current.scene;
    const progress = sceneProgress(current.start, current.end);
    const originalPreset = environment.preset;

    if (state.playing && current.index !== lastSfxSceneIndex) {
        playSceneSfx(scene);
        speak(scene.voiceover);
    }

    lastSfxSceneIndex = current.index;

    if (current.index !== selectedSceneIndex && scenes[current.index]) {
        selectedSceneIndex = current.index;
        syncSceneEditor();
    }

    if (scene.environment && scene.environment !== "current") {
        environment.preset = scene.environment;
    }

    drawBackground();
    environment.preset = originalPreset;

    const characterA = { ...state.characterA, x: scene.charAX, y: 880 };
    const characterB = { ...state.characterB, x: scene.charBX, y: 880 };

    if (scene.showA) drawCharacter(characterA, getCastDesign("a"), "MAYA");
    if (scene.showB) drawCharacter(characterB, getCastDesign("b"), "LUNA");

    drawSceneProp(scene.prop);

    if (scene.prop === "red" || (scene.prop === "star" && current.index === scenes.length - 1)) {
        drawConfetti(progress);
    }

    if (scene.dialogue && scene.dialogue.trim()) {
        const speakerX = scene.showB ? scene.charBX : scene.charAX;
        const bubbleScale = 0.85 + 0.15 * easeInOut(clamp(progress / 0.18, 0, 1));
        drawSpeechBubble(scene.dialogue, clamp(speakerX, 240, 480), 490, 1, bubbleScale);
    }

    if (scene.caption && scene.caption.trim()) {
        drawCaption(scene.caption, progress);
    }

    roundedRect(55, 90, 610, 75, 18, "#172538cc");
    text(scene.title.toUpperCase(), 360, 137, 30, "#ffffff");

    sceneInfo.textContent =
        "Scene " + (current.index + 1) + " of " + scenes.length + " — " + scene.title +
        " (" + scene.duration + " seconds)";
}

function updateInterface() {
    const current = Math.floor(state.time);
    const total = Math.floor(DURATION);
    const currentTime = String(Math.floor(current / 60)).padStart(2, "0") + ":" + String(current % 60).padStart(2, "0");
    const totalTime = String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");

    timeDisplay.textContent = currentTime + " / " + totalTime;
    timelineInput.max = String(DURATION);
    timelineInput.value = state.time;

    statusDisplay.textContent =
        state.exporting ? "EXPORTING" :
        state.playing ? "PLAYING" : "READY";

    updateTimelinePlayhead();
}

initializeEditorWorkspace();
recalculateDuration();
syncSceneEditor();
renderTimeline();

/* =========================================================
   INITIALIZATION
========================================================= */

render();

console.log(
    "2D VECTOR ENGINE INITIALIZED"
);
