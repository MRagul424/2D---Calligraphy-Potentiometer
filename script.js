
==================== FILE: script.js ====================

"use strict";

/* =====================================================
   G0806 - CALLIGRAPHY POTENTIOMETER
   NEON EDITION 3.0
===================================================== */


/* =====================================================
   1. DOM ELEMENTS
===================================================== */

const $ = id => document.getElementById(id);

const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 1000;
const H = 600;

const UI = {
    level: $("levelDisplay"),
    score: $("scoreDisplay"),
    time: $("timeDisplay"),
    accuracy: $("accuracyDisplay"),

    mission: $("missionText"),

    connection: $("connectionStatus"),
    motorA: $("motorAStatus"),
    motorB: $("motorBStatus"),
    wiper: $("wiperStatus"),

    precision: $("precisionMeter"),
    precisionValue: $("precisionValue"),

    voltageA: $("voltageA"),
    voltageB: $("voltageB"),
    targetVoltage: $("targetVoltageDisplay"),

    progress: $("progressBar"),
    progressText: $("progressText"),
    instruction: $("instructionText"),

    gameState: $("gameState"),
    headerStatus: $("headerStatus"),

    menuOverlay: $("menuOverlay"),
    levelSelectOverlay: $("levelSelectOverlay"),
    settingsOverlay: $("settingsOverlay"),
    instructionsOverlay: $("instructionsOverlay"),
    pauseOverlay: $("pauseOverlay"),
    resultOverlay: $("resultOverlay"),

    startButton: $("startButton"),

    menuLevelButton: $("menuLevelButton"),
    settingsButton: $("settingsButton"),
    instructionsButton: $("instructionsButton"),

    menuSoundButton: $("menuSoundButton"),
    settingsSoundButton: $("settingsSoundButton"),

    settingsBackButton: $("settingsBackButton"),
    instructionsBackButton: $("instructionsBackButton"),

    chooseLevelOne: $("chooseLevelOne"),
    chooseLevelTwo: $("chooseLevelTwo"),
    levelSelectBackButton: $("levelSelectBackButton"),

    pauseButton: $("pauseButton"),
    resumeButton: $("resumeButton"),
    restartButton: $("restartButton"),
    soundButton: $("soundButton"),
    hintButton: $("hintButton"),

    mainMenuButton: $("mainMenuButton"),
    pauseMenuButton: $("pauseMenuButton"),

    nextButton: $("nextButton"),
    resultMenuButton: $("resultMenuButton"),

    resultIcon: $("resultIcon"),
    resultTitle: $("resultTitle"),
    resultMessage: $("resultMessage"),
    finalScore: $("finalScore"),

    menuLevelInfo: $("menuLevelInfo")
};


/* =====================================================
   2. CONFIGURATION
===================================================== */

const COLORS = {
    bg: "#120d1f",
    panel: "#241a38",

    lime: "#d6ff63",
    purple: "#b9a4ff",
    coral: "#ff7a90",
    mint: "#67e8d5",

    text: "#f4f0ff",
    muted: "#a69bbd"
};

const MECHANICS = {
    supplyVoltage: 10,
    trackStart: 320,
    trackEnd: 680,
    soundCooldown: 450
};

const LEVEL_ONE = {
    targetVoltage: 5,
    tolerance: 0.25,
    duration: 90,
    holdDuration: 3,

    completionScore: 1000,
    timeBonusPerSecond: 10,
    precisionBonus: 5
};

const LEVEL_TWO = {
    duration: 75,
    holdDuration: 2,
    tolerance: 0.18,

    stageScore: 500,
    timeBonusPerSecond: 15,
    precisionBonus: 8,

    stages: [
        {
            targetVoltage: 7,
            label: "STAGE 1 - HIGH OUTPUT"
        },
        {
            targetVoltage: 3,
            label: "STAGE 2 - LOW OUTPUT"
        },
        {
            targetVoltage: 8,
            label: "STAGE 3 - PRECISION PEAK"
        }
    ]
};


/* =====================================================
   3. GAME STATE
===================================================== */

const game = {
    running: false,
    paused: false,

    level: 1,
    score: 0,

    timeRemaining: LEVEL_ONE.duration,

    voltageA: 8,
    voltageB: 2,

    targetVoltage: 5,

    accuracy: 0,
    stableTime: 0,

    wiperPosition: 0.2,

    sound: true,
    hasAdjusted: false,

    levelComplete: false,
    levelFailed: false,

    levelTwoStage: 0,
    levelTwoCompletedStages: 0,

    particles: [],

    animationTime: 0,
    lastFrame: 0,

    voltagePulse: 0,
    collisionFlash: 0,

    lastErrorSound: 0
};

let selectedLevel = 1;
let isDragging = false;
let audioContext = null;


/* =====================================================
   4. GAME STATE DISPLAY
===================================================== */

function setGameState(label, className = "") {

    UI.gameState.textContent = label;

    UI.gameState.classList.remove(
        "running",
        "paused",
        "error"
    );

    if (className) {
        UI.gameState.classList.add(className);
    }

    if (UI.headerStatus) {

        if (label === "RUNNING") {
            UI.headerStatus.textContent = "MISSION ACTIVE";
        } else if (label === "PAUSED") {
            UI.headerStatus.textContent = "MISSION PAUSED";
        } else if (label === "MISSION FAILED") {
            UI.headerStatus.textContent = "MISSION FAILED";
        } else if (
            label === "LEVEL COMPLETE" ||
            label === "MASTER CONTROL COMPLETE"
        ) {
            UI.headerStatus.textContent = "MISSION COMPLETE";
        } else {
            UI.headerStatus.textContent = "SYSTEM READY";
        }
    }
}


/* =====================================================
   5. CANVAS SETUP
===================================================== */

function initializeCanvas() {

    canvas.width = W;
    canvas.height = H;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
}

function roundedRect(x, y, w, h, r, fill, stroke) {

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);

    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }

    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }
}

function drawText(
    text,
    x,
    y,
    size = 16,
    color = COLORS.text,
    align = "center",
    font = "DM Sans"
) {

    ctx.fillStyle = color;

    ctx.font = `700 ${size}px "${font}"`;

    ctx.textAlign = align;
    ctx.textBaseline = "middle";

    ctx.fillText(text, x, y);
}

function drawLine(x1, y1, x2, y2, color, width = 2) {

    ctx.beginPath();

    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);

    ctx.strokeStyle = color;
    ctx.lineWidth = width;

    ctx.stroke();
}

function drawCircle(x, y, radius, fill, stroke) {

    ctx.beginPath();

    ctx.arc(
        x,
        y,
        radius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = fill;
    ctx.fill();

    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}


/* =====================================================
   6. BACKGROUND
===================================================== */

function drawBackground() {

    const gradient = ctx.createLinearGradient(
        0, 0, W, H
    );

    gradient.addColorStop(0, "#302047");
    gradient.addColorStop(0.48, "#1c1530");
    gradient.addColorStop(1, "#100b1c");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Technical grid

    ctx.strokeStyle = "rgba(185,164,255,0.065)";
    ctx.lineWidth = 1;

    for (let x = 0; x < W; x += 40) {
        drawLine(
            x, 0, x, H,
            "rgba(185,164,255,0.065)"
        );
    }

    for (let y = 0; y < H; y += 40) {
        drawLine(
            0, y, W, y,
            "rgba(185,164,255,0.065)"
        );
    }

    roundedRect(
        15, 15,
        W - 30,
        H - 30,
        15,
        null,
        "rgba(185,164,255,0.55)"
    );

    roundedRect(
        23, 23,
        W - 46,
        H - 46,
        10,
        null,
        "rgba(214,255,99,0.16)"
    );
}


/* =====================================================
   7. DECORATIONS
===================================================== */

function drawDecorations() {

    const corners = [
        [40, 40],
        [960, 40],
        [40, 560],
        [960, 560]
    ];

    corners.forEach(([x, y]) => {

        drawCircle(x, y, 6, COLORS.lime);
        drawCircle(x, y, 2, "#ffffff");
    });

    ctx.save();

    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = COLORS.purple;
    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.moveTo(100, 180);

    ctx.bezierCurveTo(
        150, 130,
        190, 220,
        130, 245
    );

    ctx.bezierCurveTo(
        90, 255,
        110, 190,
        150, 200
    );

    ctx.stroke();

    ctx.beginPath();

    ctx.moveTo(900, 180);

    ctx.bezierCurveTo(
        850, 130,
        810, 220,
        870, 245
    );

    ctx.bezierCurveTo(
        910, 255,
        890, 190,
        850, 200
    );

    ctx.stroke();

    ctx.restore();
}


/* =====================================================
   8. CHAMBER HEADER
===================================================== */

function drawChamberHeader() {

    drawText(
        "THE ART OF PRECISION",
        500, 88,
        27,
        COLORS.lime,
        "center",
        "Barlow Condensed"
    );

    drawText(
        "CALLIGRAPHY ENGINEERING CHAMBER",
        500, 120,
        12,
        COLORS.purple,
        "center",
        "Space Grotesk"
    );

    drawLine(
        290, 145,
        710, 145,
        COLORS.purple,
        1.5
    );
}


/* =====================================================
   9. POTENTIOMETER HOUSING
===================================================== */

function drawPotentiometerHousing() {

    roundedRect(
        215, 175,
        570, 205,
        16,
        "#392a50",
        COLORS.purple
    );

    roundedRect(
        230, 190,
        540, 175,
        11,
        "#171025",
        "rgba(185,164,255,0.45)"
    );

    drawText(
        "PRECISION POTENTIOMETER",
        500, 215,
        16,
        COLORS.lime,
        "center",
        "Space Grotesk"
    );

    drawText(
        "VARIABLE RESISTANCE CONTROL",
        500, 240,
        11,
        COLORS.muted,
        "center",
        "DM Sans"
    );
}


/* =====================================================
   10. RESISTIVE TRACK
===================================================== */

function drawResistiveTrack() {

    const startX = MECHANICS.trackStart;
    const endX = MECHANICS.trackEnd;

    const y = 300;

    roundedRect(
        startX,
        y - 14,
        endX - startX,
        28,
        7,
        "#0c0815",
        COLORS.purple
    );

    const gradient = ctx.createLinearGradient(
        startX, 0,
        endX, 0
    );

    gradient.addColorStop(0, COLORS.coral);
    gradient.addColorStop(0.5, COLORS.lime);
    gradient.addColorStop(1, COLORS.mint);

    roundedRect(
        startX + 8,
        y - 5,
        endX - startX - 16,
        10,
        4,
        gradient
    );

    for (let i = 0; i <= 10; i++) {

        const x =
            startX +
            (endX - startX) * i / 10;

        drawLine(
            x,
            y + 18,
            x,
            y + (i % 5 === 0 ? 31 : 24),
            COLORS.purple,
            1.5
        );

        if (i % 2 === 0) {

            drawText(
                `${i * 10}%`,
                x,
                y + 45,
                10,
                COLORS.muted
            );
        }
    }

    drawText(
        "RESISTIVE ELEMENT",
        500, 375,
        10,
        COLORS.purple,
        "center",
        "Space Grotesk"
    );
}


/* =====================================================
   11. WIPER
===================================================== */

function drawWiper() {

    const x =
        MECHANICS.trackStart +
        game.wiperPosition *
        (MECHANICS.trackEnd - MECHANICS.trackStart);

    const pulse =
        0.5 +
        Math.sin(game.animationTime * 0.005) * 0.5;

    ctx.save();

    ctx.shadowColor = COLORS.lime;
    ctx.shadowBlur = 10 + pulse * 8;

    drawLine(
        x, 265,
        x, 286,
        COLORS.lime,
        5
    );

    drawCircle(
        x, 300,
        10,
        COLORS.lime,
        "#ffffff"
    );

    ctx.restore();

    drawCircle(
        x, 300,
        3,
        "#ffffff"
    );

    roundedRect(
        x - 36,
        253,
        72,
        23,
        5,
        "#302348",
        COLORS.lime
    );

    drawText(
        `${Math.round(game.wiperPosition * 100)}%`,
        x, 265,
        10,
        COLORS.lime,
        "center",
        "Space Grotesk"
    );
}


/* =====================================================
   12. CONNECTIONS
===================================================== */

function drawConnections() {

    drawLine(
        320, 300,
        280, 300,
        COLORS.purple,
        4
    );

    drawLine(
        280, 300,
        280, 425,
        COLORS.purple,
        4
    );

    drawLine(
        680, 300,
        720, 300,
        COLORS.purple,
        4
    );

    drawLine(
        720, 300,
        720, 425,
        COLORS.purple,
        4
    );

    drawLine(
        500, 310,
        500, 425,
        COLORS.purple,
        4
    );

    [
        [280, 425],
        [500, 425],
        [720, 425]
    ].forEach(([x, y]) => {

        drawCircle(
            x, y,
            6,
            COLORS.lime
        );
    });
}


/* =====================================================
   13. MOTOR DISPLAY
===================================================== */

function drawMotor(x, y, label, voltage, color) {

    roundedRect(
        x - 95,
        y - 42,
        190,
        85,
        10,
        "#302348",
        COLORS.purple
    );

    roundedRect(
        x - 85,
        y - 32,
        170,
        65,
        7,
        "#120d1f",
        "rgba(185,164,255,0.4)"
    );

    drawCircle(
        x - 55,
        y,
        19,
        "#392a50",
        color
    );

    drawCircle(
        x - 55,
        y,
        9,
        color
    );

    drawLine(
        x - 55, y - 12,
        x - 55, y + 12,
        "#171025",
        2
    );

    drawLine(
        x - 67, y,
        x - 43, y,
        "#171025",
        2
    );

    drawText(
        label,
        x + 20,
        y - 12,
        11,
        COLORS.text,
        "center",
        "Space Grotesk"
    );

    drawText(
        voltage.toFixed(2) + " V",
        x + 20,
        y + 13,
        17,
        color,
        "center",
        "Space Grotesk"
    );
}

function drawMotors() {

    drawMotor(
        280, 475,
        "MOTOR A",
        game.voltageA,
        COLORS.purple
    );

    drawMotor(
        720, 475,
        "MOTOR B",
        game.voltageB,
        COLORS.mint
    );
}


/* =====================================================
   14. TARGET DISPLAY
===================================================== */

function drawTarget() {

    roundedRect(
        390, 410,
        220, 72,
        10,
        "#302348",
        COLORS.lime
    );

    drawText(
        "TARGET VOLTAGE",
        500, 431,
        10,
        COLORS.purple,
        "center",
        "Space Grotesk"
    );

    drawText(
        game.targetVoltage.toFixed(2) + " V",
        500, 458,
        22,
        COLORS.lime,
        "center",
        "Space Grotesk"
    );
}


/* =====================================================
   15. PARTICLES
===================================================== */

function createParticles(x, y, amount = 8) {

    for (let i = 0; i < amount; i++) {

        const angle = Math.random() * Math.PI * 2;
        const speed = 0.4 + Math.random() * 2;

        game.particles.push({

            x,
            y,

            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,

            life: 700 + Math.random() * 500,
            maxLife: 1200,

            size: 2 + Math.random() * 3
        });
    }
}

function updateParticles(delta) {

    game.particles = game.particles.filter(p => {

        p.x += p.vx * delta * 0.06;
        p.y += p.vy * delta * 0.06;

        p.life -= delta;

        return p.life > 0;
    });
}

function drawParticles() {

    game.particles.forEach(p => {

        ctx.save();

        ctx.globalAlpha = Math.max(
            0,
            p.life / p.maxLife
        );

        drawCircle(
            p.x,
            p.y,
            p.size,
            COLORS.lime
        );

        ctx.restore();
    });
}


/* =====================================================
   16. COMPLETE RENDERER
===================================================== */

function renderGame() {
    try {

    ctx.clearRect(0, 0, W, H);

    drawBackground();
    drawDecorations();
    drawChamberHeader();

    drawPotentiometerHousing();

    drawConnections();
    drawResistiveTrack();
    drawWiper();

    drawMotors();
    drawTarget();

    drawParticles();

    if (game.collisionFlash > 0) {

        ctx.fillStyle =
            `rgba(255,122,144,${game.collisionFlash * 0.12})`;

        ctx.fillRect(
            50, 50,
            900, 500
        );
    }

    drawLine(
        130, 540,
        870, 540,
        "rgba(185,164,255,0.35)",
        1
    );

    drawText(
        "PRECISION / BALANCE / CONTROL",
        500, 555,
        11,
        COLORS.purple,
        "center",
        "Space Grotesk"
    );
    } catch (error) {
        console.error("G0806 canvas render error:", error);
        if (UI.gameState) {
            UI.gameState.textContent = "DISPLAY WARNING";
            UI.gameState.classList.add("error");
        }
    }
}


/* =====================================================
   17. VOLTAGE CALCULATION
===================================================== */

function calculateVoltage() {

    game.wiperPosition = Math.max(
        0,
        Math.min(1, game.wiperPosition)
    );

    game.voltageB =
        MECHANICS.supplyVoltage *
        game.wiperPosition;

    game.voltageA =
        MECHANICS.supplyVoltage -
        game.voltageB;
}


/* =====================================================
   18. PRECISION
===================================================== */

function calculatePrecision() {

    const difference = Math.abs(
        game.voltageB - game.targetVoltage
    );

    const scale = Math.max(
        game.targetVoltage,
        MECHANICS.supplyVoltage - game.targetVoltage,
        0.01
    );

    game.accuracy = Math.max(
        0,
        Math.min(
            100,
            100 - difference / scale * 100
        )
    );

    return game.accuracy;
}


/* =====================================================
   19. TARGET CHECK
===================================================== */

function getTolerance() {

    return game.level === 1
        ? LEVEL_ONE.tolerance
        : LEVEL_TWO.tolerance;
}

function isTargetReached() {

    return Math.abs(
        game.voltageB - game.targetVoltage
    ) <= getTolerance();
}


/* =====================================================
   20. AUDIO
===================================================== */

function getAudioContext() {

    const AudioClass =
        window.AudioContext ||
        window.webkitAudioContext;

    if (!AudioClass) {
        return null;
    }

    if (!audioContext) {
        audioContext = new AudioClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume().catch(() => {});
    }

    return audioContext;
}

function playTone(
    frequency = 440,
    duration = 0.1,
    type = "sine",
    volume = 0.035
) {

    if (!game.sound) return;

    const audio = getAudioContext();

    if (!audio) return;

    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
        frequency,
        audio.currentTime
    );

    gain.gain.setValueAtTime(
        volume,
        audio.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audio.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
}

function playSuccessSound() {

    playTone(523, 0.12);

    window.setTimeout(() => {
        playTone(659, 0.12);
    }, 140);

    window.setTimeout(() => {
        playTone(784, 0.2);
    }, 280);
}

function playFailureSound() {

    playTone(220, 0.25, "triangle");

    window.setTimeout(() => {
        playTone(165, 0.3, "triangle");
    }, 220);
}

function playStageSound() {

    playTone(600, 0.1);

    window.setTimeout(() => {
        playTone(760, 0.13);
    }, 120);
}


/* =====================================================
   21. SOUND CONTROLS
===================================================== */

function updateSoundButtons() {

    const label = game.sound
        ? "SOUND ON"
        : "SOUND OFF";

    UI.soundButton.textContent = "♪ " + label;

    UI.menuSoundButton.textContent =
        "♪ SOUND: " + (game.sound ? "ON" : "OFF");

    UI.settingsSoundButton.textContent =
        game.sound ? "ON" : "OFF";
}

function toggleSound() {

    game.sound = !game.sound;

    updateSoundButtons();

    if (game.sound) {
        playTone(600, 0.12);
    }
}


/* =====================================================
   22. HUD
===================================================== */

function formatTime(seconds) {

    const value = Math.max(
        0,
        Math.ceil(seconds)
    );

    const minutes = Math.floor(value / 60);
    const remaining = value % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(remaining).padStart(2, "0")
    );
}

function updateHUD() {

    calculateVoltage();

    const precision = calculatePrecision();

    UI.level.textContent =
        String(game.level).padStart(2, "0");

    UI.score.textContent =
        String(game.score).padStart(4, "0");

    UI.time.textContent =
        formatTime(game.timeRemaining);

    UI.accuracy.textContent =
        Math.round(precision) + "%";

    UI.voltageA.textContent =
        game.voltageA.toFixed(2) + " V";

    UI.voltageB.textContent =
        game.voltageB.toFixed(2) + " V";

    UI.targetVoltage.textContent =
        game.targetVoltage.toFixed(2) + " V";

    UI.precision.style.width =
        precision + "%";

    UI.precisionValue.textContent =
        Math.round(precision) + "%";

    UI.motorA.textContent =
        game.voltageA > 0.1 ? "ACTIVE" : "IDLE";

    UI.motorB.textContent =
        game.voltageB > 0.1 ? "ACTIVE" : "IDLE";

    UI.wiper.textContent =
        game.hasAdjusted ? "ADJUSTED" : "WAITING";

    if (game.level === 1) {

        const progress = game.hasAdjusted
            ? Math.min(
                100,
                game.stableTime /
                LEVEL_ONE.holdDuration * 100
            )
            : 0;

        UI.progress.style.width =
            progress + "%";

        UI.progressText.textContent =
            Math.round(progress) + "% HOLD COMPLETE";

    } else {

        const progress =
            game.levelTwoCompletedStages / 3 * 100;

        UI.progress.style.width =
            progress + "%";

        UI.progressText.textContent =
            `${game.levelTwoCompletedStages}/3 STAGES COMPLETE`;
    }

    if (game.running && !game.paused) {

        if (!game.hasAdjusted) {

            UI.instruction.textContent =
                "Move the potentiometer wiper to begin adjusting the target voltage.";

        } else if (isTargetReached()) {

            UI.instruction.textContent =
                "Target reached! Keep the wiper steady.";

        } else {

            UI.instruction.textContent =
                `Adjust Motor B to ${game.targetVoltage.toFixed(2)} V.`;
        }
    }
}


/* =====================================================
   23. CONTROL PERMISSION
===================================================== */

function canControlWiper() {

    return (
        game.running &&
        !game.paused &&
        !game.levelComplete &&
        !game.levelFailed
    );
}


/* =====================================================
   24. CONTROL ERROR
===================================================== */

function checkControlError() {

    const difference = Math.abs(
        game.voltageB - game.targetVoltage
    );

    if (difference > 4.5) {

        game.collisionFlash = Math.min(
            1,
            game.collisionFlash + 0.2
        );

        const now = performance.now();

        if (
            game.sound &&
            now - game.lastErrorSound >
            MECHANICS.soundCooldown
        ) {

            playTone(
                150,
                0.07,
                "square",
                0.02
            );

            game.lastErrorSound = now;
        }
    }
}


/* =====================================================
   25. WIPER MOVEMENT
===================================================== */

function setWiperPosition(position) {

    if (!canControlWiper()) return;

    if (!Number.isFinite(position)) return;

    const next = Math.max(
        0,
        Math.min(1, position)
    );

    const difference = Math.abs(
        next - game.wiperPosition
    );

    if (difference < 0.0001) return;

    game.wiperPosition = next;

    game.hasAdjusted = true;

    calculateVoltage();

    game.voltagePulse = Math.min(
        1,
        game.voltagePulse + difference * 5
    );

    if (difference > 0.015) {

        const x =
            MECHANICS.trackStart +
            game.wiperPosition *
            (
                MECHANICS.trackEnd -
                MECHANICS.trackStart
            );

        createParticles(x, 300, 3);
    }

    if (!isTargetReached()) {
        game.stableTime = 0;
    }

    checkControlError();

    updateHUD();
    renderGame();
}


/* =====================================================
   26. POINTER POSITION
===================================================== */

function getPointerPosition(event) {

    const rect = canvas.getBoundingClientRect();

    if (!rect.width) {
        return game.wiperPosition;
    }

    const x =
        (event.clientX - rect.left) *
        (W / rect.width);

    return Math.max(
        0,
        Math.min(
            1,
            (x - MECHANICS.trackStart) /
            (
                MECHANICS.trackEnd -
                MECHANICS.trackStart
            )
        )
    );
}


/* =====================================================
   27. POINTER CONTROLS
===================================================== */

function initializePointerControls() {

    canvas.style.touchAction = "none";

    canvas.addEventListener("pointerdown", event => {

        if (!canControlWiper()) return;

        const rect = canvas.getBoundingClientRect();

        const pointerY =
            (event.clientY - rect.top) *
            (H / rect.height);

        if (
            pointerY < 245 ||
            pointerY > 355
        ) {
            return;
        }

        isDragging = true;

        try {
            canvas.setPointerCapture(event.pointerId);
        } catch (_) {}

        setWiperPosition(
            getPointerPosition(event)
        );
    });

    canvas.addEventListener("pointermove", event => {

        if (
            !isDragging ||
            !canControlWiper()
        ) {
            return;
        }

        setWiperPosition(
            getPointerPosition(event)
        );
    });

    const stopDragging = () => {
        isDragging = false;
    };

    canvas.addEventListener(
        "pointerup",
        stopDragging
    );

    canvas.addEventListener(
        "pointercancel",
        stopDragging
    );

    canvas.addEventListener(
        "lostpointercapture",
        stopDragging
    );
}


/* =====================================================
   28. KEYBOARD CONTROLS
===================================================== */

function initializeKeyboardControls() {

    window.addEventListener("keydown", event => {

        if (!canControlWiper()) return;

        const step = event.shiftKey
            ? 0.05
            : 0.01;

        if (event.key === "ArrowLeft") {

            event.preventDefault();

            setWiperPosition(
                game.wiperPosition - step
            );
        }

        if (event.key === "ArrowRight") {

            event.preventDefault();

            setWiperPosition(
                game.wiperPosition + step
            );
        }

        if (event.key === "Home") {

            event.preventDefault();

            setWiperPosition(0);
        }

        if (event.key === "End") {

            event.preventDefault();

            setWiperPosition(1);
        }
    });
}


/* =====================================================
   29. OVERLAY MANAGEMENT
===================================================== */

function hideAllOverlays() {

    [
        UI.menuOverlay,
        UI.levelSelectOverlay,
        UI.settingsOverlay,
        UI.instructionsOverlay,
        UI.pauseOverlay,
        UI.resultOverlay
    ].forEach(overlay => {

        overlay.classList.add("hidden");
    });
}

function showOverlay(name) {

    hideAllOverlays();

    const overlay = UI[name];

    if (overlay) {
        overlay.classList.remove("hidden");
    }
}


/* =====================================================
   30. LEVEL SELECTION
===================================================== */

function selectLevel(level) {

    if (
        game.running &&
        !game.paused
    ) {
        return;
    }

    selectedLevel = level === 2 ? 2 : 1;

    UI.chooseLevelOne.classList.toggle(
        "active",
        selectedLevel === 1
    );

    UI.chooseLevelTwo.classList.toggle(
        "active",
        selectedLevel === 2
    );

    if (UI.menuLevelInfo) {
        UI.menuLevelInfo.textContent =
            selectedLevel === 1
                ? "SELECTED LEVEL 01 / FOUNDATIONS"
                : "SELECTED LEVEL 02 / MASTER CONTROL";
    }

    resetGame(selectedLevel);

    showOverlay("menuOverlay");

    playTone(480, 0.07);
}


/* =====================================================
   31. RESET GAME
===================================================== */

function resetGame(level = selectedLevel) {

    game.running = false;
    game.paused = false;

    game.level = level;

    game.score = 0;

    game.timeRemaining =
        level === 1
            ? LEVEL_ONE.duration
            : LEVEL_TWO.duration;

    game.wiperPosition = 0.2;

    game.voltageA = 8;
    game.voltageB = 2;

    game.targetVoltage =
        level === 1
            ? LEVEL_ONE.targetVoltage
            : LEVEL_TWO.stages[0].targetVoltage;

    game.accuracy = 0;
    game.stableTime = 0;

    game.hasAdjusted = false;

    game.levelComplete = false;
    game.levelFailed = false;

    game.levelTwoStage = 0;
    game.levelTwoCompletedStages = 0;

    game.particles = [];

    game.animationTime = 0;
    game.voltagePulse = 0;
    game.collisionFlash = 0;
    game.lastErrorSound = 0;

    game.lastFrame = 0;

    isDragging = false;

    UI.pauseButton.textContent = "Ⅱ PAUSE";

    UI.connection.textContent = "ONLINE";

    if (level === 1) {

        UI.mission.textContent =
            "Reach 5.00 V on Motor B and hold within ±0.25 V for 3 seconds.";

        UI.instruction.textContent =
            "Adjust Motor B from its starting voltage of 2.00 V to 5.00 V.";

    } else {

        UI.mission.textContent =
            "Complete three advanced voltage stages: 7.00 V, 3.00 V and 8.00 V.";

        UI.instruction.textContent =
            "Stage 1: Adjust Motor B to 7.00 V and hold for 2 seconds.";
    }

    setGameState("STANDBY");

    updateHUD();
    renderGame();
}


/* =====================================================
   32. START MISSION
===================================================== */

function startMission() {

    if (
        game.running ||
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    resetGame(selectedLevel);

    game.running = true;
    game.paused = false;

    hideAllOverlays();

    UI.pauseButton.textContent = "Ⅱ PAUSE";

    setGameState(
        "RUNNING",
        "running"
    );

    UI.connection.textContent = "ONLINE";

    UI.instruction.textContent =
        `Adjust Motor B to ${game.targetVoltage.toFixed(2)} V.`;

    game.lastFrame = 0;

    playTone(440, 0.12);

    updateHUD();
}


/* =====================================================
   33. PAUSE
===================================================== */

function pauseGame() {

    if (
        !game.running ||
        game.paused
    ) {
        return;
    }

    game.paused = true;

    isDragging = false;

    UI.pauseButton.textContent = "RESUME";

    setGameState(
        "PAUSED",
        "paused"
    );

    showOverlay("pauseOverlay");

    playTone(300, 0.1);
}


/* =====================================================
   34. RESUME
===================================================== */

function resumeGame() {

    if (
        !game.running ||
        !game.paused
    ) {
        return;
    }

    game.paused = false;

    isDragging = false;

    UI.pauseButton.textContent = "Ⅱ PAUSE";

    setGameState(
        "RUNNING",
        "running"
    );

    hideAllOverlays();

    game.lastFrame = 0;

    playTone(500, 0.1);

    updateHUD();
}


/* =====================================================
   35. PAUSE BUTTON
===================================================== */

function togglePause() {

    if (game.paused) {
        resumeGame();
    } else {
        pauseGame();
    }
}


/* =====================================================
   36. HOLD PROGRESS
===================================================== */

function updateHoldProgress(delta) {

    if (
        !game.running ||
        game.paused
    ) {
        return;
    }

    if (!game.hasAdjusted) {

        game.stableTime = 0;

        return;
    }

    if (isTargetReached()) {

        game.stableTime += delta / 1000;

    } else {

        game.stableTime = 0;
    }
}


/* =====================================================
   37. LEVEL 1 UPDATE
===================================================== */

function updateLevelOne(delta) {

    if (
        !game.running ||
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    game.timeRemaining = Math.max(
        0,
        game.timeRemaining - delta / 1000
    );

    updateHoldProgress(delta);

    updateHUD();

    if (
        game.stableTime >=
        LEVEL_ONE.holdDuration
    ) {

        completeLevelOne();

        return;
    }

    if (game.timeRemaining <= 0) {
        failLevel();
    }
}


/* =====================================================
   38. LEVEL 2 UPDATE
===================================================== */

function updateLevelTwo(delta) {

    if (
        !game.running ||
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    game.timeRemaining = Math.max(
        0,
        game.timeRemaining - delta / 1000
    );

    updateHoldProgress(delta);

    updateHUD();

    if (
        game.stableTime >=
        LEVEL_TWO.holdDuration
    ) {

        completeLevelTwoStage();

        return;
    }

    if (game.timeRemaining <= 0) {
        failLevel();
    }
}


/* =====================================================
   39. LEVEL 1 SUCCESS
===================================================== */

function completeLevelOne() {

    if (
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    game.levelComplete = true;
    game.running = false;
    game.paused = false;

    const timeBonus =
        Math.ceil(game.timeRemaining) *
        LEVEL_ONE.timeBonusPerSecond;

    const precisionBonus =
        Math.round(game.accuracy) *
        LEVEL_ONE.precisionBonus;

    game.score =
        LEVEL_ONE.completionScore +
        timeBonus +
        precisionBonus;

    UI.mission.textContent =
        "Level 1 completed successfully!";

    UI.resultIcon.textContent = "✦";

    UI.resultTitle.textContent =
        "MISSION ACCOMPLISHED";

    UI.resultMessage.textContent =
        "Excellent precision! You maintained 5.00 V within the allowed range for 3 seconds.";

    UI.nextButton.textContent =
        "NEXT LEVEL";

    UI.finalScore.textContent =
        String(game.score).padStart(4, "0");

    setGameState("LEVEL COMPLETE");

    createParticles(500, 300, 35);

    showOverlay("resultOverlay");

    playSuccessSound();

    updateHUD();
}


/* =====================================================
   40. LEVEL 2 STAGE COMPLETION
===================================================== */

function completeLevelTwoStage() {

    if (
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    const stageBonus =
        LEVEL_TWO.stageScore +
        Math.round(game.accuracy) *
        LEVEL_TWO.precisionBonus;

    game.score += stageBonus;

    game.levelTwoCompletedStages++;

    game.stableTime = 0;
    game.hasAdjusted = false;

    createParticles(500, 300, 20);

    if (game.levelTwoCompletedStages >= 3) {

        completeLevelTwo();

        return;
    }

    game.levelTwoStage++;

    game.targetVoltage =
        LEVEL_TWO.stages[
            game.levelTwoStage
        ].targetVoltage;

    UI.mission.textContent =
        `Stage ${game.levelTwoStage} completed. Next target: ${game.targetVoltage.toFixed(2)} V.`;

    UI.instruction.textContent =
        `Adjust Motor B to ${game.targetVoltage.toFixed(2)} V.`;

    playStageSound();

    updateHUD();
    renderGame();
}


/* =====================================================
   41. LEVEL 2 SUCCESS
===================================================== */

function completeLevelTwo() {

    if (
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    game.levelComplete = true;
    game.running = false;
    game.paused = false;

    const timeBonus =
        Math.ceil(game.timeRemaining) *
        LEVEL_TWO.timeBonusPerSecond;

    const precisionBonus =
        Math.round(game.accuracy) *
        LEVEL_TWO.precisionBonus;

    game.score +=
        timeBonus +
        precisionBonus;

    UI.mission.textContent =
        "All three advanced voltage stages completed!";

    UI.resultIcon.textContent = "★";

    UI.resultTitle.textContent =
        "MASTER CONTROL COMPLETE";

    UI.resultMessage.textContent =
        "Outstanding! You successfully completed all three advanced voltage challenges.";

    UI.nextButton.textContent =
        "PLAY AGAIN";

    UI.finalScore.textContent =
        String(game.score).padStart(4, "0");

    setGameState(
        "MASTER CONTROL COMPLETE"
    );

    createParticles(500, 300, 45);

    showOverlay("resultOverlay");

    playSuccessSound();

    updateHUD();
}


/* =====================================================
   42. FAILURE
===================================================== */

function failLevel() {

    if (
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    game.levelFailed = true;
    game.running = false;
    game.paused = false;

    isDragging = false;

    UI.resultIcon.textContent = "!";

    UI.resultTitle.textContent =
        "MISSION FAILED";

    UI.resultMessage.textContent =
        game.level === 1
            ? "Time expired! You did not maintain the target voltage for 3 seconds. Try again."
            : `Time expired! You completed ${game.levelTwoCompletedStages} of 3 stages. Try again.`;

    UI.nextButton.textContent =
        "RETRY LEVEL";

    UI.finalScore.textContent =
        String(game.score).padStart(4, "0");

    setGameState(
        "MISSION FAILED",
        "error"
    );

    UI.mission.textContent =
        "Mission failed. Retry the challenge.";

    showOverlay("resultOverlay");

    playFailureSound();

    updateHUD();
}


/* =====================================================
   43. RESULT ACTION
===================================================== */

function handleResultAction() {

    if (game.levelFailed) {

        selectedLevel = game.level;

        resetGame(selectedLevel);

        showOverlay("menuOverlay");

        return;
    }

    if (
        game.level === 1 &&
        game.levelComplete
    ) {

        selectLevel(2);

        return;
    }

    if (
        game.level === 2 &&
        game.levelComplete
    ) {

        selectLevel(1);
    }
}


/* =====================================================
   44. RETURN TO MENU
===================================================== */

function returnToMenu() {

    game.running = false;
    game.paused = false;

    isDragging = false;

    resetGame(selectedLevel);

    showOverlay("menuOverlay");
}


/* =====================================================
   45. HINT SYSTEM
===================================================== */

function showHint() {

    if (game.level === 1) {

        UI.instruction.textContent =
            "Hint: Motor B starts at 2.00 V. Move the wiper to approximately 50% to reach 5.00 V.";

    } else {

        const stage =
            LEVEL_TWO.stages[
                game.levelTwoStage
            ];

        UI.instruction.textContent =
            `Hint: Move the wiper to approximately ${stage.targetVoltage * 10}% to reach ${stage.targetVoltage.toFixed(2)} V.`;
    }
}


/* =====================================================
   46. BUTTON EVENTS
===================================================== */

function initializeButtons() {
    const bind = (element, action) => {
        if (!element) {
            console.error("G0806: button element is missing.");
            return;
        }
        element.addEventListener("click", event => {
            event.preventDefault();
            try {
                action();
            } catch (error) {
                console.error("G0806 button action failed:", error);
                setGameState("SYSTEM ERROR", "error");
                if (UI.headerStatus) UI.headerStatus.textContent = "CHECK CONSOLE";
            }
        });
    };

    bind(UI.startButton, startMission);
    bind(UI.menuLevelButton, () => showOverlay("levelSelectOverlay"));
    bind(UI.settingsButton, () => showOverlay("settingsOverlay"));
    bind(UI.instructionsButton, () => showOverlay("instructionsOverlay"));
    bind(UI.chooseLevelOne, () => selectLevel(1));
    bind(UI.chooseLevelTwo, () => selectLevel(2));
    bind(UI.levelSelectBackButton, () => showOverlay("menuOverlay"));
    bind(UI.settingsBackButton, () => showOverlay("menuOverlay"));
    bind(UI.instructionsBackButton, () => showOverlay("menuOverlay"));
    bind(UI.menuSoundButton, toggleSound);
    bind(UI.settingsSoundButton, toggleSound);
    bind(UI.soundButton, toggleSound);
    bind(UI.pauseButton, togglePause);
    bind(UI.resumeButton, resumeGame);
    bind(UI.restartButton, () => {
        selectedLevel = game.level;
        resetGame(game.level);
        showOverlay("menuOverlay");
    });
    bind(UI.hintButton, showHint);
    bind(UI.mainMenuButton, returnToMenu);
    bind(UI.pauseMenuButton, returnToMenu);
    bind(UI.resultMenuButton, returnToMenu);
    bind(UI.nextButton, handleResultAction);
}


/* =====================================================
   47. ANIMATION LOOP
===================================================== */

function animationLoop(timestamp) {

    if (!game.lastFrame) {
        game.lastFrame = timestamp;
    }

    const delta = Math.min(
        timestamp - game.lastFrame,
        50
    );

    game.lastFrame = timestamp;

    if (!game.paused) {

        game.animationTime += delta;

        updateParticles(delta);

        game.voltagePulse = Math.max(
            0,
            game.voltagePulse - delta * 0.0015
        );

        game.collisionFlash = Math.max(
            0,
            game.collisionFlash - delta * 0.002
        );

        if (game.running) {

            if (game.level === 1) {

                updateLevelOne(delta);

            } else {

                updateLevelTwo(delta);
            }
        }
    }

    renderGame();

    requestAnimationFrame(animationLoop);
}


/* =====================================================
   48. START ENGINE
===================================================== */

function startEngine() {
    initializeCanvas();

    // Bind every button before the first HUD/canvas render.
    initializeButtons();
    initializePointerControls();
    initializeKeyboardControls();

    updateSoundButtons();
    resetGame(1);
    showOverlay("menuOverlay");

    window.addEventListener("resize", () => {
        try { renderGame(); } catch (error) { console.error("Canvas resize render failed:", error); }
    });

    document.addEventListener("visibilitychange", () => {
        game.lastFrame = 0;
    });

    requestAnimationFrame(animationLoop);
}


/* =====================================================
   START GAME ENGINE - SAFE INITIALIZATION
===================================================== */
let g0806Started = false;
function bootG0806() {
    if (g0806Started) return;
    g0806Started = true;
    try {
        startEngine();
    } catch (error) {
        console.error("G0806 failed to initialize:", error);
        const state = document.getElementById("gameState");
        const header = document.getElementById("headerStatus");
        if (state) { state.textContent = "SYSTEM ERROR"; state.classList.add("error"); }
        if (header) header.textContent = "RELOAD / CHECK CONSOLE";
    }
}
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootG0806, { once: true });
} else {
    bootG0806();
}

/* ================= END OF SCRIPT ================= */


/* =====================================================
   REALISTIC CHROME MOTOR ASSEMBLY
===================================================== */
drawMotor = function (x, y, label, voltage, color) {
    ctx.save();

    // Deep motor housing with metallic gradient.
    const shell = ctx.createLinearGradient(x - 90, y - 42, x + 90, y + 42);
    shell.addColorStop(0, "#071321");
    shell.addColorStop(0.18, "#49627a");
    shell.addColorStop(0.32, "#101e2d");
    shell.addColorStop(0.55, "#253d53");
    shell.addColorStop(0.78, "#081522");
    shell.addColorStop(1, "#617b91");
    roundedRect(x - 96, y - 43, 192, 86, 13, shell, "#8cecff");

    const face = ctx.createLinearGradient(x - 80, y - 31, x + 80, y + 31);
    face.addColorStop(0, "#10263a");
    face.addColorStop(.5, "#030a13");
    face.addColorStop(1, "#1c3850");
    roundedRect(x - 86, y - 34, 172, 68, 9, face, "rgba(100,220,255,.58)");

    // Cooling fins and their metallic highlights.
    for (let i = -4; i <= 4; i++) {
        const fx = x + i * 10;
        drawLine(fx, y - 29, fx, y + 28, "rgba(150,190,215,.55)", 2);
        drawLine(fx + 2, y - 28, fx + 2, y + 27, "rgba(0,0,0,.75)", 2);
    }

    // Front rotor, bearing rings and illuminated center.
    drawCircle(x - 56, y, 25, "#07111d", "#9fb9cc");
    drawCircle(x - 56, y, 20, "#263e54", "#d7f7ff");
    drawCircle(x - 56, y, 14, "#0a1725", color);
    drawCircle(x - 56, y, 7, "#c9f7ff", "#ffffff");
    drawCircle(x - 56, y, 3, color);

    // Four visible mounting bolts.
    [[-82,-29],[-30,-29],[-82,29],[-30,29]].forEach(([dx,dy]) => {
        drawCircle(x + dx, y + dy, 3.2, "#d7e6f0", "#52748d");
        drawLine(x + dx - 1.5, y + dy, x + dx + 1.5, y + dy, "#35516a", 1);
    });

    // Motor identification and live voltage display.
    drawText(label, x + 27, y - 8, 10, "#d9f6ff", "center", "Orbitron");
    drawText(voltage.toFixed(2) + " V", x + 27, y + 16, 16, color, "center", "Orbitron");

    // Subtle live indicator.
    drawCircle(x + 78, y - 21, 3.5, "#4effc3", "#d8fff4");
    ctx.restore();
};

/* =====================================================
   CHROME NEON UPDATE - ACCESSIBILITY & KEYBOARD PAUSE
===================================================== */
(function installSpacePauseAndHintSync() {
    const hint = document.getElementById("instructionText");
    if (hint) {
        hint.setAttribute("aria-live", "polite");
    }

    window.addEventListener("keydown", event => {
        if (event.code !== "Space" || event.repeat) return;
        const tag = event.target && event.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (event.target && event.target.isContentEditable)) return;
        if (!game || (!game.running && !game.paused)) return;
        event.preventDefault();
        togglePause();
    }, { passive: false });

    // Make the pause control label reflect the actual state on every transition.
    const syncPauseLabel = () => {
        if (UI.pauseButton) UI.pauseButton.textContent = game.paused ? "▶ RESUME" : "Ⅱ PAUSE";
    };
    const oldPause = pauseGame;
    pauseGame = function () { oldPause(); syncPauseLabel(); };
    const oldResume = resumeGame;
    resumeGame = function () { oldResume(); syncPauseLabel(); };
    syncPauseLabel();
})();
