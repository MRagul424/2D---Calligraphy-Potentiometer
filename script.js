/* =====================================================
   G0806 - CALLIGRAPHY POTENTIOMETER
   COMMIT 09 - GAME STATES, RESULTS & UI POLISH
===================================================== */

"use strict";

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

    precision: $("precisionMeter"),
    precisionValue: $("precisionValue"),

    voltageA: $("voltageA"),
    voltageB: $("voltageB"),

    progress: $("progressBar"),
    progressText: $("progressText"),

    instruction: $("instructionText"),
    gameState: $("gameState"),

    startOverlay: $("startOverlay"),
    resultOverlay: $("resultOverlay"),

    startButton: $("startButton"),
    pauseButton: $("pauseButton"),
    restartButton: $("restartButton"),
    soundButton: $("soundButton"),
    hintButton: $("hintButton"),

    levelOne: $("levelOne"),
    levelTwo: $("levelTwo"),
    nextButton: $("nextButton"),

    resultIcon: $("resultIcon"),
    resultTitle: $("resultTitle"),
    resultMessage: $("resultMessage"),
    finalScore: $("finalScore")
};


/* =====================================================
   2. CONFIGURATION
===================================================== */

const CONFIG = {
    parchment: "#e9d7b1",
    gold: "#c69a50",
    goldLight: "#f0d49b",
    green: "#4caa75",
    red: "#b94c4c"
};

const MECHANICS = {
    supplyVoltage: 10,
    trackStart: 328,
    trackEnd: 672,
    precisionThreshold: 90,
    collisionThreshold: 4.5,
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
        { targetVoltage: 7, label: "STAGE 1 - HIGH OUTPUT" },
        { targetVoltage: 3, label: "STAGE 2 - LOW OUTPUT" },
        { targetVoltage: 8, label: "STAGE 3 - PRECISION PEAK" }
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

    time: 0,
    accuracy: 100,
    progress: 0,

    voltageA: 5,
    voltageB: 5,

    targetVoltage: 5,
    wiperPosition: 0.5,

    sound: true,

    animationTime: 0,
    frame: 0,
    lastFrame: 0,

    levelDuration: 90,
    timeRemaining: 90,

    stableTime: 0,
    requiredStableTime: 3,

    levelComplete: false,
    levelFailed: false,

    levelTwoStage: 0,
    levelTwoCompletedStages: 0,

    previousWiperPosition: 0.5,
    wiperVelocity: 0,

    voltagePulse: 0,
    collisionFlash: 0,

    particles: [],

    lastErrorSound: 0
};

let isDraggingWiper = false;
let audioContext = null;


/* =====================================================
   4. GAME STATE DISPLAY
===================================================== */

function setGameState(label, stateClass = "") {
    if (!UI.gameState) return;

    UI.gameState.textContent = label;

    UI.gameState.classList.remove(
        "running",
        "paused",
        "error"
    );

    if (stateClass) {
        UI.gameState.classList.add(stateClass);
    }
}


/* =====================================================
   5. CANVAS INITIALIZATION
===================================================== */

function initializeCanvas() {
    canvas.width = W;
    canvas.height = H;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    resizeCanvas();
}

function resizeCanvas() {
    canvas.style.aspectRatio = `${W} / ${H}`;
}


/* =====================================================
   6. DRAWING UTILITIES
===================================================== */

function roundedRect(
    x, y, width, height, radius, fill, stroke
) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);

    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }

    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }
}

function drawText(
    text,
    x,
    y,
    size = 16,
    color = "#34251d",
    align = "center",
    font = "Rajdhani"
) {
    ctx.fillStyle = color;
    ctx.font = `600 ${size}px ${font}`;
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

function drawCircle(x, y, radius, color, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);

    ctx.fillStyle = color;
    ctx.fill();

    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}


/* =====================================================
   7. BACKGROUND
===================================================== */

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);

    gradient.addColorStop(0, "#252b32");
    gradient.addColorStop(1, "#10151b");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(218,190,139,0.045)";
    ctx.lineWidth = 1;

    for (let x = 0; x < W; x += 40) {
        drawLine(x, 0, x, H, "rgba(218,190,139,0.045)");
    }

    for (let y = 0; y < H; y += 40) {
        drawLine(0, y, W, y, "rgba(218,190,139,0.045)");
    }

    roundedRect(14, 14, W - 28, H - 28, 12, null, "#927446");
    roundedRect(21, 21, W - 42, H - 42, 9, null, "rgba(235,205,150,0.2)");
}


/* =====================================================
   8. DECORATIONS
===================================================== */

function drawCornerDecorations() {
    [
        [36, 36],
        [W - 36, 36],
        [36, H - 36],
        [W - 36, H - 36]
    ].forEach(([x, y]) => {
        drawCircle(x, y, 6, CONFIG.gold);
        drawCircle(x, y, 2, "#fff0c7");
    });
}

function drawInkDecorations() {
    ctx.save();
    ctx.globalAlpha = 0.55;

    ctx.beginPath();
    ctx.moveTo(100, 190);
    ctx.bezierCurveTo(145, 145, 180, 235, 130, 250);
    ctx.bezierCurveTo(95, 265, 105, 205, 150, 205);

    ctx.strokeStyle = "#795637";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(900, 190);
    ctx.bezierCurveTo(855, 145, 820, 235, 870, 250);
    ctx.bezierCurveTo(905, 265, 895, 205, 850, 205);
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
        const y = 290 + i * 15;

        drawLine(90, y, 130, y - 8, "#927047", 1);
        drawLine(870, y - 8, 910, y, "#927047", 1);
    }

    ctx.restore();
}


/* =====================================================
   9. PARCHMENT WORKSPACE
===================================================== */

function drawParchment() {
    const gradient = ctx.createLinearGradient(0, 0, W, H);

    gradient.addColorStop(0, "#f0dfbc");
    gradient.addColorStop(0.5, "#e4d0a9");
    gradient.addColorStop(1, "#cdb48a");

    roundedRect(55, 65, 890, 470, 12, gradient, "#a6814b");
    roundedRect(67, 77, 866, 446, 8, null, "rgba(104,72,38,0.45)");

    for (let i = 0; i < 110; i++) {
        const x = 75 + (i * 83) % 850;
        const y = 85 + (i * 47) % 430;

        drawCircle(x, y, 1, "rgba(105,74,39,0.10)");
    }
}


/* =====================================================
   10. CHAMBER HEADER
===================================================== */

function drawChamberHeader() {
    drawText("THE ART OF PRECISION", 500, 101, 23, "#503821", "center", "Cinzel");

    drawText(
        "CALLIGRAPHY ENGINEERING CHAMBER",
        500, 129, 11, "#82623c", "center", "Orbitron"
    );

    drawLine(280, 147, 720, 147, "#9c7848", 1.5);
}


/* =====================================================
   11. POTENTIOMETER HOUSING
===================================================== */

function drawPotentiometerHousing() {
    roundedRect(220, 190, 560, 190, 13, "#473a2b", "#88663b");
    roundedRect(233, 203, 534, 164, 9, "#292c2b", "#c49b5c");

    drawText(
        "PRECISION POTENTIOMETER",
        500, 223, 15, CONFIG.goldLight, "center", "Orbitron"
    );

    drawText(
        "VARIABLE RESISTANCE CONTROL",
        500, 246, 10, "#c5b18b", "center", "Rajdhani"
    );
}


/* =====================================================
   12. RESISTIVE TRACK
===================================================== */

function drawResistiveTrack() {
    const startX = 320;
    const endX = 680;
    const trackY = 295;

    roundedRect(
        startX, trackY - 13,
        endX - startX, 26,
        6, "#171b1b", "#b18a50"
    );

    const gradient = ctx.createLinearGradient(startX, 0, endX, 0);

    gradient.addColorStop(0, "#8a633c");
    gradient.addColorStop(0.5, "#d1ae72");
    gradient.addColorStop(1, "#8a633c");

    roundedRect(
        startX + 8, trackY - 5,
        endX - startX - 16, 10,
        3, gradient
    );

    for (let i = 0; i <= 10; i++) {
        const x = startX + (endX - startX) * (i / 10);

        drawLine(
            x, trackY + 17,
            x, trackY + (i % 5 === 0 ? 29 : 23),
            "#4d3c29", 1.5
        );

        if (i % 2 === 0) {
            drawText(`${i * 10}%`, x, trackY + 43, 10, "#55432d");
        }
    }

    drawText(
        "RESISTIVE ELEMENT",
        500, 357, 10, "#e4ca9c", "center", "Orbitron"
    );
}


/* =====================================================
   13. ANIMATED WIPER
===================================================== */

function drawWiper() {
    const position = Math.max(0, Math.min(1, game.wiperPosition));

    const x = MECHANICS.trackStart +
        (MECHANICS.trackEnd - MECHANICS.trackStart) * position;

    const pulse = 0.5 +
        Math.sin(game.animationTime * 0.006) * 0.5;

    ctx.save();

    ctx.shadowColor = "#ffd783";
    ctx.shadowBlur = 8 + pulse * 8 + game.voltagePulse * 12;

    drawLine(x, 266, x, 283, "#e7c27f", 5);
    drawCircle(x, 295, 9, "#e6c17e", "#513b22");

    ctx.restore();

    drawCircle(x, 295, 3, "#fff0c5");

    roundedRect(x - 37, 258, 74, 22, 5, "#30261c", "#b78d4f");

    drawText(
        `${Math.round(position * 100)}%`,
        x, 269, 10, "#f2d9a6", "center", "Orbitron"
    );
}


/* =====================================================
   14. OUTPUT CONNECTIONS
===================================================== */

function drawOutputConnections() {
    drawLine(320, 295, 280, 295, "#d5a95f", 4);
    drawLine(280, 295, 280, 420, "#d5a95f", 4);

    drawLine(680, 295, 720, 295, "#d5a95f", 4);
    drawLine(720, 295, 720, 420, "#d5a95f", 4);

    drawLine(500, 305, 500, 415, "#d5a95f", 4);

    drawCircle(280, 420, 5, "#e7c27f");
    drawCircle(500, 415, 5, "#e7c27f");
    drawCircle(720, 420, 5, "#e7c27f");
}


/* =====================================================
   15. MOTOR INDICATORS
===================================================== */

function drawMotor(x, y, label, voltage, color) {
    roundedRect(x - 92, y - 42, 184, 84, 9, "#31352f", "#b48c50");
    roundedRect(x - 83, y - 33, 166, 66, 6, "#1c2425", "#77613d");

    drawCircle(x - 54, y, 19, "#342d22", "#c59b5a");
    drawCircle(x - 54, y, 10, "#d5b375");

    drawLine(x - 54, y - 13, x - 54, y + 13, "#614a2d", 2);
    drawLine(x - 67, y, x - 41, y, "#614a2d", 2);

    drawText(label, x + 17, y - 12, 11, CONFIG.goldLight, "center", "Orbitron");
    drawText(voltage.toFixed(2) + " V", x + 17, y + 13, 17, color, "center", "Orbitron");
}

function drawTwinMotors() {
    drawMotor(280, 455, "MOTOR A", game.voltageA, "#76b9e8");
    drawMotor(720, 455, "MOTOR B", game.voltageB, "#58d69a");
}


/* =====================================================
   16. TARGET PANEL
===================================================== */

function drawTargetPanel() {
    roundedRect(390, 400, 220, 85, 9, "#443522", "#b38a4b");

    drawText("TARGET VOLTAGE", 500, 424, 10, "#e8ca91", "center", "Orbitron");

    drawText(
        game.targetVoltage.toFixed(2) + " V",
        500, 457, 23, "#f3d99c", "center", "Orbitron"
    );
}


/* =====================================================
   17. ENERGY INDICATORS
===================================================== */

function drawEnergyIndicators() {
    const pulse = 0.5 +
        Math.sin(game.animationTime * 0.003) * 0.3;

    [
        [280, 420],
        [500, 415],
        [720, 420]
    ].forEach(([x, y], i) => {
        drawCircle(
            x, y, 9 + pulse * 3,
            i === 1
                ? `rgba(243,217,156,${pulse})`
                : `rgba(213,173,101,${pulse})`
        );
    });
}


/* =====================================================
   18. PARTICLES
===================================================== */

function createParticles(x, y, amount = 8) {
    for (let i = 0; i < amount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.5 + Math.random() * 2;
        const life = 500 + Math.random() * 400;

        game.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life,
            maxLife: life,
            size: 2 + Math.random() * 3
        });
    }
}

function updateParticles(delta) {
    game.particles = game.particles.filter(particle => {
        particle.x += particle.vx * delta * 0.06;
        particle.y += particle.vy * delta * 0.06;
        particle.life -= delta;

        return particle.life > 0;
    });
}

function drawParticles() {
    game.particles.forEach(particle => {
        ctx.save();

        ctx.globalAlpha = Math.max(
            0,
            particle.life / particle.maxLife
        );

        drawCircle(
            particle.x,
            particle.y,
            particle.size,
            "#e7c27f"
        );

        ctx.restore();
    });
}


/* =====================================================
   19. VISUAL EFFECTS
===================================================== */

function updateVisualEffects(delta) {
    game.voltagePulse = Math.max(
        0,
        game.voltagePulse - delta * 0.0015
    );

    game.collisionFlash = Math.max(
        0,
        game.collisionFlash - delta * 0.002
    );

    updateParticles(delta);
}

function drawVisualEffects() {
    if (game.collisionFlash > 0) {
        ctx.save();

        ctx.fillStyle =
            `rgba(185,76,76,${game.collisionFlash * 0.18})`;

        ctx.fillRect(55, 65, 890, 470);
        ctx.restore();
    }

    drawParticles();
}


/* =====================================================
   20. CANVAS FOOTER
===================================================== */

function drawCanvasFooter() {
    drawLine(120, 505, 880, 505, "rgba(105,76,43,0.5)", 1);

    drawText(
        "PRECISION  •  BALANCE  •  CONTROL",
        500, 519, 11, "#755938", "center", "Orbitron"
    );
}


/* =====================================================
   21. COMPLETE RENDERER
===================================================== */

function renderGame() {
    ctx.clearRect(0, 0, W, H);

    drawBackground();
    drawParchment();
    drawCornerDecorations();
    drawChamberHeader();
    drawInkDecorations();

    drawPotentiometerHousing();
    drawOutputConnections();
    drawResistiveTrack();
    drawWiper();

    drawTwinMotors();
    drawTargetPanel();
    drawEnergyIndicators();

    drawVisualEffects();
    drawCanvasFooter();
}
/* =====================================================
   22. VOLTAGE CALCULATION
===================================================== */

function calculateVoltage() {
    const position = Math.max(
        0,
        Math.min(1, game.wiperPosition)
    );

    game.voltageB = MECHANICS.supplyVoltage * position;
    game.voltageA = MECHANICS.supplyVoltage - game.voltageB;
}


/* =====================================================
   23. PRECISION CALCULATION
===================================================== */

function calculatePrecision() {
    const difference = Math.abs(
        game.voltageB - game.targetVoltage
    );

    const maximumDifference = Math.max(
        game.targetVoltage,
        MECHANICS.supplyVoltage - game.targetVoltage,
        0.01
    );

    game.accuracy = Math.max(
        0,
        Math.min(
            100,
            100 - (difference / maximumDifference) * 100
        )
    );

    return game.accuracy;
}


/* =====================================================
   24. TARGET CHECKS
===================================================== */

function getCurrentTolerance() {
    return game.level === 1
        ? LEVEL_ONE.tolerance
        : LEVEL_TWO.tolerance;
}

function isTargetReached() {
    return Math.abs(
        game.voltageB - game.targetVoltage
    ) <= getCurrentTolerance();
}

function isLevelTwoTargetReached() {
    return Math.abs(
        game.voltageB - game.targetVoltage
    ) <= LEVEL_TWO.tolerance;
}


/* =====================================================
   25. AUDIO ENGINE
===================================================== */

function getAudioContext() {
    const AudioContextClass =
        window.AudioContext ||
        window.webkitAudioContext;

    if (!AudioContextClass) return null;

    if (!audioContext) {
        audioContext = new AudioContextClass();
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
    volume = 0.04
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


/* =====================================================
   26. SOUND EFFECTS
===================================================== */

function playSuccessSound() {
    playTone(523, 0.12, "sine", 0.05);

    window.setTimeout(() => {
        playTone(659, 0.12, "sine", 0.05);
    }, 140);

    window.setTimeout(() => {
        playTone(784, 0.2, "sine", 0.05);
    }, 280);
}

function playFailureSound() {
    playTone(220, 0.25, "triangle", 0.045);

    window.setTimeout(() => {
        playTone(165, 0.35, "triangle", 0.045);
    }, 220);
}

function playStageSound() {
    playTone(600, 0.1, "sine", 0.04);

    window.setTimeout(() => {
        playTone(760, 0.13, "sine", 0.04);
    }, 120);
}


/* =====================================================
   27. CONTROL ERROR FEEDBACK
===================================================== */

function checkControlError() {
    const difference = Math.abs(
        game.voltageB - game.targetVoltage
    );

    if (difference > MECHANICS.collisionThreshold) {
        game.collisionFlash = Math.min(
            1,
            game.collisionFlash + 0.3
        );

        const now = performance.now();

        if (
            game.sound &&
            now - game.lastErrorSound >= MECHANICS.soundCooldown
        ) {
            playTone(150, 0.07, "square", 0.025);
            game.lastErrorSound = now;
        }
    }
}


/* =====================================================
   28. MECHANICS HUD
===================================================== */

function updateMechanicsHUD() {
    calculateVoltage();

    const precision = calculatePrecision();

    if (UI.voltageA) {
        UI.voltageA.textContent =
            game.voltageA.toFixed(2) + " V";
    }

    if (UI.voltageB) {
        UI.voltageB.textContent =
            game.voltageB.toFixed(2) + " V";
    }

    if (UI.accuracy) {
        UI.accuracy.textContent =
            Math.round(precision) + "%";
    }

    if (UI.precision) {
        UI.precision.style.width = precision + "%";
    }

    if (UI.precisionValue) {
        UI.precisionValue.textContent =
            Math.round(precision) + "%";
    }

    if (UI.motorA) {
        UI.motorA.textContent =
            game.voltageA > 0.1 ? "ACTIVE" : "IDLE";
    }

    if (UI.motorB) {
        UI.motorB.textContent =
            game.voltageB > 0.1 ? "ACTIVE" : "IDLE";
    }

    if (UI.instruction && game.running && !game.paused) {
        if (isTargetReached()) {
            UI.instruction.textContent =
                "Excellent! Target voltage reached. Keep the wiper steady.";
        } else if (precision >= 60) {
            UI.instruction.textContent =
                "Good progress! Fine-tune the wiper to reach the target.";
        } else {
            UI.instruction.textContent =
                "Move the wiper along the resistive track to balance the output.";
        }
    }
}


/* =====================================================
   29. TIME FORMAT
===================================================== */

function formatTime(seconds) {
    const safeSeconds = Math.max(
        0,
        Math.ceil(seconds)
    );

    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = safeSeconds % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0")
    );
}


/* =====================================================
   30. LEVEL HUD
===================================================== */

function updateLevelHUD() {
    if (UI.time) {
        UI.time.textContent =
            formatTime(game.timeRemaining);
    }

    if (UI.level) {
        UI.level.textContent =
            String(game.level).padStart(2, "0");
    }

    if (UI.score) {
        UI.score.textContent =
            String(game.score).padStart(4, "0");
    }

    if (game.level === 1) {
        const progress = Math.min(
            100,
            game.stableTime / LEVEL_ONE.holdDuration * 100
        );

        if (UI.progress) {
            UI.progress.style.width = progress + "%";
        }

        if (UI.progressText) {
            UI.progressText.textContent =
                Math.round(progress) + "% MISSION";
        }
    } else {
        const progress = Math.min(
            100,
            game.levelTwoCompletedStages / 3 * 100
        );

        if (UI.progress) {
            UI.progress.style.width = progress + "%";
        }

        if (UI.progressText) {
            UI.progressText.textContent =
                `${game.levelTwoCompletedStages}/3 STAGES`;
        }
    }
}


/* =====================================================
   31. WIPER CONTROL
===================================================== */

function setWiperPosition(position) {
    if (!Number.isFinite(position) || !canControlWiper()) {
        return;
    }

    const nextPosition = Math.max(
        0,
        Math.min(1, position)
    );

    const movement = Math.abs(
        nextPosition - game.wiperPosition
    );

    if (movement <= 0.0001) return;

    game.previousWiperPosition = game.wiperPosition;
    game.wiperVelocity = movement;
    game.wiperPosition = nextPosition;

    calculateVoltage();

    game.voltagePulse = Math.min(
        1,
        game.voltagePulse + movement * 5
    );

    if (movement > 0.025) {
        const particleX =
            MECHANICS.trackStart +
            game.wiperPosition *
            (MECHANICS.trackEnd - MECHANICS.trackStart);

        createParticles(particleX, 295, 3);
    }

    checkControlError();

    updateMechanicsHUD();
    updateLevelHUD();
    renderGame();
}


/* =====================================================
   32. CONTROL PERMISSION
===================================================== */

function canControlWiper() {
    return (
        game.running &&
        !game.paused &&
        !game.levelComplete &&
        !game.levelFailed &&
        UI.startOverlay?.classList.contains("hidden") &&
        UI.resultOverlay?.classList.contains("hidden")
    );
}


/* =====================================================
   33. POINTER POSITION
===================================================== */

function getWiperPositionFromPointer(event) {
    const rect = canvas.getBoundingClientRect();

    if (!rect.width) {
        return game.wiperPosition;
    }

    const canvasX =
        (event.clientX - rect.left) * (W / rect.width);

    return Math.max(
        0,
        Math.min(
            1,
            (canvasX - MECHANICS.trackStart) /
            (MECHANICS.trackEnd - MECHANICS.trackStart)
        )
    );
}


/* =====================================================
   34. POINTER CONTROLS
===================================================== */

function initializePointerControls() {
    canvas.style.touchAction = "none";

    canvas.addEventListener("pointerdown", event => {
        if (!canControlWiper()) return;

        isDraggingWiper = true;

        canvas.setPointerCapture(event.pointerId);

        setWiperPosition(
            getWiperPositionFromPointer(event)
        );
    });

    canvas.addEventListener("pointermove", event => {
        if (!isDraggingWiper || !canControlWiper()) {
            return;
        }

        setWiperPosition(
            getWiperPositionFromPointer(event)
        );
    });

    function stopDragging() {
        isDraggingWiper = false;
    }

    canvas.addEventListener("pointerup", stopDragging);
    canvas.addEventListener("pointercancel", stopDragging);
    canvas.addEventListener("lostpointercapture", stopDragging);
}


/* =====================================================
   35. KEYBOARD CONTROLS
===================================================== */

function initializeKeyboardControls() {
    window.addEventListener("keydown", event => {
        if (!canControlWiper()) return;

        const step = event.shiftKey ? 0.05 : 0.01;

        if (
            event.key === "ArrowLeft" ||
            event.key === "ArrowRight"
        ) {
            event.preventDefault();

            setWiperPosition(
                game.wiperPosition +
                (event.key === "ArrowLeft" ? -step : step)
            );
        }

        if (event.key === "Home") {
            setWiperPosition(0);
        }

        if (event.key === "End") {
            setWiperPosition(1);
        }
    });
}


/* =====================================================
   36. MECHANICS INITIALIZATION
===================================================== */

function initializeMechanics() {
    calculateVoltage();
    updateMechanicsHUD();

    initializePointerControls();
    initializeKeyboardControls();

    if (UI.instruction) {
        UI.instruction.textContent =
            "Drag the wiper, use arrow keys or touch the track to adjust the output.";
    }
}


/* =====================================================
   37. LEVEL 1 GAMEPLAY
===================================================== */

function updateLevelOne(delta) {
    if (
        game.level !== 1 ||
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    const elapsedSeconds = delta / 1000;

    game.timeRemaining = Math.max(
        0,
        game.timeRemaining - elapsedSeconds
    );

    if (isTargetReached()) {
        game.stableTime += elapsedSeconds;

        if (UI.instruction) {
            UI.instruction.textContent =
                "Target reached! Keep the wiper steady until the hold meter is complete.";
        }
    } else {
        game.stableTime = 0;

        if (UI.instruction) {
            UI.instruction.textContent =
                "Adjust the wiper until Motor B reaches 5.00 V (±0.25 V).";
        }
    }

    updateLevelHUD();

    if (game.stableTime >= LEVEL_ONE.holdDuration) {
        completeLevelOne();
        return;
    }

    if (game.timeRemaining <= 0) {
        failLevelOne();
    }
}


/* =====================================================
   38. LEVEL 1 COMPLETION
===================================================== */

function completeLevelOne() {
    if (game.levelComplete || game.levelFailed) return;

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

    if (UI.mission) {
        UI.mission.textContent =
            "Level 1 completed! You successfully maintained the target voltage.";
    }

    setGameState("LEVEL COMPLETE");

    if (UI.nextButton) {
        UI.nextButton.textContent = "NEXT LEVEL";
    }

    if (UI.pauseButton) {
        UI.pauseButton.textContent = "PAUSE";
    }

    createParticles(500, 295, 25);
    playSuccessSound();

    showResult(
        true,
        "MISSION ACCOMPLISHED",
        "Excellent control! You maintained 5.00 V within the allowed tolerance. Level 2 is now ready!",
        game.score
    );

    updateLevelHUD();
}


/* =====================================================
   39. LEVEL 1 FAILURE
===================================================== */

function failLevelOne() {
    if (game.levelComplete || game.levelFailed) return;

    game.levelFailed = true;
    game.running = false;
    game.paused = false;

    setGameState("TIME UP", "error");

    if (UI.mission) {
        UI.mission.textContent =
            "Time expired. Adjust the wiper more accurately and try again.";
    }

    if (UI.nextButton) {
        UI.nextButton.textContent = "RETRY LEVEL";
    }

    if (UI.pauseButton) {
        UI.pauseButton.textContent = "PAUSE";
    }

    playFailureSound();

    showResult(
        false,
        "TIME EXPIRED",
        "The target voltage was not held for 3 seconds. Retry Level 1 and try again.",
        game.score
    );
}


/* =====================================================
   40. LEVEL 2 HUD
===================================================== */

function updateLevelTwoHUD() {
    const stage = LEVEL_TWO.stages[game.levelTwoStage];

    if (!stage) return;

    game.targetVoltage = stage.targetVoltage;

    if (UI.mission) {
        UI.mission.textContent =
            `Advanced Mission: ${stage.label}. Reach ${stage.targetVoltage.toFixed(2)} V and hold for 2 seconds.`;
    }

    if (UI.instruction) {
        UI.instruction.textContent =
            `Stage ${game.levelTwoStage + 1}/3: Adjust Motor B to ${stage.targetVoltage.toFixed(2)} V.`;
    }

    updateLevelHUD();
    updateMechanicsHUD();
}


/* =====================================================
   41. LEVEL 2 GAMEPLAY
===================================================== */

function updateLevelTwo(delta) {
    if (
        game.level !== 2 ||
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    const elapsedSeconds = delta / 1000;

    game.timeRemaining = Math.max(
        0,
        game.timeRemaining - elapsedSeconds
    );

    if (isLevelTwoTargetReached()) {
        game.stableTime += elapsedSeconds;

        if (UI.instruction) {
            UI.instruction.textContent =
                `Stage ${game.levelTwoStage + 1}: Target reached! Hold steady.`;
        }
    } else {
        game.stableTime = 0;

        if (UI.instruction) {
            UI.instruction.textContent =
                `Adjust Motor B to ${game.targetVoltage.toFixed(2)} V (±0.18 V).`;
        }
    }

    updateLevelHUD();

    if (game.stableTime >= LEVEL_TWO.holdDuration) {
        completeLevelTwoStage();
        return;
    }

    if (game.timeRemaining <= 0) {
        failLevelTwo();
    }
}


/* =====================================================
   42. LEVEL 2 STAGE COMPLETION
===================================================== */

function completeLevelTwoStage() {
    if (game.levelComplete || game.levelFailed) return;

    const stagePrecisionBonus =
        Math.round(game.accuracy) *
        LEVEL_TWO.precisionBonus;

    game.score +=
        LEVEL_TWO.stageScore +
        stagePrecisionBonus;

    game.levelTwoCompletedStages++;
    game.stableTime = 0;

    createParticles(500, 295, 18);

    if (game.levelTwoCompletedStages >= 3) {
        completeLevelTwo();
        return;
    }

    playStageSound();

    game.levelTwoStage++;

    const nextStage = LEVEL_TWO.stages[game.levelTwoStage];

    game.targetVoltage = nextStage.targetVoltage;

    if (UI.mission) {
        UI.mission.textContent =
            `Stage completed! Next target: ${nextStage.targetVoltage.toFixed(2)} V.`;
    }

    updateLevelTwoHUD();
    renderGame();
}


/* =====================================================
   43. LEVEL 2 COMPLETION
===================================================== */

function completeLevelTwo() {
    if (game.levelComplete || game.levelFailed) return;

    game.levelComplete = true;
    game.running = false;
    game.paused = false;

    const timeBonus =
        Math.ceil(game.timeRemaining) *
        LEVEL_TWO.timeBonusPerSecond;

    const finalPrecisionBonus =
        Math.round(game.accuracy) *
        LEVEL_TWO.precisionBonus;

    game.score += timeBonus + finalPrecisionBonus;

    setGameState("MASTER CONTROL COMPLETE");

    if (UI.mission) {
        UI.mission.textContent =
            "All three advanced voltage stages completed successfully!";
    }

    if (UI.nextButton) {
        UI.nextButton.textContent = "PLAY AGAIN";
    }

    if (UI.pauseButton) {
        UI.pauseButton.textContent = "PAUSE";
    }

    createParticles(500, 295, 35);
    playSuccessSound();

    showResult(
        true,
        "MASTER CONTROL COMPLETE",
        "Outstanding! You successfully completed all three advanced voltage stages. You have mastered the potentiometer challenge!",
        game.score
    );

    updateLevelHUD();
}


/* =====================================================
   44. LEVEL 2 FAILURE
===================================================== */

function failLevelTwo() {
    if (game.levelComplete || game.levelFailed) return;

    game.levelFailed = true;
    game.running = false;
    game.paused = false;

    setGameState("TIME UP", "error");

    if (UI.mission) {
        UI.mission.textContent =
            "Time expired. Retry the advanced voltage challenge.";
    }

    if (UI.nextButton) {
        UI.nextButton.textContent = "RETRY LEVEL";
    }

    if (UI.pauseButton) {
        UI.pauseButton.textContent = "PAUSE";
    }

    playFailureSound();

    showResult(
        false,
        "MISSION FAILED",
        `You completed ${game.levelTwoCompletedStages} of 3 stages. Your earned score has been saved for this attempt. Try again!`,
        game.score
    );
}


/* =====================================================
   45. RESULT OVERLAY
===================================================== */

function showResult(success, title, message, score) {
    if (UI.resultIcon) {
        UI.resultIcon.textContent = success ? "✓" : "!";
    }

    if (UI.resultTitle) {
        UI.resultTitle.textContent = title;
    }

    if (UI.resultMessage) {
        UI.resultMessage.textContent = message;
    }

    if (UI.finalScore) {
        UI.finalScore.textContent =
            String(score).padStart(4, "0");
    }

    if (UI.resultOverlay) {
        UI.resultOverlay.classList.remove("hidden");
    }

    if (UI.startOverlay) {
        UI.startOverlay.classList.add("hidden");
    }
}
/* =====================================================
   46. GAME INITIALIZATION
===================================================== */

function initializeGame(selectedLevel = 1) {
    const level = selectedLevel === 2 ? 2 : 1;

    game.running = false;
    game.paused = false;

    game.level = level;
    game.score = 0;

    game.time = 0;
    game.accuracy = 100;
    game.progress = 0;

    game.wiperPosition = 0.5;
    game.previousWiperPosition = 0.5;
    game.wiperVelocity = 0;

    game.voltageA = 5;
    game.voltageB = 5;

    game.animationTime = 0;

    game.stableTime = 0;
    game.levelComplete = false;
    game.levelFailed = false;

    game.levelTwoStage = 0;
    game.levelTwoCompletedStages = 0;

    game.particles = [];
    game.voltagePulse = 0;
    game.collisionFlash = 0;
    game.lastErrorSound = 0;

    game.levelDuration = level === 1
        ? LEVEL_ONE.duration
        : LEVEL_TWO.duration;

    game.timeRemaining = game.levelDuration;

    game.requiredStableTime = level === 1
        ? LEVEL_ONE.holdDuration
        : LEVEL_TWO.holdDuration;

    game.targetVoltage = level === 1
        ? LEVEL_ONE.targetVoltage
        : LEVEL_TWO.stages[0].targetVoltage;

    game.lastFrame = 0;

    isDraggingWiper = false;

    if (UI.levelOne) {
        UI.levelOne.classList.toggle("active", level === 1);
    }

    if (UI.levelTwo) {
        UI.levelTwo.classList.toggle("active", level === 2);
    }

    if (UI.startOverlay) {
        UI.startOverlay.classList.remove("hidden");
    }

    if (UI.resultOverlay) {
        UI.resultOverlay.classList.add("hidden");
    }

    if (UI.pauseButton) {
        UI.pauseButton.textContent = "PAUSE";
    }

    if (UI.startButton) {
        UI.startButton.textContent = "BEGIN MISSION";
    }

    if (UI.soundButton) {
        UI.soundButton.textContent =
            game.sound ? "SOUND ON" : "SOUND OFF";
    }

    if (UI.connection) {
        UI.connection.textContent = "ONLINE";
    }

    setGameState("STANDBY");

    if (UI.mission) {
        UI.mission.textContent = level === 1
            ? "Reach 5.00 V on Motor B and hold the target steadily for 3 seconds."
            : "Complete three advanced voltage stages: 7.00 V, 3.00 V and 8.00 V. Hold each target for 2 seconds.";
    }

    if (UI.nextButton) {
        UI.nextButton.textContent = "PLAY AGAIN";
    }

    calculateVoltage();
    updateMechanicsHUD();

    if (level === 1) {
        updateLevelHUD();

        if (UI.instruction) {
            UI.instruction.textContent =
                "Adjust Motor B to 5.00 V and hold for 3 seconds.";
        }
    } else {
        updateLevelTwoHUD();
    }

    renderGame();
}


/* =====================================================
   47. START MISSION
===================================================== */

function startMission() {
    if (
        game.running ||
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    game.running = true;
    game.paused = false;

    if (UI.startOverlay) {
        UI.startOverlay.classList.add("hidden");
    }

    if (UI.resultOverlay) {
        UI.resultOverlay.classList.add("hidden");
    }

    if (UI.pauseButton) {
        UI.pauseButton.textContent = "PAUSE";
    }

    setGameState("RUNNING", "running");

    if (UI.connection) {
        UI.connection.textContent = "ONLINE";
    }

    playTone(440, 0.08, "sine", 0.035);

    updateMechanicsHUD();
}


/* =====================================================
   48. PAUSE / RESUME
===================================================== */

function togglePause() {
    if (
        !game.running ||
        game.levelComplete ||
        game.levelFailed
    ) {
        return;
    }

    game.paused = !game.paused;

    isDraggingWiper = false;

    if (UI.pauseButton) {
        UI.pauseButton.textContent =
            game.paused ? "RESUME" : "PAUSE";
    }

    if (game.paused) {
        setGameState("PAUSED", "paused");

        if (UI.instruction) {
            UI.instruction.textContent =
                "Mission paused. Press RESUME when you are ready to continue.";
        }

        playTone(300, 0.08, "sine", 0.035);
    } else {
        setGameState("RUNNING", "running");

        if (UI.instruction) {
            UI.instruction.textContent =
                "Mission resumed. Continue adjusting the potentiometer.";
        }

        playTone(500, 0.08, "sine", 0.035);
    }
}


/* =====================================================
   49. BUTTON INITIALIZATION
===================================================== */

function initializeButtons() {

    // START BUTTON

    if (UI.startButton) {
        UI.startButton.addEventListener("click", startMission);
    }

    // PAUSE BUTTON

    if (UI.pauseButton) {
        UI.pauseButton.addEventListener("click", togglePause);
    }

    // RESTART BUTTON

    if (UI.restartButton) {
        UI.restartButton.addEventListener("click", () => {
            initializeGame(game.level);
        });
    }

    // SOUND BUTTON

    if (UI.soundButton) {
        UI.soundButton.addEventListener("click", () => {
            game.sound = !game.sound;

            UI.soundButton.textContent =
                game.sound ? "SOUND ON" : "SOUND OFF";

            if (game.sound) {
                playTone(600, 0.12, "sine", 0.04);
            }
        });
    }

    // HINT BUTTON

    if (UI.hintButton) {
        UI.hintButton.addEventListener("click", () => {
            if (!UI.instruction) return;

            if (game.level === 1) {
                UI.instruction.textContent =
                    "Level 1: Reach 5.00 V on Motor B and keep it within ±0.25 V for 3 seconds.";
            } else {
                const stage = LEVEL_TWO.stages[game.levelTwoStage];

                UI.instruction.textContent =
                    `Level 2: Stage ${game.levelTwoStage + 1}/3. Reach ${stage.targetVoltage.toFixed(2)} V and hold within ±0.18 V for 2 seconds.`;
            }
        });
    }

    // LEVEL 1 BUTTON

    if (UI.levelOne) {
        UI.levelOne.addEventListener("click", () => {
            initializeGame(1);
        });
    }

    // LEVEL 2 BUTTON

    if (UI.levelTwo) {
        UI.levelTwo.addEventListener("click", () => {
            initializeGame(2);
        });
    }

    // RESULT OVERLAY ACTION

    if (UI.nextButton) {
        UI.nextButton.addEventListener("click", () => {

            // Level 1 success -> Level 2
            if (game.level === 1 && game.levelComplete) {
                initializeGame(2);
                return;
            }

            // Level 2 success -> full game replay
            if (game.level === 2 && game.levelComplete) {
                initializeGame(1);
                return;
            }

            // Failure -> retry current level
            if (game.levelFailed) {
                initializeGame(game.level);
                return;
            }

            // Safe fallback
            initializeGame(1);
        });
    }
}


/* =====================================================
   50. MAIN ANIMATION LOOP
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

        updateVisualEffects(delta);

        if (
            game.running &&
            !game.levelComplete &&
            !game.levelFailed
        ) {
            if (game.level === 1) {
                updateLevelOne(delta);
            } else {
                updateLevelTwo(delta);
            }
        }
    }

    renderGame();

    game.frame++;

    requestAnimationFrame(animationLoop);
}


/* =====================================================
   51. STARTUP
===================================================== */

function startEngine() {
    initializeCanvas();

    initializeGame(1);

    initializeButtons();

    initializeMechanics();

    window.addEventListener("resize", resizeCanvas);

    requestAnimationFrame(animationLoop);
}


/* =====================================================
   START GAME ENGINE
===================================================== */

startEngine();

/* ================= END OF COMMIT 09 ================= */