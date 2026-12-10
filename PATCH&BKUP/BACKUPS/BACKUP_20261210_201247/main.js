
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

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;
const DURATION = 30;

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

function roundedRect(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
}

function ellipse(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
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

function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, 850);
    sky.addColorStop(0, COLORS.skyTop);
    sky.addColorStop(1, COLORS.skyBottom);

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Sun
    ellipse(570, 160, 65, 65, "#ffdc79");

    drawCloud(130, 190, 1.1);
    drawCloud(430, 270, 0.8);

    // Distant hills
    ctx.fillStyle = "#a1d28a";
    ctx.beginPath();
    ctx.moveTo(0, 640);
    ctx.quadraticCurveTo(170, 420, 340, 630);
    ctx.quadraticCurveTo(530, 400, 720, 620);
    ctx.lineTo(720, 900);
    ctx.lineTo(0, 900);
    ctx.fill();

    // Grass
    ctx.fillStyle = COLORS.grass;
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
   CARTOON CHARACTER
========================================================= */

function drawCharacter(character, shirtColor, name) {
    const walk = Math.sin(character.walk) * 9;
    const arm = character.arm;

    const x = character.x;
    const y = character.y;

    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ellipse(0, 8, 57, 14, "#00000025");

    // Legs
    line(-17, -100, -22 + walk, -8, "#263448", 16);
    line(17, -100, 22 - walk, -8, "#263448", 16);

    // Shoes
    line(-22 + walk, -8, -38 + walk, -5, "#34475d", 13);
    line(22 - walk, -8, 38 - walk, -5, "#34475d", 13);

    // Arms
    line(-32, -215, -52 + arm * 20, -145, COLORS.skin, 16);
    line(32, -215, 52 - arm * 20, -145, COLORS.skin, 16);

    // Body
    roundedRect(-38, -245, 76, 145, 22, shirtColor);

    // Neck
    roundedRect(-13, -275, 26, 40, 8, COLORS.skin);

    // Head
    ellipse(0, -310, 49, 54, COLORS.skin);

    // Hair
    ctx.fillStyle = "#382a27";
    ctx.beginPath();
    ctx.moveTo(-47, -310);
    ctx.quadraticCurveTo(-55, -370, -4, -367);
    ctx.quadraticCurveTo(45, -385, 49, -320);
    ctx.lineTo(28, -338);
    ctx.lineTo(5, -348);
    ctx.lineTo(-12, -330);
    ctx.lineTo(-34, -338);
    ctx.closePath();
    ctx.fill();

    // Eyes
    ellipse(-17, -315, 5, character.blink ? 1 : 7, "#273341");
    ellipse(17, -315, 5, character.blink ? 1 : 7, "#273341");

    // Eyebrows
    line(-27, -332, -12, -335, "#382a27", 4);
    line(12, -335, 27, -332, "#382a27", 4);

    // Smile
    ctx.beginPath();
    ctx.arc(0, -295, 15, 0.15, Math.PI - 0.15);
    ctx.strokeStyle = "#8d453d";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Shirt detail
    line(-18, -225, 18, -225, "#ffffff70", 3);

    ctx.restore();
}

/* =========================================================
   SPEECH BUBBLE
========================================================= */

function drawSpeechBubble(message, x, y, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;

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

function drawCaption(message) {
    ctx.save();

    roundedRect(45, 1090, 630, 85, 18, "#172538dd");

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 31px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(message, WIDTH / 2, 1132);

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

function drawStory() {
    updateCharacters();

    drawBackground();

    // Scene 1: Introduction
    if (state.time < 5) {
        drawTitle();

        drawCharacter(
            state.characterA,
            COLORS.shirtA,
            "ALEX"
        );

        drawCharacter(
            state.characterB,
            COLORS.shirtB,
            "SAM"
        );

        drawCaption("Two friends found something strange.");
    }

    // Scene 2: The discovery
    else if (state.time < 11) {
        drawCharacter(state.characterA, COLORS.shirtA, "ALEX");
        drawCharacter(state.characterB, COLORS.shirtB, "SAM");

        roundedRect(300, 610, 120, 95, 15, "#e6b84c");
        roundedRect(325, 630, 70, 55, 8, "#273d56");
        ellipse(360, 657, 8, 8, "#ffffff");

        drawSpeechBubble(
            "What does this button do?",
            475,
            490
        );

        drawCaption("They discover a mysterious button.");
    }

    // Scene 3: The warning
    else if (state.time < 17) {
        drawCharacter(state.characterA, COLORS.shirtA, "ALEX");
        drawCharacter(state.characterB, COLORS.shirtB, "SAM");

        roundedRect(300, 610, 120, 95, 15, "#e6b84c");
        roundedRect(325, 630, 70, 55, 8, "#273d56");

        drawSpeechBubble(
            "Don't press it!",
            245,
            490
        );

        drawCaption("But Sam has another idea...");
    }

    // Scene 4: The surprise
    else if (state.time < 24) {
        drawCharacter(state.characterA, COLORS.shirtA, "ALEX");
        drawCharacter(state.characterB, COLORS.shirtB, "SAM");

        roundedRect(300, 610, 120, 95, 15, "#e6b84c");
        roundedRect(325, 630, 70, 55, 8, "#ff4b3e");

        // Shock effect
        const pulse = 1 + Math.sin(state.time * 12) * 0.12;

        ctx.save();
        ctx.translate(360, 657);
        ctx.scale(pulse, pulse);
        ellipse(0, 0, 18, 18, "#ffdf54");
        ctx.restore();

        drawSpeechBubble(
            "I pressed it!",
            470,
            480
        );

        drawCaption("Something unexpected happens!");
    }

    // Scene 5: Ending
    else {
        drawCharacter(state.characterA, COLORS.shirtA, "ALEX");
        drawCharacter(state.characterB, COLORS.shirtB, "SAM");

        roundedRect(300, 610, 120, 95, 15, "#e6b84c");
        roundedRect(325, 630, 70, 55, 8, "#30b66a");

        drawSpeechBubble(
            "It was just the light switch!",
            360,
            480
        );

        drawCaption("Sometimes curiosity is dangerous!");
    }

    // Scene number
    const sceneNumber =
        state.time < 5 ? 1 :
        state.time < 11 ? 2 :
        state.time < 17 ? 3 :
        state.time < 24 ? 4 : 5;

    sceneInfo.textContent =
        `Scene ${sceneNumber} — ${
            ["Introduction", "Discovery", "Warning", "Surprise", "Ending"][sceneNumber - 1]
        }`;
}

/* =========================================================
   RENDER LOOP
========================================================= */

function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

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

    updateInterface();
}

function updateInterface() {
    const current = Math.floor(state.time);
    const minutes = String(Math.floor(current / 60)).padStart(2, "0");
    const seconds = String(current % 60).padStart(2, "0");

    timeDisplay.textContent =
        `${minutes}:${seconds} / 00:30`;

    timelineInput.value = state.time;

    statusDisplay.textContent =
        state.exporting ? "EXPORTING" :
        state.playing ? "PLAYING" : "READY";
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

    requestAnimationFrame(animate);
}

function pause() {
    state.playing = false;
    state.lastFrame = 0;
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
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm"
    ];

    const mimeType = supported.find(type =>
        MediaRecorder.isTypeSupported(type)
    );

    if (!mimeType) {
        exportStatus.textContent =
            "WebM recording is not supported by this browser.";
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
        link.download = "2D_VECTOR_STORY.webm";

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

playBtn.addEventListener("click", play);
pauseBtn.addEventListener("click", pause);
resetBtn.addEventListener("click", reset);

exportBtn.addEventListener("click", exportVideo);

timelineInput.addEventListener("input", event => {
    pause();

    state.time = Number(event.target.value);

    render();
});

/* =========================================================
   INITIALIZATION
========================================================= */

render();

console.log(
    "2D VECTOR ENGINE INITIALIZED"
);
