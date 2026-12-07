
"use strict";

/* =====================================================
   G0806 - CALLIGRAPHY POTENTIOMETER
   CHROME NEON EDITION - COMMIT 09
===================================================== */

/* 1. DOM ELEMENTS */

const $ = id => document.getElementById(id);

const canvas = $("gameCanvas");
if (!canvas) throw new Error("G0806: gameCanvas was not found.");

const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("G0806: Canvas context is unavailable.");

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

/* 2. CONFIGURATION */

const COLORS = {
    bg: "#120d1f",
    panel: "#241a38",
    lime: "#d6ff63",
    purple: "#b9a4ff",
    coral: "#ff7a90",
    mint: "#67e8d5",
    text: "#f4f0ff",
    muted: "#a69bbd",
    chrome: "#b8d5e8",
    darkChrome: "#172b3d"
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
        { targetVoltage: 7, label: "STAGE 1 - HIGH OUTPUT" },
        { targetVoltage: 3, label: "STAGE 2 - LOW OUTPUT" },
        { targetVoltage: 8, label: "STAGE 3 - PRECISION PEAK" }
    ]
};

const UNLOCK_KEY = "g0806_level2_unlocked";

/* 3. GAME STATE */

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
    ambientParticles: [],

    animationTime: 0,
    lastFrame: 0,

    voltagePulse: 0,
    collisionFlash: 0,
    lastErrorSound: 0,

    rotorAngleA: 0,
    rotorAngleB: 0,

    successAnimation: 0,
    stageFlash: 0
};

let selectedLevel = 1;
let isDragging = false;
let audioContext = null;
let engineStarted = false;

function isLevelTwoUnlocked() {
    try {
        return localStorage.getItem(UNLOCK_KEY) === "yes";
    } catch (_) {
        return false;
    }
}

function unlockLevelTwo() {
    try {
        localStorage.setItem(UNLOCK_KEY, "yes");
    } catch (_) {
        console.warn("Could not save Level 2 unlock status.");
    }
    updateLevelSelection();
}

/* 4. VISUAL POLISH */

function installVisualPolish() {
    const style = document.createElement("style");

    style.textContent = `
        .brand-icon {
            overflow: hidden;
            background: transparent !important;
            border: 1px solid rgba(214,255,99,.45);
            box-shadow: 0 0 22px rgba(214,255,99,.18);
        }

        .brand-icon img {
            width: 100%;
            height: 100%;
            display: block;
            object-fit: contain;
            padding: 4px;
            border-radius: inherit;
            background: #100b1c;
        }

        .menu-emblem {
            width: 190px;
            height: 110px;
            margin: 0 auto 12px;
            display: grid;
            place-items: center;
            overflow: hidden;
            background: rgba(10,8,20,.65);
            border: 1px solid rgba(185,164,255,.35);
            border-radius: 16px;
            box-shadow: 0 0 28px rgba(185,164,255,.12);
        }

        .menu-emblem img {
            width: 100%;
            height: 100%;
            padding: 10px;
            object-fit: contain;
            display: block;
        }

        .level-choice:disabled {
            opacity: .48;
            cursor: not-allowed;
            filter: grayscale(.6);
            border-color: rgba(255,255,255,.12);
        }

        .level-choice:disabled .level-arrow {
            color: #ff7a90;
        }

        .level-choice.unlocked {
            border-color: rgba(103,232,213,.5);
        }

        .level-choice.unlocked .level-arrow {
            color: #67e8d5;
        }

        .game-state.running {
            animation: g0806StatePulse 1.8s infinite;
        }

        .game-state.error {
            animation: g0806ErrorPulse .8s infinite;
        }

        @keyframes g0806StatePulse {
            50% { box-shadow: 0 0 15px rgba(103,232,213,.25); }
        }

        @keyframes g0806ErrorPulse {
            50% { box-shadow: 0 0 18px rgba(255,122,144,.35); }
        }

        .menu-emblem img,
        .brand-icon img {
            transition: transform .35s ease;
        }

        .menu-emblem:hover img {
            transform: scale(1.06);
        }

        #instructionText {
            transition: opacity .2s ease;
        }
    `;

    document.head.appendChild(style);
}

/* 5. LEVEL SELECT UI */

function updateLevelSelection() {
    const unlocked = isLevelTwoUnlocked();

    if (UI.chooseLevelOne) {
        UI.chooseLevelOne.disabled = false;

        const label = UI.chooseLevelOne.querySelector("strong");
        if (label) label.textContent = "LEVEL 1";

        const small = UI.chooseLevelOne.querySelector("small");
        if (small) small.textContent = "Precision Training / 90 Seconds";
    }

    if (UI.chooseLevelTwo) {
        UI.chooseLevelTwo.disabled = !unlocked;

        UI.chooseLevelTwo.classList.toggle("unlocked", unlocked);

        const label = UI.chooseLevelTwo.querySelector("strong");
        if (label) label.textContent = "LEVEL 2";

        const small = UI.chooseLevelTwo.querySelector("small");
        if (small) {
            small.textContent = unlocked
                ? "Master Control / Three Stages / 75 Seconds"
                : "LOCKED / Complete Level 1 to unlock";
        }

        const arrow = UI.chooseLevelTwo.querySelector(".level-arrow");
        if (arrow) arrow.textContent = unlocked ? "→" : "🔒";
    }
}

/* 6. GAME STATE DISPLAY */

function setGameState(label, className = "") {
    if (UI.gameState) {
        UI.gameState.textContent = label;
        UI.gameState.classList.remove("running", "paused", "error");

        if (className) {
            UI.gameState.classList.add(className);
        }
    }

    if (UI.headerStatus) {
        const labels = {
            "RUNNING": "MISSION ACTIVE",
            "PAUSED": "MISSION PAUSED",
            "MISSION FAILED": "MISSION FAILED",
            "LEVEL COMPLETE": "MISSION COMPLETE",
            "MASTER CONTROL COMPLETE": "MISSION COMPLETE",
            "STANDBY": "SYSTEM READY"
        };

        UI.headerStatus.textContent =
            labels[label] || label;
    }
}

/* 7. CANVAS HELPERS */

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
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();

    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

/* 8. BACKGROUND AND ANIMATED DETAILS */

function initializeAmbientParticles() {
    game.ambientParticles = [];

    for (let i = 0; i < 45; i++) {
        game.ambientParticles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            size: 1 + Math.random() * 2,
            speed: 0.15 + Math.random() * 0.5,
            phase: Math.random() * Math.PI * 2
        });
    }
}

function drawAmbientParticles(delta) {
    game.ambientParticles.forEach(p => {
        if (!game.paused) {
            p.y -= p.speed * Math.min(delta, 50) * 0.035;
            p.x += Math.sin(game.animationTime * 0.0007 + p.phase) * 0.15;
        }

        if (p.y < 25) {
            p.y = H - 25;
            p.x = Math.random() * W;
        }

        const alpha = 0.15 + (
            (Math.sin(game.animationTime * 0.002 + p.phase) + 1) * 0.18
        );

        ctx.save();
        ctx.globalAlpha = alpha;
        drawCircle(p.x, p.y, p.size, COLORS.mint);
        ctx.restore();
    });
}

function drawBackground(delta = 16) {
    const gradient = ctx.createLinearGradient(0, 0, W, H);

    gradient.addColorStop(0, "#302047");
    gradient.addColorStop(.48, "#1c1530");
    gradient.addColorStop(1, "#100b1c");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(185,164,255,.065)";
    ctx.lineWidth = 1;

    for (let x = 0; x < W; x += 40) {
        drawLine(x, 0, x, H, "rgba(185,164,255,.065)");
    }

    for (let y = 0; y < H; y += 40) {
        drawLine(0, y, W, y, "rgba(185,164,255,.065)");
    }

    drawAmbientParticles(delta);

    roundedRect(
        15, 15, W - 30, H - 30, 15,
        null, "rgba(185,164,255,.55)"
    );

    roundedRect(
        23, 23, W - 46, H - 46, 10,
        null, "rgba(214,255,99,.16)"
    );
}

function drawDecorations() {
    [[40,40],[960,40],[40,560],[960,560]].forEach(([x,y]) => {
        drawCircle(x, y, 6, COLORS.lime);
        drawCircle(x, y, 2, "#ffffff");
    });

    const sweep = (game.animationTime * .00035) % (Math.PI * 2);

    ctx.save();
    ctx.translate(500, 300);
    ctx.rotate(sweep);
    ctx.globalAlpha = .12;
    drawLine(-430, 0, 430, 0, COLORS.mint, 2);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = .5;
    ctx.strokeStyle = COLORS.purple;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(100,180);
    ctx.bezierCurveTo(150,130,190,220,130,245);
    ctx.bezierCurveTo(90,255,110,190,150,200);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(900,180);
    ctx.bezierCurveTo(850,130,810,220,870,245);
    ctx.bezierCurveTo(910,255,890,190,850,200);
    ctx.stroke();

    ctx.restore();
}

/* 9. CHAMBER */

function drawChamberHeader() {
    drawText(
        "THE ART OF PRECISION",
        500, 88, 27, COLORS.lime,
        "center", "Barlow Condensed"
    );

    drawText(
        "CALLIGRAPHY ENGINEERING CHAMBER",
        500, 120, 12, COLORS.purple,
        "center", "Space Grotesk"
    );

    drawLine(290,145,710,145,COLORS.purple,1.5);

    const scanX = 300 + ((game.animationTime * .12) % 400);

    ctx.save();
    ctx.globalAlpha = .35;
    drawLine(scanX, 145, scanX + 25, 145, COLORS.mint, 3);
    ctx.restore();
}

function drawPotentiometerHousing() {
    const glow = .5 + Math.sin(game.animationTime * .002) * .5;

    ctx.save();
    ctx.shadowColor = COLORS.purple;
    ctx.shadowBlur = 8 + glow * 8;

    roundedRect(
        215,175,570,205,16,
        "#392a50", COLORS.purple
    );

    ctx.restore();

    roundedRect(
        230,190,540,175,11,
        "#171025","rgba(185,164,255,.45)"
    );

    drawText(
        "PRECISION POTENTIOMETER",
        500,215,16,COLORS.lime,
        "center","Space Grotesk"
    );

    drawText(
        "VARIABLE RESISTANCE CONTROL",
        500,240,11,COLORS.muted,
        "center","DM Sans"
    );
}

/* 10. TRACK AND WIPER */

function drawResistiveTrack() {
    const startX = MECHANICS.trackStart;
    const endX = MECHANICS.trackEnd;
    const y = 300;

    roundedRect(
        startX,y-14,endX-startX,28,7,
        "#0c0815",COLORS.purple
    );

    const gradient = ctx.createLinearGradient(startX,0,endX,0);
    gradient.addColorStop(0,COLORS.coral);
    gradient.addColorStop(.5,COLORS.lime);
    gradient.addColorStop(1,COLORS.mint);

    roundedRect(
        startX+8,y-5,endX-startX-16,10,4,
        gradient
    );

    for (let i = 0; i <= 10; i++) {
        const x = startX + (endX-startX)*i/10;

        drawLine(
            x,y+18,x,y+(i%5===0?31:24),
            COLORS.purple,1.5
        );

        if (i%2===0) {
            drawText(`${i*10}%`,x,y+45,10,COLORS.muted);
        }
    }

    drawText(
        "RESISTIVE ELEMENT",
        500,375,10,COLORS.purple,
        "center","Space Grotesk"
    );
}

function drawWiper() {
    const x = MECHANICS.trackStart +
        game.wiperPosition *
        (MECHANICS.trackEnd-MECHANICS.trackStart);

    const pulse = .5 + Math.sin(game.animationTime*.005)*.5;

    ctx.save();
    ctx.shadowColor = COLORS.lime;
    ctx.shadowBlur = 10 + pulse*10;

    drawLine(x,265,x,286,COLORS.lime,5);
    drawCircle(x,300,10,COLORS.lime,"#ffffff");

    ctx.restore();

    drawCircle(x,300,3,"#ffffff");

    roundedRect(
        x-36,253,72,23,5,
        "#302348",COLORS.lime
    );

    drawText(
        `${Math.round(game.wiperPosition*100)}%`,
        x,265,10,COLORS.lime,
        "center","Space Grotesk"
    );

    ctx.save();
    ctx.globalAlpha = .25 + pulse*.35;
    drawCircle(x,300,18+ pulse*5,null,COLORS.lime);
    ctx.restore();
}

/* 11. CONNECTIONS */

function drawConnections() {
    drawLine(320,300,280,300,COLORS.purple,4);
    drawLine(280,300,280,425,COLORS.purple,4);

    drawLine(680,300,720,300,COLORS.purple,4);
    drawLine(720,300,720,425,COLORS.purple,4);

    drawLine(500,310,500,425,COLORS.purple,4);

    [[280,425],[500,425],[720,425]].forEach(([x,y]) => {
        drawCircle(x,y,6,COLORS.lime);
    });

    const flow = (game.animationTime*.08)%1;

    ctx.save();
    ctx.globalAlpha = .8;
    drawCircle(280,300+125*flow,3,COLORS.mint);
    drawCircle(720,425-125*flow,3,COLORS.mint);
    ctx.restore();
}

/* 12. REALISTIC MOTOR */

function drawMotor(x,y,label,voltage,color,rotorAngle) {
    ctx.save();

    const active = voltage > .1;
    const pulse = .5 + Math.sin(game.animationTime*.004)*.5;

    // Outer metallic motor shell
    const shell = ctx.createLinearGradient(
        x-100,y-50,x+100,y+50
    );

    shell.addColorStop(0,"#071321");
    shell.addColorStop(.16,"#8da8bc");
    shell.addColorStop(.28,"#263d52");
    shell.addColorStop(.48,"#0c1b2a");
    shell.addColorStop(.72,"#506d83");
    shell.addColorStop(1,"#071321");

    ctx.shadowColor = active ? color : "#526477";
    ctx.shadowBlur = active ? 12+pulse*8 : 4;

    roundedRect(
        x-96,y-43,192,86,13,
        shell,"#a9d8ee"
    );

    ctx.shadowBlur = 0;

    const face = ctx.createLinearGradient(
        x-85,y-35,x+85,y+35
    );

    face.addColorStop(0,"#18364d");
    face.addColorStop(.5,"#030a13");
    face.addColorStop(1,"#25455d");

    roundedRect(
        x-86,y-34,172,68,9,
        face,"rgba(150,220,255,.65)"
    );

    // Cooling fins
    for (let i=-4;i<=4;i++) {
        const fx=x+i*10;

        drawLine(
            fx,y-29,fx,y+28,
            "rgba(170,205,225,.7)",2
        );

        drawLine(
            fx+3,y-28,fx+3,y+27,
            "rgba(0,0,0,.8)",2
        );
    }

    // Rotor housing
    drawCircle(x-56,y,26,"#07111d","#b6d5e8");
    drawCircle(x-56,y,21,"#263e54","#d7f7ff");
    drawCircle(x-56,y,15,"#0a1725",color);

    // Rotating rotor blades
    ctx.save();
    ctx.translate(x-56,y);
    ctx.rotate(rotorAngle);

    for (let i=0;i<6;i++) {
        ctx.rotate(Math.PI/3);

        ctx.beginPath();
        ctx.moveTo(0,-3);
        ctx.lineTo(4,-17);
        ctx.lineTo(-4,-17);
        ctx.closePath();

        ctx.fillStyle = active ? color : "#718091";
        ctx.fill();
    }

    ctx.restore();

    drawCircle(x-56,y,7,"#d7f7ff","#ffffff");
    drawCircle(x-56,y,3,color);

    // Mounting bolts
    [[-82,-29],[-30,-29],[-82,29],[-30,29]].forEach(([dx,dy]) => {
        drawCircle(x+dx,y+dy,3.2,"#d7e6f0","#52748d");
        drawLine(x+dx-1.5,y+dy,x+dx+1.5,y+dy,"#35516a",1);
    });

    // Motor text
    drawText(
        label,x+27,y-8,10,
        "#d9f6ff","center","Orbitron"
    );

    drawText(
        voltage.toFixed(2)+" V",
        x+27,y+16,16,
        color,"center","Orbitron"
    );

    // Status light
    drawCircle(
        x+78,y-21,4,
        active ? "#4effc3" : "#66717d",
        "#d8fff4"
    );

    // Animated motor vibration rings
    if (active) {
        ctx.globalAlpha = .18 + pulse*.15;
        drawCircle(x-56,y,31+pulse*4,null,color);
    }

    ctx.restore();
}

function drawMotors() {
    drawMotor(
        280,475,"MOTOR A",
        game.voltageA,COLORS.purple,
        game.rotorAngleA
    );

    drawMotor(
        720,475,"MOTOR B",
        game.voltageB,COLORS.mint,
        game.rotorAngleB
    );
}

/* 13. TARGET DISPLAY */

function drawTarget() {
    const pulse = .5 + Math.sin(game.animationTime*.004)*.5;

    ctx.save();
    ctx.shadowColor = COLORS.lime;
    ctx.shadowBlur = 5+pulse*9;

    roundedRect(
        390,410,220,72,10,
        "#302348",COLORS.lime
    );

    ctx.restore();

    drawText(
        "TARGET VOLTAGE",
        500,431,10,COLORS.purple,
        "center","Space Grotesk"
    );

    drawText(
        game.targetVoltage.toFixed(2)+" V",
        500,458,22,COLORS.lime,
        "center","Space Grotesk"
    );
}

/* 14. PARTICLES */

function createParticles(x,y,amount=8,color=COLORS.lime) {
    for (let i=0;i<amount;i++) {
        const angle=Math.random()*Math.PI*2;
        const speed=.4+Math.random()*2;

        game.particles.push({
            x,y,
            vx:Math.cos(angle)*speed,
            vy:Math.sin(angle)*speed,
            life:700+Math.random()*500,
            maxLife:1200,
            size:2+Math.random()*3,
            color
        });
    }
}

function updateParticles(delta) {
    game.particles=game.particles.filter(p=>{
        p.x+=p.vx*delta*.06;
        p.y+=p.vy*delta*.06;
        p.life-=delta;
        return p.life>0;
    });
}

function drawParticles() {
    game.particles.forEach(p=>{
        ctx.save();
        ctx.globalAlpha=Math.max(0,p.life/p.maxLife);
        drawCircle(p.x,p.y,p.size,p.color);
        ctx.restore();
    });
}

/* 15. COMPLETE RENDERER */

function renderGame(delta=16) {
    try {
        ctx.clearRect(0,0,W,H);

        drawBackground(delta);
        drawDecorations();
        drawChamberHeader();
        drawPotentiometerHousing();
        drawConnections();
        drawResistiveTrack();
        drawWiper();
        drawMotors();
        drawTarget();
        drawParticles();

        if (game.collisionFlash>0) {
            ctx.fillStyle=
                `rgba(255,122,144,${game.collisionFlash*.12})`;

            ctx.fillRect(50,50,900,500);
        }

        if (game.successAnimation>0) {
            ctx.save();
            ctx.globalAlpha=game.successAnimation*.12;
            ctx.fillStyle=COLORS.lime;
            ctx.fillRect(50,50,900,500);
            ctx.restore();
        }

        drawLine(
            130,540,870,540,
            "rgba(185,164,255,.35)",1
        );

        drawText(
            "PRECISION / BALANCE / CONTROL",
            500,555,11,COLORS.purple,
            "center","Space Grotesk"
        );

    } catch(error) {
        console.error("G0806 canvas render error:",error);
        setGameState("DISPLAY WARNING","error");
    }
}

/* 16. VOLTAGE AND PRECISION */

function calculateVoltage() {
    game.wiperPosition=Math.max(
        0,Math.min(1,game.wiperPosition)
    );

    game.voltageB=
        MECHANICS.supplyVoltage*game.wiperPosition;

    game.voltageA=
        MECHANICS.supplyVoltage-game.voltageB;
}

function calculatePrecision() {
    const difference=Math.abs(
        game.voltageB-game.targetVoltage
    );

    const scale=Math.max(
        game.targetVoltage,
        MECHANICS.supplyVoltage-game.targetVoltage,
        .01
    );

    game.accuracy=Math.max(
        0,
        Math.min(100,100-difference/scale*100)
    );

    return game.accuracy;
}

function getTolerance() {
    return game.level===1
        ? LEVEL_ONE.tolerance
        : LEVEL_TWO.tolerance;
}

function isTargetReached() {
    return Math.abs(
        game.voltageB-game.targetVoltage
    )<=getTolerance();
}

/* 17. AUDIO */

function getAudioContext() {
    const AudioClass=
        window.AudioContext||window.webkitAudioContext;

    if (!AudioClass) return null;

    if (!audioContext) {
        audioContext=new AudioClass();
    }

    if (audioContext.state==="suspended") {
        audioContext.resume().catch(()=>{});
    }

    return audioContext;
}

function playTone(
    frequency=440,
    duration=.1,
    type="sine",
    volume=.035
) {
    if (!game.sound) return;

    const audio=getAudioContext();
    if (!audio) return;

    const oscillator=audio.createOscillator();
    const gain=audio.createGain();

    oscillator.type=type;

    oscillator.frequency.setValueAtTime(
        frequency,audio.currentTime
    );

    gain.gain.setValueAtTime(
        volume,audio.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        .001,audio.currentTime+duration
    );

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.start();
    oscillator.stop(audio.currentTime+duration);
}

function playSuccessSound() {
    playTone(523,.12);

    window.setTimeout(()=>playTone(659,.12),140);
    window.setTimeout(()=>playTone(784,.2),280);
}

function playFailureSound() {
    playTone(220,.25,"triangle");
    window.setTimeout(
        ()=>playTone(165,.3,"triangle"),220
    );
}

function playStageSound() {
    playTone(600,.1);
    window.setTimeout(()=>playTone(760,.13),120);
}

/* 18. SOUND CONTROLS */

function updateSoundButtons() {
    const label=game.sound?"SOUND ON":"SOUND OFF";

    if (UI.soundButton) {
        UI.soundButton.textContent="♪ "+label;
    }

    if (UI.menuSoundButton) {
        UI.menuSoundButton.textContent=
            "♪ SOUND: "+(game.sound?"ON":"OFF");
    }

    if (UI.settingsSoundButton) {
        UI.settingsSoundButton.textContent=
            game.sound?"ON":"OFF";
    }
}

function toggleSound() {
    game.sound=!game.sound;
    updateSoundButtons();

    if (game.sound) playTone(600,.12);
}

/* 19. HUD */

function formatTime(seconds) {
    const value=Math.max(0,Math.ceil(seconds));
    const minutes=Math.floor(value/60);
    const remaining=value%60;

    return String(minutes).padStart(2,"0")+":"+
        String(remaining).padStart(2,"0");
}

function updateHUD() {
    calculateVoltage();

    const precision=calculatePrecision();

    if (UI.level) {
        UI.level.textContent="LEVEL "+game.level;
    }

    if (UI.score) {
        UI.score.textContent=String(game.score).padStart(4,"0");
    }

    if (UI.time) {
        UI.time.textContent=formatTime(game.timeRemaining);
    }

    if (UI.accuracy) {
        UI.accuracy.textContent=Math.round(precision)+"%";
    }

    if (UI.voltageA) {
        UI.voltageA.textContent=game.voltageA.toFixed(2)+" V";
    }

    if (UI.voltageB) {
        UI.voltageB.textContent=game.voltageB.toFixed(2)+" V";
    }

    if (UI.targetVoltage) {
        UI.targetVoltage.textContent=
            game.targetVoltage.toFixed(2)+" V";
    }

    if (UI.precision) {
        UI.precision.style.width=precision+"%";
    }

    if (UI.precisionValue) {
        UI.precisionValue.textContent=Math.round(precision)+"%";
    }

    if (UI.motorA) {
        UI.motorA.textContent=game.voltageA>.1?"ACTIVE":"IDLE";
    }

    if (UI.motorB) {
        UI.motorB.textContent=game.voltageB>.1?"ACTIVE":"IDLE";
    }

    if (UI.wiper) {
        UI.wiper.textContent=game.hasAdjusted?"ADJUSTED":"WAITING";
    }

    if (UI.connection) {
        UI.connection.textContent=
            game.running?"ONLINE":"STANDBY";
    }

    if (game.level===1) {
        const progress=game.hasAdjusted
            ?Math.min(100,game.stableTime/LEVEL_ONE.holdDuration*100)
            :0;

        if (UI.progress) UI.progress.style.width=progress+"%";

        if (UI.progressText) {
            UI.progressText.textContent=
                Math.round(progress)+"% HOLD COMPLETE";
        }
    } else {
        const progress=game.levelTwoCompletedStages/3*100;

        if (UI.progress) UI.progress.style.width=progress+"%";

        if (UI.progressText) {
            UI.progressText.textContent=
                `${game.levelTwoCompletedStages}/3 STAGES COMPLETE`;
        }
    }

    if (game.running&&!game.paused&&UI.instruction) {
        if (!game.hasAdjusted) {
            UI.instruction.textContent=
                "Move the potentiometer wiper to begin adjusting the target voltage.";
        } else if (isTargetReached()) {
            UI.instruction.textContent=
                "Target reached! Keep the wiper steady.";
        } else {
            UI.instruction.textContent=
                `Adjust Motor B to ${game.targetVoltage.toFixed(2)} V.`;
        }
    }
}

/* 20. CONTROL PERMISSION */

function canControlWiper() {
    return game.running&&
        !game.paused&&
        !game.levelComplete&&
        !game.levelFailed;
}

function checkControlError() {
    const difference=Math.abs(
        game.voltageB-game.targetVoltage
    );

    if (difference>4.5) {
        game.collisionFlash=Math.min(
            1,game.collisionFlash+.2
        );

        const now=performance.now();

        if (
            game.sound&&
            now-game.lastErrorSound>MECHANICS.soundCooldown
        ) {
            playTone(150,.07,"square",.02);
            game.lastErrorSound=now;
        }
    }
}

/* 21. WIPER MOVEMENT */

function setWiperPosition(position) {
    if (!canControlWiper()) return;
    if (!Number.isFinite(position)) return;

    const next=Math.max(0,Math.min(1,position));
    const difference=Math.abs(next-game.wiperPosition);

    if (difference<.0001) return;

    game.wiperPosition=next;
    game.hasAdjusted=true;

    calculateVoltage();

    game.voltagePulse=Math.min(
        1,game.voltagePulse+difference*5
    );

    if (difference>.015) {
        const x=MECHANICS.trackStart+
            game.wiperPosition*
            (MECHANICS.trackEnd-MECHANICS.trackStart);

        createParticles(x,300,3,COLORS.mint);
    }

    if (!isTargetReached()) {
        game.stableTime=0;
    }

    checkControlError();
    updateHUD();
    renderGame();
}

/* 22. POINTER CONTROLS */

function getPointerPosition(event) {
    const rect=canvas.getBoundingClientRect();

    if (!rect.width) return game.wiperPosition;

    const x=(event.clientX-rect.left)*(W/rect.width);

    return Math.max(
        0,
        Math.min(
            1,
            (x-MECHANICS.trackStart)/
            (MECHANICS.trackEnd-MECHANICS.trackStart)
        )
    );
}

function initializePointerControls() {
    canvas.style.touchAction="none";

    canvas.addEventListener("pointerdown",event=>{
        if (!canControlWiper()) return;

        const rect=canvas.getBoundingClientRect();
        const pointerY=(event.clientY-rect.top)*(H/rect.height);

        if (pointerY<245||pointerY>355) return;

        isDragging=true;

        try {
            canvas.setPointerCapture(event.pointerId);
        } catch (_) {}

        setWiperPosition(getPointerPosition(event));
    });

    canvas.addEventListener("pointermove",event=>{
        if (!isDragging||!canControlWiper()) return;

        setWiperPosition(getPointerPosition(event));
    });

    const stopDragging=()=>{isDragging=false;};

    canvas.addEventListener("pointerup",stopDragging);
    canvas.addEventListener("pointercancel",stopDragging);
    canvas.addEventListener("lostpointercapture",stopDragging);
}

/* 23. KEYBOARD CONTROLS */

function initializeKeyboardControls() {
    window.addEventListener("keydown",event=>{
        const tag=event.target&&event.target.tagName;

        if (
            tag==="INPUT"||
            tag==="TEXTAREA"||
            tag==="SELECT"||
            (event.target&&event.target.isContentEditable)
        ) return;

        if (event.code==="Space"&&!event.repeat) {
            if (game.running||game.paused) {
                event.preventDefault();
                togglePause();
            }
            return;
        }

        if (!canControlWiper()) return;

        const step=event.shiftKey?.05:.01;

        if (event.key==="ArrowLeft") {
            event.preventDefault();
            setWiperPosition(game.wiperPosition-step);
        }

        if (event.key==="ArrowRight") {
            event.preventDefault();
            setWiperPosition(game.wiperPosition+step);
        }

        if (event.key==="Home") {
            event.preventDefault();
            setWiperPosition(0);
        }

        if (event.key==="End") {
            event.preventDefault();
            setWiperPosition(1);
        }
    });
}

/* 24. OVERLAYS */

function hideAllOverlays() {
    [
        UI.menuOverlay,
        UI.levelSelectOverlay,
        UI.settingsOverlay,
        UI.instructionsOverlay,
        UI.pauseOverlay,
        UI.resultOverlay
    ].forEach(overlay=>{
        if (overlay) overlay.classList.add("hidden");
    });
}

function showOverlay(name) {
    hideAllOverlays();

    const overlay=UI[name];
    if (overlay) overlay.classList.remove("hidden");
}

/* 25. LEVEL SELECTION */

function selectLevel(level) {
    const requested=level===2?2:1;

    if (requested===2&&!isLevelTwoUnlocked()) {
        if (UI.menuLevelInfo) {
            UI.menuLevelInfo.textContent=
                "LEVEL 2 LOCKED / COMPLETE LEVEL 1 FIRST";
        }

        playTone(160,.12,"square",.025);
        updateLevelSelection();
        return;
    }

    if (game.running&&!game.paused) return;

    selectedLevel=requested;
    resetGame(selectedLevel);

    if (UI.menuLevelInfo) {
        UI.menuLevelInfo.textContent=
            selectedLevel===1
                ?"SELECTED: LEVEL 1 / PRECISION TRAINING"
                :"SELECTED: LEVEL 2 / MASTER CONTROL";
    }

    showOverlay("menuOverlay");
    playTone(480,.07);
}

/* 26. RESET GAME */

function resetGame(level=selectedLevel) {
    game.running=false;
    game.paused=false;

    game.level=level;
    game.score=0;

    game.timeRemaining=
        level===1?LEVEL_ONE.duration:LEVEL_TWO.duration;

    game.wiperPosition=.2;

    game.voltageA=8;
    game.voltageB=2;

    game.targetVoltage=
        level===1
            ?LEVEL_ONE.targetVoltage
            :LEVEL_TWO.stages[0].targetVoltage;

    game.accuracy=0;
    game.stableTime=0;
    game.hasAdjusted=false;

    game.levelComplete=false;
    game.levelFailed=false;

    game.levelTwoStage=0;
    game.levelTwoCompletedStages=0;

    game.particles=[];
    game.animationTime=0;
    game.voltagePulse=0;
    game.collisionFlash=0;
    game.lastErrorSound=0;

    game.rotorAngleA=0;
    game.rotorAngleB=0;
    game.successAnimation=0;
    game.stageFlash=0;

    game.lastFrame=0;
    isDragging=false;

    if (UI.pauseButton) {
        UI.pauseButton.textContent="Ⅱ PAUSE";
    }

    if (UI.connection) {
        UI.connection.textContent="ONLINE";
    }

    if (level===1) {
        if (UI.mission) {
            UI.mission.textContent=
                "Reach 5.00 V on Motor B and hold within ±0.25 V for 3 seconds.";
        }

        if (UI.instruction) {
            UI.instruction.textContent=
                "Adjust Motor B from 2.00 V to 5.00 V.";
        }
    } else {
        if (UI.mission) {
            UI.mission.textContent=
                "Complete three voltage stages: 7.00 V, 3.00 V and 8.00 V.";
        }

        if (UI.instruction) {
            UI.instruction.textContent=
                "Stage 1: Adjust Motor B to 7.00 V and hold for 2 seconds.";
        }
    }

    setGameState("STANDBY");
    updateHUD();
    renderGame();
}

/* 27. START MISSION */

function startMission() {
    if (
        game.running||
        game.levelComplete||
        game.levelFailed
    ) return;

    if (selectedLevel===2&&!isLevelTwoUnlocked()) {
        selectLevel(1);
        return;
    }

    resetGame(selectedLevel);

    game.running=true;
    game.paused=false;

    hideAllOverlays();

    if (UI.pauseButton) {
        UI.pauseButton.textContent="Ⅱ PAUSE";
    }

    setGameState("RUNNING","running");

    if (UI.connection) UI.connection.textContent="ONLINE";

    if (UI.instruction) {
        UI.instruction.textContent=
            `Adjust Motor B to ${game.targetVoltage.toFixed(2)} V.`;
    }

    game.lastFrame=0;

    playTone(440,.12);
    updateHUD();
}

/* 28. PAUSE AND RESUME */

function pauseGame() {
    if (!game.running||game.paused) return;

    game.paused=true;
    isDragging=false;

    if (UI.pauseButton) {
        UI.pauseButton.textContent="▶ RESUME";
    }

    setGameState("PAUSED","paused");
    showOverlay("pauseOverlay");

    playTone(300,.1);
}

function resumeGame() {
    if (!game.running||!game.paused) return;

    game.paused=false;
    isDragging=false;

    if (UI.pauseButton) {
        UI.pauseButton.textContent="Ⅱ PAUSE";
    }

    setGameState("RUNNING","running");
    hideAllOverlays();

    // Reset the frame timestamp so the timer does not jump.
    game.lastFrame=0;

    playTone(500,.1);
    updateHUD();
}

function togglePause() {
    if (game.paused) {
        resumeGame();
    } else {
        pauseGame();
    }
}

/* 29. HOLD PROGRESS */

function updateHoldProgress(delta) {
    if (!game.running||game.paused) return;

    if (!game.hasAdjusted) {
        game.stableTime=0;
        return;
    }

    if (isTargetReached()) {
        game.stableTime+=delta/1000;
    } else {
        game.stableTime=0;
    }
}

/* 30. LEVEL 1 UPDATE */

function updateLevelOne(delta) {
    if (!game.running||game.levelComplete||game.levelFailed) return;

    game.timeRemaining=Math.max(
        0,game.timeRemaining-delta/1000
    );

    updateHoldProgress(delta);
    updateHUD();

    if (game.stableTime>=LEVEL_ONE.holdDuration) {
        completeLevelOne();
        return;
    }

    if (game.timeRemaining<=0) {
        failLevel();
    }
}

/* 31. LEVEL 2 UPDATE */

function updateLevelTwo(delta) {
    if (!game.running||game.levelComplete||game.levelFailed) return;

    game.timeRemaining=Math.max(
        0,game.timeRemaining-delta/1000
    );

    updateHoldProgress(delta);
    updateHUD();

    if (game.stableTime>=LEVEL_TWO.holdDuration) {
        completeLevelTwoStage();
        return;
    }

    if (game.timeRemaining<=0) {
        failLevel();
    }
}

/* 32. LEVEL 1 SUCCESS */

function completeLevelOne() {
    if (game.levelComplete||game.levelFailed) return;

    game.levelComplete=true;
    game.running=false;
    game.paused=false;
    isDragging=false;

    // Unlock Level 2 only after a genuine Level 1 win.
    unlockLevelTwo();

    const timeBonus=
        Math.ceil(game.timeRemaining)*
        LEVEL_ONE.timeBonusPerSecond;

    const precisionBonus=
        Math.round(game.accuracy)*
        LEVEL_ONE.precisionBonus;

    game.score=
        LEVEL_ONE.completionScore+
        timeBonus+
        precisionBonus;

    if (UI.mission) {
        UI.mission.textContent="Level 1 completed successfully!";
    }

    if (UI.resultIcon) UI.resultIcon.textContent="✦";

    if (UI.resultTitle) {
        UI.resultTitle.textContent="LEVEL 1 COMPLETE";
    }

    if (UI.resultMessage) {
        UI.resultMessage.textContent=
            "Excellent precision! You completed Level 1. Level 2 is now unlocked. Continue directly to the next challenge or return to the main menu.";
    }

    if (UI.nextButton) {
        UI.nextButton.textContent="NEXT LEVEL";
    }

    if (UI.finalScore) {
        UI.finalScore.textContent=
            String(game.score).padStart(4,"0");
    }

    setGameState("LEVEL COMPLETE");

    createParticles(500,300,55,COLORS.lime);
    game.successAnimation=1;

    showOverlay("resultOverlay");
    playSuccessSound();
    updateHUD();
}

/* 33. LEVEL 2 STAGE COMPLETION */

function completeLevelTwoStage() {
    if (game.levelComplete||game.levelFailed) return;

    const stageBonus=
        LEVEL_TWO.stageScore+
        Math.round(game.accuracy)*LEVEL_TWO.precisionBonus;

    game.score+=stageBonus;
    game.levelTwoCompletedStages++;

    game.stableTime=0;
    game.hasAdjusted=false;

    createParticles(500,300,25,COLORS.mint);
    game.stageFlash=1;

    if (game.levelTwoCompletedStages>=3) {
        completeLevelTwo();
        return;
    }

    game.levelTwoStage++;

    game.targetVoltage=
        LEVEL_TWO.stages[game.levelTwoStage].targetVoltage;

    if (UI.mission) {
        UI.mission.textContent=
            `Stage ${game.levelTwoCompletedStages} completed. Next target: ${game.targetVoltage.toFixed(2)} V.`;
    }

    if (UI.instruction) {
        UI.instruction.textContent=
            `Adjust Motor B to ${game.targetVoltage.toFixed(2)} V.`;
    }

    playStageSound();
    updateHUD();
    renderGame();
}

/* 34. LEVEL 2 SUCCESS */

function completeLevelTwo() {
    if (game.levelComplete||game.levelFailed) return;

    game.levelComplete=true;
    game.running=false;
    game.paused=false;
    isDragging=false;

    const timeBonus=
        Math.ceil(game.timeRemaining)*
        LEVEL_TWO.timeBonusPerSecond;

    const precisionBonus=
        Math.round(game.accuracy)*
        LEVEL_TWO.precisionBonus;

    game.score+=timeBonus+precisionBonus;

    if (UI.mission) {
        UI.mission.textContent=
            "All three advanced voltage stages completed!";
    }

    if (UI.resultIcon) UI.resultIcon.textContent="★";

    if (UI.resultTitle) {
        UI.resultTitle.textContent="MASTER CONTROL COMPLETE";
    }

    if (UI.resultMessage) {
        UI.resultMessage.textContent=
            "Outstanding! You successfully completed all three advanced voltage challenges.";
    }

    if (UI.nextButton) {
        UI.nextButton.textContent="PLAY AGAIN";
    }

    if (UI.finalScore) {
        UI.finalScore.textContent=
            String(game.score).padStart(4,"0");
    }

    setGameState("MASTER CONTROL COMPLETE");

    createParticles(500,300,65,COLORS.lime);
    game.successAnimation=1;

    showOverlay("resultOverlay");
    playSuccessSound();
    updateHUD();
}

/* 35. FAILURE */

function failLevel() {
    if (game.levelComplete||game.levelFailed) return;

    game.levelFailed=true;
    game.running=false;
    game.paused=false;
    isDragging=false;

    if (UI.resultIcon) UI.resultIcon.textContent="!";

    if (UI.resultTitle) {
        UI.resultTitle.textContent="MISSION FAILED";
    }

    if (UI.resultMessage) {
        UI.resultMessage.textContent=
            game.level===1
                ?"Time expired! You did not maintain the target voltage for 3 seconds. Retry Level 1."
                :`Time expired! You completed ${game.levelTwoCompletedStages} of 3 stages. Retry Level 2.`;
    }

    if (UI.nextButton) {
        UI.nextButton.textContent="RETRY LEVEL";
    }

    if (UI.finalScore) {
        UI.finalScore.textContent=
            String(game.score).padStart(4,"0");
    }

    setGameState("MISSION FAILED","error");

    if (UI.mission) {
        UI.mission.textContent="Mission failed. Retry the challenge.";
    }

    showOverlay("resultOverlay");
    playFailureSound();
    updateHUD();
}

/* 36. RESULT BUTTON ACTION

   Level 1 win:
   NEXT LEVEL -> directly starts Level 2.

   Level 2 win:
   PLAY AGAIN -> directly starts Level 1.

   Failure:
   RETRY LEVEL -> directly restarts current level.
*/

function handleResultAction() {
    if (game.levelFailed) {
        selectedLevel=game.level;
        resetGame(selectedLevel);
        startMission();
        return;
    }

    if (game.level===1&&game.levelComplete) {
        if (!isLevelTwoUnlocked()) {
            unlockLevelTwo();
        }

        selectedLevel=2;
        resetGame(2);

        // Directly start Level 2. Do not show the menu.
        startMission();
        return;
    }

    if (game.level===2&&game.levelComplete) {
        selectedLevel=1;
        resetGame(1);

        // Start a fresh Level 1 directly.
        startMission();
    }
}

/* 37. MAIN MENU */

function returnToMenu() {
    game.running=false;
    game.paused=false;
    isDragging=false;

    selectedLevel=1;
    resetGame(1);

    updateLevelSelection();
    showOverlay("menuOverlay");
}

/* 38. HINT SYSTEM */

function showHint() {
    if (!game.running||game.paused) return;

    if (game.level===1) {
        if (UI.instruction) {
            UI.instruction.textContent=
                "Hint: Move the wiper to approximately 50% to reach 5.00 V.";
        }
    } else {
        const stage=LEVEL_TWO.stages[game.levelTwoStage];

        if (UI.instruction) {
            UI.instruction.textContent=
                `Hint: Move the wiper to approximately ${stage.targetVoltage*10}% to reach ${stage.targetVoltage.toFixed(2)} V.`;
        }
    }

    playTone(720,.08);
}

/* 39. BUTTON EVENTS */

function bindButton(element,action) {
    if (!element) {
        console.warn("G0806: Missing button element.");
        return;
    }

    element.addEventListener("click",event=>{
        event.preventDefault();

        try {
            action();
        } catch(error) {
            console.error("G0806 button action failed:",error);
            setGameState("SYSTEM ERROR","error");
        }
    });
}

function initializeButtons() {
    bindButton(UI.startButton,startMission);

    bindButton(
        UI.menuLevelButton,
        ()=>{
            updateLevelSelection();
            showOverlay("levelSelectOverlay");
        }
    );

    bindButton(
        UI.settingsButton,
        ()=>showOverlay("settingsOverlay")
    );

    bindButton(
        UI.instructionsButton,
        ()=>showOverlay("instructionsOverlay")
    );

    bindButton(UI.chooseLevelOne,()=>selectLevel(1));
    bindButton(UI.chooseLevelTwo,()=>selectLevel(2));

    bindButton(
        UI.levelSelectBackButton,
        ()=>showOverlay("menuOverlay")
    );

    bindButton(
        UI.settingsBackButton,
        ()=>showOverlay("menuOverlay")
    );

    bindButton(
        UI.instructionsBackButton,
        ()=>showOverlay("menuOverlay")
    );

    bindButton(UI.menuSoundButton,toggleSound);
    bindButton(UI.settingsSoundButton,toggleSound);
    bindButton(UI.soundButton,toggleSound);

    bindButton(UI.pauseButton,togglePause);
    bindButton(UI.resumeButton,resumeGame);

    bindButton(
        UI.restartButton,
        ()=>{
            selectedLevel=game.level;
            resetGame(selectedLevel);
            showOverlay("menuOverlay");
        }
    );

    bindButton(UI.hintButton,showHint);
    bindButton(UI.mainMenuButton,returnToMenu);
    bindButton(UI.pauseMenuButton,returnToMenu);
    bindButton(UI.resultMenuButton,returnToMenu);
    bindButton(UI.nextButton,handleResultAction);
}

/* 40. ANIMATION LOOP */

function animationLoop(timestamp) {
    if (!game.lastFrame) {
        game.lastFrame=timestamp;
    }

    const delta=Math.min(
        timestamp-game.lastFrame,
        50
    );

    game.lastFrame=timestamp;

    if (!game.paused) {
        game.animationTime+=delta;

        updateParticles(delta);

        game.voltagePulse=Math.max(
            0,game.voltagePulse-delta*.0015
        );

        game.collisionFlash=Math.max(
            0,game.collisionFlash-delta*.002
        );

        game.successAnimation=Math.max(
            0,game.successAnimation-delta*.0007
        );

        game.stageFlash=Math.max(
            0,game.stageFlash-delta*.001
        );

        if (game.running) {
            if (game.level===1) {
                updateLevelOne(delta);
            } else {
                updateLevelTwo(delta);
            }
        }

        // Realistic motor rotor movement.
        if (game.running) {
            game.rotorAngleA+=delta*.006;
            game.rotorAngleB+=delta*.006;
        } else {
            game.rotorAngleA+=delta*.001;
            game.rotorAngleB+=delta*.001;
        }
    }

    renderGame(delta);
    requestAnimationFrame(animationLoop);
}

/* 41. START ENGINE */

function startEngine() {
    initializeCanvas();
    installVisualPolish();
    initializeAmbientParticles();

    initializeButtons();
    initializePointerControls();
    initializeKeyboardControls();

    updateSoundButtons();
    updateLevelSelection();

    resetGame(1);
    showOverlay("menuOverlay");

    window.addEventListener("resize",()=>{
        renderGame();
    });

    document.addEventListener("visibilitychange",()=>{
        game.lastFrame=0;
    });

    requestAnimationFrame(animationLoop);
}

/* 42. SAFE INITIALIZATION */

function bootG0806() {
    if (engineStarted) return;
    engineStarted=true;

    try {
        startEngine();
    } catch(error) {
        console.error("G0806 initialization failed:",error);

        const state=$("gameState");
        const header=$("headerStatus");

        if (state) {
            state.textContent="SYSTEM ERROR";
            state.classList.add("error");
        }

        if (header) {
            header.textContent="RELOAD / CHECK CONSOLE";
        }
    }
}

if (document.readyState==="loading") {
    document.addEventListener(
        "DOMContentLoaded",
        bootG0806,
        {once:true}
    );
} else {
    bootG0806();
}

/* ================= END OF SCRIPT ================= */
