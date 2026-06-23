/**
 * GWSM - Game Wasan Simulator
 * Wholesome 3D Family Life Simulator Core Engine
 * Powered by Three.js & Web Audio API
 */

// --- GAME STATE ---
const GameState = {
    // Player Stats
    coins: 10,
    xp: 0,
    day: 1,
    timeHour: 6,
    timeMinute: 0,
    timeAccumulator: 0,
    weather: 'Sunny', // Sunny, Cloudy, Rain, Fog
    settings: {
        sound: true,
        weather: true,
        shadows: true
    },
    
    // Playable Character
    activeCharacter: 'Azka', // Azka or Zaki
    
    // Relationships (0 to 100)
    relations: {
        wasan: 50,
        jijah: 50,
        sibling: 60 // Azka-Zaki relation
    },
    
    // Missions & Progress
    activeMissionIndex: 0,
    missionCompletedToday: false,
    wateringProgress: 0,
    harvestProgress: 0,
    cookedMeals: 0,
    footballKicks: 0,
    groceriesBought: false,
    
    // Positions & States
    playerPos: { x: 0, z: 0 },
    isDialogueActive: false,
    currentDialoguePartner: null,
    dialogueIndex: 0,
    
    // Saved Status
    hasSave: false
};

// --- MISSION DATABASE ---
const Missions = [
    {
        title: "Help Jijah Water Plants",
        desc: "Interact with the garden patch next to the house 3 times.",
        rewardCoins: 15,
        rewardXP: 30,
        check: () => GameState.wateringProgress >= 3
    },
    {
        title: "Take Zaki to School",
        desc: "Go to the School building with Zaki (Double tap/click Zaki to make him follow you, or play as him directly).",
        rewardCoins: 20,
        rewardXP: 40,
        check: () => {
            // Check if both Azka and Zaki are near school coordinates
            const azkaNear = getDistance(Entities.Azka.mesh.position, MapLocations.School) < 15;
            const zakiNear = getDistance(Entities.Zaki.mesh.position, MapLocations.School) < 15;
            return azkaNear && zakiNear;
        }
    },
    {
        title: "Play Football at Playground",
        desc: "Go to the playground and kick the football 5 times.",
        rewardCoins: 10,
        rewardXP: 50,
        check: () => GameState.footballKicks >= 5
    },
    {
        title: "Help Wasan Farm Rice",
        desc: "Go to the rice fields and interact with the mature golden crops.",
        rewardCoins: 25,
        rewardXP: 35,
        check: () => GameState.harvestProgress >= 3
    },
    {
        title: "Buy Groceries at Market",
        desc: "Visit the village market stalls and buy some spices.",
        rewardCoins: 10,
        rewardXP: 25,
        check: () => GameState.groceriesBought
    }
];

// Map Location Coordinates
const MapLocations = {
    House: { x: 0, z: 0 },
    Garden: { x: -8, z: -5 },
    RiceFields: { x: 45, z: 40 },
    RiverBridge: { x: 0, z: 50 },
    Mosque: { x: -45, z: -35 },
    School: { x: -40, z: 45 },
    Market: { x: 40, z: -40 },
    Playground: { x: -15, z: 25 },
    FishingPond: { x: 25, z: -15 }
};

// Dialogue Database
const DialogueDB = {
    Wasan: {
        normal: [
            "Hello, my proud child! Always remember to be kind and helpful in our village.",
            "I'm preparing to work on the farm. A hard day's work keeps our family happy!",
            "Did you complete your daily chores yet? Family always helps each other.",
            "A peaceful evening watching TV is the best way to relax after farming."
        ],
        happy: [
            "I am so proud of you, child! Your hard work is truly inspiring.",
            "Our family is blessed to have someone as caring as you.",
            "Let's sit together and talk! Our bond is stronger than ever."
        ]
    },
    Jijah: {
        normal: [
            "Good morning! Don't forget to eat your breakfast before playing.",
            "I'm watering the garden plants. Beautiful flowers make a happy home!",
            "Could you help me around the house today? I would appreciate it.",
            "Remember to study in the evening! Education is very important."
        ],
        happy: [
            "Oh, thank you so much for helping me! You are a wonderful child.",
            "Your kindness warms my heart. Here are some tasty snacks I made!",
            "I love cooking for you all. Our family is my greatest joy."
        ]
    },
    Azka: {
        normal: [
            "I'm exploring the village! It's so big and beautiful.",
            "Let's play football at the playground later!",
            "I need to make sure I study hard at school."
        ]
    },
    Zaki: {
        normal: [
            "Yay! Let's play together! Look at this insect I found!",
            "Azka, are we going to school now? Can I follow you?",
            "Look, a cute kitty cat! Can I pet it?"
        ],
        follow: [
            "Yay! I am following you now! Keep moving!",
            "To the adventure! Don't leave me behind, brother!"
        ]
    },
    NPC: {
        villager: [
            "Welcome to our peaceful village! Beautiful day, isn't it?",
            "I love the cool breeze near the river.",
            "The mosque looks so majestic at sunset."
        ]
    }
};

// --- AUDIO SYNTHESIZER ENGINE (Web Audio API) ---
const SoundEngine = {
    ctx: null,
    musicInterval: null,
    isMusicPlaying: false,

    init() {
        if (!GameState.settings.sound) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch(e) {
            console.warn("Web Audio API not supported", e);
        }
    },

    playTone(frequency, type, duration, volume = 0.1, fadeOut = true) {
        if (!this.ctx || !GameState.settings.sound) return;
        
        // Resume AudioContext if suspended (browser security)
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
        
        gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
        if (fadeOut) {
            gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
        }
        
        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    },

    playFootstep() {
        this.playTone(80, 'triangle', 0.15, 0.08, true);
    },

    playAction() {
        this.playTone(523.25, 'sine', 0.1, 0.15); // C5
        setTimeout(() => this.playTone(659.25, 'sine', 0.15, 0.15), 100); // E5
    },

    playQuestComplete() {
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99]; // Arpeggio C Major
        notes.forEach((freq, index) => {
            setTimeout(() => {
                this.playTone(freq, 'sine', 0.3, 0.12);
            }, index * 100);
        });
    },

    playAnimalBleat() {
        this.playTone(180, 'sawtooth', 0.4, 0.05);
        setTimeout(() => this.playTone(220, 'sawtooth', 0.2, 0.05), 150);
    },

    playBirdChirp() {
        const start = 1200 + Math.random() * 400;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(start, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(start + 500, this.ctx.currentTime + 0.12);
        gainNode.gain.setValueAtTime(0.02, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.12);
        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.12);
    },

    playWaterSplash() {
        this.playTone(150, 'triangle', 0.2, 0.1);
        this.playTone(400, 'sine', 0.3, 0.05);
    },

    playFootballKick() {
        this.playTone(90, 'sawtooth', 0.1, 0.15);
        this.playTone(130, 'triangle', 0.15, 0.1);
    },

    startMusic() {
        if (this.isMusicPlaying) return;
        this.isMusicPlaying = true;
        
        // Pentatonic peaceful loop
        const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]; // C, D, E, G, A, C
        let beat = 0;
        
        this.musicInterval = setInterval(() => {
            if (!GameState.settings.sound) return;
            
            // Pluck a note occasionally
            if (beat % 4 === 0) {
                const root = scale[0];
                this.playTone(root, 'sine', 1.5, 0.03, true); // Soft bass note
            }
            
            if (beat % 2 === 0 && Math.random() > 0.3) {
                const note = scale[Math.floor(Math.random() * scale.length)];
                this.playTone(note, 'sine', 0.8, 0.02, true); // Melodic pluck
            }
            
            beat++;
        }, 1200);
    },

    stopMusic() {
        if (this.musicInterval) {
            clearInterval(this.musicInterval);
            this.musicInterval = null;
        }
        this.isMusicPlaying = false;
    }
};

// --- THREE.JS GRAPHICS SETUP ---
let scene, camera, renderer, clock;
let sunLight, hemiLight, ambientLight;
let rainParticles = null;
const colliders = []; // Interactive/collidable bounding boxes/objects
const Entities = {}; // Houses, NPCs, Players, Animals

// Joystick coordinates
let joystickActive = false;
let joystickStart = { x: 0, y: 0 };
let joystickCur = { x: 0, y: 0 };
let moveVector = new THREE.Vector3();

// Camera controls
let cameraPitch = 25; // degrees
let cameraYaw = 45;   // degrees
let cameraDistance = 14;
const minCameraDistance = 6;
const maxCameraDistance = 25;
let isDraggingCamera = false;
let previousTouchX = 0;
let previousTouchY = 0;

// Sibling Follow parameters
let isZakiFollowing = false;

// Initialize WebGL Application
function initEngine() {
    clock = new THREE.Clock();

    // Create Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xb2dfdb); // Sky color
    scene.fog = new THREE.FogExp2(0xb2dfdb, 0.012);

    // Create Camera
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);

    // Create Renderer
    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = GameState.settings.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Lights
    ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.4);
    hemiLight.position.set(0, 100, 0);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xfff3e0, 0.8);
    sunLight.position.set(30, 80, 40);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 200;
    const d = 60;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Setup Window Resize
    window.addEventListener('resize', onWindowResize, false);

    // Keyboard controls
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Touch/Mouse for Camera Dragging (Screen background)
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);

    // Mouse wheel zoom
    canvas.addEventListener('wheel', onMouseWheel, { passive: true });

    // Double click switching
    canvas.addEventListener('dblclick', onSceneDoubleClick);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// --- PROCEDURAL 3D MODEL BUILDERS ---

// Create a Stylized Character Voxel Mesh
function createCharacterMesh(colors) {
    const group = new THREE.Group();

    // Material
    const bodyMat = new THREE.MeshStandardMaterial({ color: colors.body, roughness: 0.8 });
    const limbMat = new THREE.MeshStandardMaterial({ color: colors.limbs, roughness: 0.8 });
    const headMat = new THREE.MeshStandardMaterial({ color: colors.head, roughness: 0.8 });
    const hairMat = new THREE.MeshStandardMaterial({ color: colors.hair || 0x111111, roughness: 0.9 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Torso (Body)
    const torsoGeo = new THREE.BoxGeometry(0.7, 0.9, 0.4);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.y = 0.85;
    torso.castShadow = true;
    torso.receiveShadow = true;
    group.add(torso);

    // Head
    const headGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 1.6;
    head.castShadow = true;
    group.add(head);

    // Hair
    if (colors.hijab) {
        // Hijab style for Mother
        const hijabGeo = new THREE.BoxGeometry(0.66, 0.66, 0.66);
        const hijabMat = new THREE.MeshStandardMaterial({ color: colors.hijab, roughness: 0.8 });
        const hijab = new THREE.Mesh(hijabGeo, hijabMat);
        hijab.position.y = 1.58;
        group.add(hijab);
        
        // Hijab wrap down
        const wrapGeo = new THREE.BoxGeometry(0.66, 0.4, 0.2);
        const wrap = new THREE.Mesh(wrapGeo, hijabMat);
        wrap.position.set(0, 1.25, -0.22);
        group.add(wrap);
    } else {
        // Normal Hair
        const hairGeo = new THREE.BoxGeometry(0.64, 0.2, 0.64);
        const hair = new THREE.Mesh(hairGeo, hairMat);
        hair.position.y = 1.85;
        group.add(hair);
    }

    // Eyes
    const eyeGeo = new THREE.BoxGeometry(0.1, 0.1, 0.05);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.15, 1.65, 0.3);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.15, 1.65, 0.3);
    group.add(eyeL);
    group.add(eyeR);

    // Arms
    const armGeo = new THREE.BoxGeometry(0.2, 0.7, 0.2);
    const armL = new THREE.Mesh(armGeo, limbMat);
    armL.position.set(-0.45, 0.85, 0);
    armL.castShadow = true;
    group.add(armL);

    const armR = new THREE.Mesh(armGeo, limbMat);
    armR.position.set(0.45, 0.85, 0);
    armR.castShadow = true;
    group.add(armR);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.25, 0.6, 0.25);
    const legL = new THREE.Mesh(legGeo, limbMat);
    legL.position.set(-0.2, 0.3, 0);
    legL.castShadow = true;
    group.add(legL);

    const legR = new THREE.Mesh(legGeo, limbMat);
    legR.position.set(0.2, 0.3, 0);
    legR.castShadow = true;
    group.add(legR);

    // Save references for walking animation
    group.userData = {
        head: head,
        armL: armL,
        armR: armR,
        legL: legL,
        legR: legR,
        animTime: 0
    };

    return group;
}

// Dynamic Tree Generator
function createTree(type) {
    const treeGroup = new THREE.Group();
    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 2, 5);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1;
    trunk.castShadow = true;
    treeGroup.add(trunk);

    let foliage;
    if (type === 'pine') {
        foliage = new THREE.Group();
        const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.8 });
        for (let i = 0; i < 3; i++) {
            const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2 - i*0.3, 1.4, 5), foliageMat);
            cone.position.y = 2 + i * 0.9;
            cone.castShadow = true;
            foliage.add(cone);
        }
    } else { // round tree
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });
        const sphereGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
        foliage = new THREE.Mesh(sphereGeo, leafMat);
        foliage.position.y = 2.4;
        foliage.castShadow = true;
    }

    treeGroup.add(foliage);
    return treeGroup;
}

// Procedural Animal Generator
function createAnimal(type) {
    const group = new THREE.Group();
    
    if (type === 'chicken') {
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const combMat = new THREE.MeshStandardMaterial({ color: 0xff1744 });
        const beakMat = new THREE.MeshStandardMaterial({ color: 0xffb300 });

        // Body
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.4), bodyMat);
        body.position.y = 0.25;
        body.castShadow = true;
        group.add(body);

        // Head
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), bodyMat);
        head.position.set(0, 0.45, 0.15);
        group.add(head);

        // Comb
        const comb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.1), combMat);
        comb.position.set(0, 0.56, 0.13);
        group.add(comb);

        // Beak
        const beak = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.1), beakMat);
        beak.position.set(0, 0.44, 0.26);
        group.add(beak);

        // Legs
        const legMat = new THREE.MeshBasicMaterial({ color: 0xffb300 });
        const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15), legMat);
        legL.position.set(-0.08, 0.08, 0);
        const legR = legL.clone();
        legR.position.x = 0.08;
        group.add(legL);
        group.add(legR);

    } else if (type === 'goat') {
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe0e0e0 });
        const hornMat = new THREE.MeshStandardMaterial({ color: 0x424242, roughness: 0.9 });

        // Body
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.9), bodyMat);
        body.position.y = 0.55;
        body.castShadow = true;
        group.add(body);

        // Head
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.4), bodyMat);
        head.position.set(0, 0.95, 0.45);
        head.rotation.x = 0.2;
        group.add(head);

        // Horns
        const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.25, 4), hornMat);
        hornL.position.set(-0.1, 1.15, 0.35);
        hornL.rotation.x = -0.4;
        hornL.rotation.z = -0.1;
        const hornR = hornL.clone();
        hornR.position.x = 0.1;
        hornR.rotation.z = 0.1;
        group.add(hornL);
        group.add(hornR);

        // Legs
        const legGeo = new THREE.BoxGeometry(0.12, 0.35, 0.12);
        const legFL = new THREE.Mesh(legGeo, bodyMat); legFL.position.set(-0.18, 0.18, 0.3);
        const legFR = legFL.clone(); legFR.position.x = 0.18;
        const legBL = legFL.clone(); legBL.position.z = -0.3;
        const legBR = legFR.clone(); legBR.position.z = -0.3;
        group.add(legFL); group.add(legFR); group.add(legBL); group.add(legBR);

    } else if (type === 'cat') {
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffa726 }); // Orange tabby

        // Body
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.5), bodyMat);
        body.position.y = 0.22;
        body.castShadow = true;
        group.add(body);

        // Head
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), bodyMat);
        head.position.set(0, 0.4, 0.28);
        group.add(head);

        // Ears
        const earL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4), bodyMat);
        earL.position.set(-0.06, 0.52, 0.26);
        const earR = earL.clone();
        earR.position.x = 0.06;
        group.add(earL);
        group.add(earR);

        // Tail
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), bodyMat);
        tail.position.set(0, 0.32, -0.32);
        tail.rotation.x = 0.5;
        group.add(tail);

        // Legs
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.06), bodyMat);
        legL.position.set(-0.08, 0.07, 0.15);
        const legR = legL.clone(); legR.position.x = 0.08;
        const legBL = legL.clone(); legBL.position.z = -0.15;
        const legBR = legR.clone(); legBR.position.z = -0.15;
        group.add(legL); group.add(legR); group.add(legBL); group.add(legBR);
    }

    group.userData = { animTime: Math.random() * 10 };
    return group;
}

// Procedural Buildings Builder
function createHouse() {
    const houseGroup = new THREE.Group();

    // Wood & Concrete Materials
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.9 }); // Brown wood walls
    const stiltMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.9 }); // Stilt poles
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xd84315, roughness: 0.8 }); // Red clay roof
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xcca37a, roughness: 0.8 }); // Polished wood floor
    const stepsMat = new THREE.MeshStandardMaterial({ color: 0xb0bec5, roughness: 0.9 }); // Concrete stairs

    // 1. Concrete Stilts foundation (Kampung house style)
    const foundationGeo = new THREE.BoxGeometry(6.4, 0.2, 5.4);
    const foundation = new THREE.Mesh(foundationGeo, stepsMat);
    foundation.position.y = 0.1;
    foundation.receiveShadow = true;
    houseGroup.add(foundation);

    // Stilt pillars
    for (let x = -2.8; x <= 2.8; x += 1.4) {
        for (let z = -2.2; z <= 2.2; z += 1.1) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8), stiltMat);
            pole.position.set(x, 0.5, z);
            pole.castShadow = true;
            houseGroup.add(pole);
        }
    }

    // 2. Main Floor Level (Elevated)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.15, 5.2), floorMat);
    floor.position.y = 0.9;
    floor.receiveShadow = true;
    houseGroup.add(floor);

    // 3. Walls (Voxel/Box structured)
    const wallsGroup = new THREE.Group();
    // Back wall
    const wallBack = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.0, 0.2), woodMat);
    wallBack.position.set(0, 1.9, -2.5);
    wallBack.castShadow = true;
    wallsGroup.add(wallBack);

    // Side Walls
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.0, 5.2), woodMat);
    wallL.position.set(-3.0, 1.9, 0);
    wallL.castShadow = true;
    wallsGroup.add(wallL);

    const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.0, 5.2), woodMat);
    wallR.position.set(3.0, 1.9, 0);
    wallR.castShadow = true;
    wallsGroup.add(wallR);

    // Front Walls (Leaving door gap)
    const wallFrontL = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.0, 0.2), woodMat);
    wallFrontL.position.set(-1.75, 1.9, 2.5);
    wallFrontL.castShadow = true;
    wallsGroup.add(wallFrontL);

    const wallFrontR = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.0, 0.2), woodMat);
    wallFrontR.position.set(1.75, 1.9, 2.5);
    wallFrontR.castShadow = true;
    wallsGroup.add(wallFrontR);

    // Front Wall Header (above door)
    const wallFrontTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.2), woodMat);
    wallFrontTop.position.set(0, 2.6, 2.5);
    wallsGroup.add(wallFrontTop);

    houseGroup.add(wallsGroup);

    // 4. Roof Gables
    const roof = new THREE.Group();
    const roofPartL = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.15, 3.2), roofMat);
    roofPartL.position.set(0, 3.8, 1.35);
    roofPartL.rotation.x = 0.5;
    roofPartL.castShadow = true;
    roof.add(roofPartL);

    const roofPartR = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.15, 3.2), roofMat);
    roofPartR.position.set(0, 3.8, -1.35);
    roofPartR.rotation.x = -0.5;
    roofPartR.castShadow = true;
    roof.add(roofPartR);
    
    houseGroup.add(roof);

    // Stairs up to front door
    const stairs = new THREE.Group();
    for (let i = 0; i < 4; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.3), stepsMat);
        step.position.set(0, 0.1 + i * 0.2, 2.6 + (3 - i) * 0.25);
        step.castShadow = true;
        step.receiveShadow = true;
        stairs.add(step);
    }
    houseGroup.add(stairs);

    // 5. Interior furniture (simplified voxels)
    const TVBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.15), new THREE.MeshStandardMaterial({ color: 0x111111 }));
    TVBox.position.set(0, 1.5, -2.1);
    houseGroup.add(TVBox);

    const TVStand = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 0.4), woodMat);
    TVStand.position.set(0, 1.1, -2.1);
    houseGroup.add(TVStand);

    const couch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: 0xe57373 }));
    couch.position.set(0, 1.15, -0.6);
    houseGroup.add(couch);

    // Add collision box to collision manager
    const collider = new THREE.Box3().setFromObject(wallsGroup);
    colliders.push({ box: collider, onInteract: () => {} });

    return houseGroup;
}

function createMosque() {
    const group = new THREE.Group();
    const wallsMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }); // White walls
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 }); // Green dome & trims
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x81c784, roughness: 0.9 }); // Green carpets

    // Main hall
    const hall = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 10), wallsMat);
    hall.position.y = 2.5;
    hall.castShadow = true;
    group.add(hall);

    // Dome
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3, 10, 10, 0, Math.PI*2, 0, Math.PI/2), roofMat);
    dome.position.y = 5.0;
    dome.castShadow = true;
    group.add(dome);

    // Minaret (Tower)
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 12, 6), wallsMat);
    minaret.position.set(6, 6, 6);
    minaret.castShadow = true;
    group.add(minaret);

    const minaretDome = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 6, 0, Math.PI*2, 0, Math.PI/2), roofMat);
    minaretDome.position.set(6, 12, 6);
    minaretDome.castShadow = true;
    group.add(minaretDome);

    // Bounding box for collisions
    const collisionMesh = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ visible: false }));
    collisionMesh.position.y = 3;
    group.add(collisionMesh);
    const collider = new THREE.Box3().setFromObject(collisionMesh);
    colliders.push({ box: collider, onInteract: () => {} });

    return group;
}

function createSchool() {
    const group = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff59d, roughness: 0.9 }); // Yellow walls
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.8 }); // Dark red roof
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xb0bec5, roughness: 0.9 }); // Gray pillars

    // School building body
    const schoolMain = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 8), wallMat);
    schoolMain.position.y = 2.25;
    schoolMain.castShadow = true;
    group.add(schoolMain);

    // Overhanging Roof
    const roofGeo = new THREE.BoxGeometry(17.4, 0.2, 9.4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 4.6;
    roof.castShadow = true;
    group.add(roof);

    // School sign board
    const board = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 0.1), new THREE.MeshStandardMaterial({ color: 0x1565c0 }));
    board.position.set(0, 3.2, 4.05);
    group.add(board);

    // Pillars supporting the front veranda
    for (let x = -8; x <= 8; x += 4) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4), poleMat);
        pole.position.set(x, 2.2, 4.5);
        pole.castShadow = true;
        group.add(pole);
    }

    const collisionMesh = new THREE.Mesh(new THREE.BoxGeometry(18, 5, 10), new THREE.MeshBasicMaterial({ visible: false }));
    collisionMesh.position.y = 2.5;
    group.add(collisionMesh);
    const collider = new THREE.Box3().setFromObject(collisionMesh);
    colliders.push({ box: collider, onInteract: () => {} });

    return group;
}

function createMarket() {
    const group = new THREE.Group();
    const tentColors = [0xff1744, 0x2979ff, 0xffc400, 0x00e676];

    // Create 4 marketplace stalls
    for (let i = 0; i < 4; i++) {
        const stallGroup = new THREE.Group();
        const color = tentColors[i];
        const clothMat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.7 });
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d6e63 });

        // Canopy tent roof
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(3, 0.4, 3), clothMat);
        canopy.position.y = 2.3;
        canopy.castShadow = true;
        stallGroup.add(canopy);

        // Canopy posts
        for (let x of [-1.4, 1.4]) {
            for (let z of [-1.4, 1.4]) {
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2), woodMat);
                post.position.set(x, 1.1, z);
                stallGroup.add(post);
            }
        }

        // Table
        const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 1.8), woodMat);
        table.position.set(0, 0.4, 0);
        table.castShadow = true;
        table.receiveShadow = true;
        stallGroup.add(table);

        // Items on table (colorful boxes for produce)
        const fruitGeo = new THREE.BoxGeometry(0.4, 0.3, 0.4);
        const fruitMat1 = new THREE.MeshStandardMaterial({ color: 0xd50000 }); // Apples
        const fruitMat2 = new THREE.MeshStandardMaterial({ color: 0xffab00 }); // Oranges
        
        const f1 = new THREE.Mesh(fruitGeo, fruitMat1); f1.position.set(-0.6, 0.95, 0.2); stallGroup.add(f1);
        const f2 = new THREE.Mesh(fruitGeo, fruitMat2); f2.position.set(0.4, 0.95, -0.1); stallGroup.add(f2);

        // Displace the stalls
        const dx = (i % 2 === 0 ? -4 : 4) + (Math.random() * 0.5 - 0.25);
        const dz = (i < 2 ? -4 : 4) + (Math.random() * 0.5 - 0.25);
        stallGroup.position.set(dx, 0, dz);
        group.add(stallGroup);

        // Collider for each stall
        const colMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.5, 3.2), new THREE.MeshBasicMaterial({ visible: false }));
        colMesh.position.set(dx, 1.25, dz);
        group.add(colMesh);
        const collider = new THREE.Box3().setFromObject(colMesh);
        colliders.push({ box: collider, onInteract: () => {} });
    }

    return group;
}

// --- WORLD GENERATOR ---
function createWorld() {
    // Large Ground Plane
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.9 }); // Beautiful rich green grass
    const groundGeo = new THREE.PlaneGeometry(160, 160);
    const ground = new THREE.Mesh(groundGeo, grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Rice Fields (Sawah padi) - Mud/water fields with rice crop boxes
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x4dd0e1, roughness: 0.3, transparent: true, opacity: 0.8 });
    const mudMat = new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.9 });
    
    const fieldGroup = new THREE.Group();
    fieldGroup.position.set(MapLocations.RiceFields.x, 0, MapLocations.RiceFields.z);
    
    // Mud banks/boundaries
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            const fx = -12 + i * 12;
            const fz = -12 + j * 12;
            
            // Wet field ground
            const plot = new THREE.Mesh(new THREE.BoxGeometry(11, 0.1, 11), mudMat);
            plot.position.set(fx, 0.01, fz);
            plot.receiveShadow = true;
            fieldGroup.add(plot);

            const waterPatch = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.12, 10.4), waterMat);
            waterPatch.position.set(fx, 0.02, fz);
            waterPatch.receiveShadow = true;
            fieldGroup.add(waterPatch);

            // Rice sprouts (procedural voxel clusters)
            const cropGeo = new THREE.BoxGeometry(0.15, 0.6, 0.15);
            const cropMat = new THREE.MeshStandardMaterial({ color: 0x9ccc65, roughness: 0.9 }); // young rice
            
            for (let c = 0; c < 16; c++) {
                const rice = new THREE.Mesh(cropGeo, cropMat);
                const rx = fx - 4 + (c % 4) * 2.6 + Math.random()*0.2;
                const rz = fz - 4 + Math.floor(c / 4) * 2.6 + Math.random()*0.2;
                rice.position.set(rx, 0.3, rz);
                fieldGroup.add(rice);
            }
        }
    }
    scene.add(fieldGroup);

    // Save interactive rice plot for farming mission
    const riceHarvestCollider = new THREE.Box3(
        new THREE.Vector3(MapLocations.RiceFields.x - 18, 0, MapLocations.RiceFields.z - 18),
        new THREE.Vector3(MapLocations.RiceFields.x + 18, 4, MapLocations.RiceFields.z + 18)
    );
    colliders.push({
        box: riceHarvestCollider,
        type: 'rice_field',
        onInteract: () => {
            if (GameState.activeMissionIndex === 3 && !GameState.missionCompletedToday) {
                GameState.harvestProgress++;
                SoundEngine.playAction();
                spawnInteractionSparkle({ x: Entities[GameState.activeCharacter].mesh.position.x, y: 1.5, z: Entities[GameState.activeCharacter].mesh.position.z });
                showDialogue("Azka", "Woohoo! The rice is ready for harvest. Dad is going to be happy!");
                checkMissions();
            } else {
                showDialogue("System", "Farming field is quiet today. Come back when you have a Rice Farming mission!");
            }
        }
    });

    // River - Flowing through the village (Z: 45 to 55)
    const riverGeo = new THREE.BoxGeometry(160, 0.15, 12);
    const river = new THREE.Mesh(riverGeo, waterMat);
    river.position.set(0, 0.05, MapLocations.RiverBridge.z);
    river.receiveShadow = true;
    scene.add(river);

    // River colliders (Except bridge area!)
    const riverColLeft = new THREE.Box3(
        new THREE.Vector3(-80, 0, MapLocations.RiverBridge.z - 6),
        new THREE.Vector3(-4, 2, MapLocations.RiverBridge.z + 6)
    );
    const riverColRight = new THREE.Box3(
        new THREE.Vector3(4, 0, MapLocations.RiverBridge.z - 6),
        new THREE.Vector3(80, 2, MapLocations.RiverBridge.z + 6)
    );
    colliders.push({ box: riverColLeft, onInteract: () => {} });
    colliders.push({ box: riverColRight, onInteract: () => {} });

    // Bridge over River (X: -4 to 4, Z: 44 to 56)
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.9 });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(8, 0.5, 14), bridgeMat);
    bridge.position.set(MapLocations.RiverBridge.x, 0.35, MapLocations.RiverBridge.z);
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    scene.add(bridge);

    // Bridge handrails
    const railMat = new THREE.MeshStandardMaterial({ color: 0x5d4037 });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, 14), railMat); railL.position.set(-3.8, 1, 0);
    const railR = railL.clone(); railR.position.x = 3.8;
    bridge.add(railL);
    bridge.add(railR);

    // Main Village House (Wasan family home)
    const familyHouse = createHouse();
    familyHouse.position.set(MapLocations.House.x, 0, MapLocations.House.z);
    scene.add(familyHouse);

    // Water Well/Pump next to Garden (Garden helper spot)
    const wellGroup = new THREE.Group();
    wellGroup.position.set(MapLocations.Garden.x, 0, MapLocations.Garden.z);
    
    // Water tube well
    const wellTube = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.8), new THREE.MeshStandardMaterial({ color: 0xb0bec5 }));
    wellTube.position.y = 0.4;
    wellTube.castShadow = true;
    wellGroup.add(wellTube);

    // Handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.6), railMat);
    handle.position.set(0, 1.0, 0);
    wellGroup.add(handle);
    scene.add(wellGroup);

    // Well Collider & Interaction (Water pump)
    const wellCollider = new THREE.Box3(
        new THREE.Vector3(MapLocations.Garden.x - 2, 0, MapLocations.Garden.z - 2),
        new THREE.Vector3(MapLocations.Garden.x + 2, 3, MapLocations.Garden.z + 2)
    );
    colliders.push({
        box: wellCollider,
        type: 'garden_well',
        onInteract: () => {
            if (GameState.activeMissionIndex === 0 && !GameState.missionCompletedToday) {
                GameState.wateringProgress++;
                SoundEngine.playWaterSplash();
                spawnInteractionSparkle({ x: MapLocations.Garden.x, y: 0.8, z: MapLocations.Garden.z });
                showDialogue("Azka", "Pumping fresh water! Let's pour it onto Mother's special flowers. Done " + GameState.wateringProgress + "/3.");
                checkMissions();
            } else {
                SoundEngine.playWaterSplash();
                showDialogue("System", "Sploosh! Fresh crystal-clear spring water!");
            }
        }
    });

    // Fishing Pond (Pond + Dock)
    const pondGroup = new THREE.Group();
    pondGroup.position.set(MapLocations.FishingPond.x, 0, MapLocations.FishingPond.z);
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 0.1, 16), waterMat);
    pond.position.y = 0.01;
    pondGroup.add(pond);

    const dock = new THREE.Mesh(new THREE.BoxGeometry(2, 0.3, 5), bridgeMat);
    dock.position.set(0, 0.15, 6);
    dock.castShadow = true;
    pondGroup.add(dock);
    scene.add(pondGroup);

    const pondCollider = new THREE.Box3(
        new THREE.Vector3(MapLocations.FishingPond.x - 9, 0, MapLocations.FishingPond.z - 9),
        new THREE.Vector3(MapLocations.FishingPond.x + 9, 2, MapLocations.FishingPond.z + 9)
    );
    colliders.push({
        box: pondCollider,
        type: 'pond',
        onInteract: () => {
            SoundEngine.playWaterSplash();
            GameState.coins += 5;
            GameState.xp += 10;
            updateHUD();
            spawnInteractionSparkle({ x: Entities[GameState.activeCharacter].mesh.position.x, y: 1.2, z: Entities[GameState.activeCharacter].mesh.position.z });
            showDialogue(GameState.activeCharacter, "Got a big golden tilapia fish! Sold it at the market for 5 coins.");
        }
    });

    // Playground (Soccer goal + soccer ball)
    const playgroundGroup = new THREE.Group();
    playgroundGroup.position.set(MapLocations.Playground.x, 0, MapLocations.Playground.z);

    // Swings / Slide stylized
    const swingFrame = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.0, 4.0), new THREE.MeshStandardMaterial({ color: 0xffeb3b }));
    swingFrame.position.set(-4, 1.5, 0);
    playgroundGroup.add(swingFrame);

    // Goal Post (Football yard)
    const goalPost = new THREE.Group();
    goalPost.position.set(0, 0, -10);
    const postUpL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    postUpL.position.set(-3, 1.1, 0);
    const postUpR = postUpL.clone(); postUpR.position.x = 3;
    const postBar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.2, 0.2), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    postBar.position.set(0, 2.2, 0);
    goalPost.add(postUpL); goalPost.add(postUpR); goalPost.add(postBar);
    playgroundGroup.add(goalPost);

    // Football (Procedural cube sphere)
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const ball = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), ballMat);
    ball.position.set(0, 0.2, -5);
    ball.castShadow = true;
    playgroundGroup.add(ball);
    Entities.Football = { mesh: ball, startX: MapLocations.Playground.x, startZ: MapLocations.Playground.z - 5 };

    scene.add(playgroundGroup);

    // Ball collider/interaction
    const ballCollider = new THREE.Box3(
        new THREE.Vector3(MapLocations.Playground.x - 3, 0, MapLocations.Playground.z - 8),
        new THREE.Vector3(MapLocations.Playground.x + 3, 2, MapLocations.Playground.z - 2)
    );
    colliders.push({
        box: ballCollider,
        type: 'football',
        onInteract: () => {
            GameState.footballKicks++;
            SoundEngine.playFootballKick();
            // Displace ball randomly in goal direction
            Entities.Football.mesh.position.z -= 1.5 + Math.random()*2;
            Entities.Football.mesh.position.x += Math.random() * 1.0 - 0.5;
            
            // Limit bounds
            if (Entities.Football.mesh.position.z < -12) {
                Entities.Football.mesh.position.set(0, 0.2, -5); // Reset
                showDialogue("Goal!", "Azka scores! Goooooal! Kicked: " + GameState.footballKicks + "/5");
            } else {
                showDialogue(GameState.activeCharacter, "Kicked! Sibling, did you see that curveball? Kicks: " + GameState.footballKicks + "/5");
            }
            checkMissions();
        }
    });

    // Mosque
    const mosque = createMosque();
    mosque.position.set(MapLocations.Mosque.x, 0, MapLocations.Mosque.z);
    scene.add(mosque);

    // School
    const school = createSchool();
    school.position.set(MapLocations.School.x, 0, MapLocations.School.z);
    scene.add(school);

    // Market
    const market = createMarket();
    market.position.set(MapLocations.Market.x, 0, MapLocations.Market.z);
    scene.add(market);

    // Market Stall Collider interaction
    const marketCollider = new THREE.Box3(
        new THREE.Vector3(MapLocations.Market.x - 8, 0, MapLocations.Market.z - 8),
        new THREE.Vector3(MapLocations.Market.x + 8, 4, MapLocations.Market.z + 8)
    );
    colliders.push({
        box: marketCollider,
        type: 'market_stall',
        onInteract: () => {
            if (GameState.activeMissionIndex === 4 && !GameState.missionCompletedToday) {
                if (GameState.coins >= 5) {
                    GameState.coins -= 5;
                    GameState.groceriesBought = true;
                    SoundEngine.playAction();
                    updateHUD();
                    showDialogue("Shopkeeper", "Here are the spicy curry ingredients. Thank you, Azka!");
                    checkMissions();
                } else {
                    showDialogue("Shopkeeper", "You need at least 5 coins to buy these fresh village spices!");
                }
            } else {
                showDialogue("Shopkeeper", "Welcome to the market! Fresh vegetables, fish, and fruits daily!");
            }
        }
    });

    // Village Roads & Decorative Fences / Trees
    for (let i = 0; i < 40; i++) {
        // Pine trees
        const tree1 = createTree('pine');
        const tx = Math.random() * 130 - 65;
        const tz = Math.random() * 130 - 65;
        
        // Ensure not on buildings/pond
        if (Math.abs(tx) > 12 && Math.abs(tz) > 12 && Math.abs(tz - MapLocations.RiverBridge.z) > 10) {
            tree1.position.set(tx, 0, tz);
            scene.add(tree1);
            
            // Collider
            const collMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 1), new THREE.MeshBasicMaterial({ visible: false }));
            collMesh.position.set(tx, 1, tz);
            scene.add(collMesh);
            colliders.push({ box: new THREE.Box3().setFromObject(collMesh), onInteract: () => {} });
        }
    }
}

// Sparkle particle effect for actions
function spawnInteractionSparkle(pos) {
    const sparkleGroup = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffeb3b });
    const geo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    
    for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(
            (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.5) * 0.8
        );
        sparkleGroup.add(m);
    }
    
    sparkleGroup.position.set(pos.x, pos.y, pos.z);
    scene.add(sparkleGroup);
    
    // Animate outwards and disappear
    let timer = 0;
    const animate = () => {
        timer += 0.05;
        sparkleGroup.scale.addScalar(0.04);
        sparkleGroup.position.y += 0.02;
        if (timer < 1.0) {
            requestAnimationFrame(animate);
        } else {
            scene.remove(sparkleGroup);
        }
    };
    animate();
}

// --- ENTITIES & NPC AI INJECTION ---
function spawnEntities() {
    // 1. Azka (Active default)
    Entities.Azka = {
        mesh: createCharacterMesh({ body: 0x1e88e5, limbs: 0xffcc80, head: 0xffe0b2, hair: 0x212121 }),
        pos: { x: -2, z: 2 },
        targetPos: null,
        animType: 'idle',
        speed: 4,
        isNPC: false
    };
    Entities.Azka.mesh.position.set(-2, 0, 2);
    scene.add(Entities.Azka.mesh);

    // 2. Zaki (Active secondary)
    Entities.Zaki = {
        mesh: createCharacterMesh({ body: 0xe53935, limbs: 0xffcc80, head: 0xffe0b2, hair: 0x3e2723 }),
        pos: { x: 2, z: 2 },
        targetPos: null,
        animType: 'idle',
        speed: 3.5,
        isNPC: true // initially NPC
    };
    Entities.Zaki.mesh.position.set(2, 0, 2);
    scene.add(Entities.Zaki.mesh);

    // 3. Wasan (Father)
    Entities.Wasan = {
        mesh: createCharacterMesh({ body: 0x43a047, limbs: 0x4caf50, head: 0xffcc80, hair: 0x111111 }),
        pos: { x: 0, z: -3 },
        targetPos: null,
        animType: 'idle',
        speed: 3,
        isNPC: true
    };
    Entities.Wasan.mesh.position.set(0, 0, -3);
    scene.add(Entities.Wasan.mesh);

    // 4. Jijah (Mother)
    Entities.Jijah = {
        mesh: createCharacterMesh({ body: 0xe91e63, limbs: 0xffd54f, head: 0xffcc80, hijab: 0xc51162 }),
        pos: { x: -2, z: -2 },
        targetPos: null,
        animType: 'idle',
        speed: 3,
        isNPC: true
    };
    Entities.Jijah.mesh.position.set(-2, 0, -2);
    scene.add(Entities.Jijah.mesh);

    // Animal Spawns
    Entities.Animals = [];
    
    // Chickens
    for (let i = 0; i < 4; i++) {
        const chick = createAnimal('chicken');
        chick.position.set(Math.random()*15 - 7.5, 0, Math.random()*15 - 7.5);
        scene.add(chick);
        Entities.Animals.push({ mesh: chick, type: 'chicken', speed: 0.8, timer: Math.random()*4 });
    }

    // Goats
    for (let i = 0; i < 2; i++) {
        const goat = createAnimal('goat');
        goat.position.set(MapLocations.RiceFields.x + Math.random()*10 - 5, 0, MapLocations.RiceFields.z - 15 + Math.random()*5);
        scene.add(goat);
        Entities.Animals.push({ mesh: goat, type: 'goat', speed: 1.2, timer: Math.random()*4 });
    }

    // Cats
    const kitty = createAnimal('cat');
    kitty.position.set(-1, 0, 4);
    scene.add(kitty);
    Entities.Animals.push({ mesh: kitty, type: 'cat', speed: 1.5, timer: 0 });
}

// --- CONTROLLER INPUTS HANDLERS ---
const keys = { w: false, a: false, s: false, d: false, Shift: false, Space: false };

function onKeyDown(e) {
    if (GameState.isDialogueActive) return;
    const k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') keys.w = true;
    if (k === 'a' || e.key === 'ArrowLeft') keys.a = true;
    if (k === 's' || e.key === 'ArrowDown') keys.s = true;
    if (k === 'd' || e.key === 'ArrowRight') keys.d = true;
    if (e.key === 'Shift') keys.Shift = true;
    if (e.key === ' ') {
        e.preventDefault();
        triggerJump();
    }
    if (k === 'e') {
        triggerAction();
    }
}

function onKeyUp(e) {
    const k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') keys.w = false;
    if (k === 'a' || e.key === 'ArrowLeft') keys.a = false;
    if (k === 's' || e.key === 'ArrowDown') keys.s = false;
    if (k === 'd' || e.key === 'ArrowRight') keys.d = false;
    if (e.key === 'Shift') keys.Shift = false;
}

// Jump executor
function triggerJump() {
    const active = Entities[GameState.activeCharacter];
    if (active && active.mesh.position.y <= 0.05) {
        active.mesh.position.y = 0.1; // initiate jump
        active.velocityY = 5.0; // upwards impulse
        SoundEngine.playTone(150, 'sine', 0.2, 0.08);
    }
}

// --- INTERACTION COGNITION SYSTEM ---
function triggerAction() {
    if (GameState.isDialogueActive) {
        advanceDialogue();
        return;
    }

    const activeChar = Entities[GameState.activeCharacter];
    const playerPos = activeChar.mesh.position;

    // 1. Check proximity to Sibling Character (for manual switching dialogue / follow toggling)
    const otherCharName = GameState.activeCharacter === 'Azka' ? 'Zaki' : 'Azka';
    const otherChar = Entities[otherCharName];
    if (getDistance(playerPos, otherChar.mesh.position) < 2.5) {
        SoundEngine.playAction();
        if (GameState.activeCharacter === 'Azka') {
            isZakiFollowing = !isZakiFollowing;
            if (isZakiFollowing) {
                showDialogue("Zaki", "Yay, big brother! I am following you now! Double-tap me anytime to take full control.");
            } else {
                showDialogue("Zaki", "Okay, I will stay here and play!");
            }
        } else {
            showDialogue("Azka", "Stay close Zaki, safety first!");
        }
        return;
    }

    // 2. Check proximity to Parents (Wasan/Jijah)
    for (let name of ['Wasan', 'Jijah']) {
        const parent = Entities[name];
        if (getDistance(playerPos, parent.mesh.position) < 2.8) {
            SoundEngine.playAction();
            GameState.relations[name.toLowerCase()] = Math.min(100, GameState.relations[name.toLowerCase()] + 5);
            updateHUD();

            const index = Math.floor(Math.random() * DialogueDB[name].normal.length);
            let speech = DialogueDB[name].normal[index];
            if (GameState.relations[name.toLowerCase()] > 70) {
                speech = DialogueDB[name].happy[Math.floor(Math.random() * DialogueDB[name].happy.length)];
            }
            showDialogue(name, speech);
            return;
        }
    }

    // 3. Check proximity to interactive triggers in colliders list (well, fields, market, etc.)
    let triggered = false;
    colliders.forEach(c => {
        if (c.type && c.box.containsPoint(playerPos)) {
            c.onInteract();
            triggered = true;
        }
    });

    if (!triggered) {
        // Just pet animal if close
        Entities.Animals.forEach(anim => {
            if (getDistance(playerPos, anim.mesh.position) < 2.0) {
                SoundEngine.playAction();
                if (anim.type === 'chicken') SoundEngine.playTone(350, 'sawtooth', 0.1, 0.05);
                if (anim.type === 'goat') SoundEngine.playAnimalBleat();
                if (anim.type === 'cat') SoundEngine.playTone(600, 'sine', 0.15, 0.04);
                spawnInteractionSparkle(anim.mesh.position);
                showDialogue("Petting", "Petting the cute " + anim.type + "! It looks very happy.");
                triggered = true;
            }
        });
    }
}

// Double click switcher (scene interaction)
function onSceneDoubleClick(e) {
    const mouse = new THREE.Vector2();
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    const otherCharName = GameState.activeCharacter === 'Azka' ? 'Zaki' : 'Azka';
    const otherChar = Entities[otherCharName];
    
    const intersects = raycaster.intersectObject(otherChar.mesh, true);
    if (intersects.length > 0) {
        switchCharacter();
    }
}

function switchCharacter() {
    const from = GameState.activeCharacter;
    const to = from === 'Azka' ? 'Zaki' : 'Azka';

    // Fade effect
    const fade = document.getElementById('screen-fade');
    fade.style.opacity = 1;
    
    SoundEngine.playAction();
    
    setTimeout(() => {
        GameState.activeCharacter = to;
        Entities[from].isNPC = true;
        Entities[to].isNPC = false;
        
        // Update HUD display
        document.getElementById('char-name').innerText = to;
        const portrait = document.getElementById('char-portrait');
        portrait.className = to.toLowerCase() + '-portrait';
        
        updateHUD();
        
        fade.style.opacity = 0;
        showDialogue("System", "Player switched to " + to + "!");
    }, 400);
}

// --- MOBILE INTERACTION & JOYSTICK LOGIC ---
const joystickContainer = document.getElementById('joystick-container');
const joystickKnob = document.getElementById('joystick-knob');

function onJoystickStart(clientX, clientY) {
    joystickActive = true;
    const rect = joystickContainer.getBoundingClientRect();
    joystickStart = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
    };
    onJoystickMove(clientX, clientY);
}

function onJoystickMove(clientX, clientY) {
    if (!joystickActive) return;

    let dx = clientX - joystickStart.x;
    let dy = clientY - joystickStart.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxRadius = 40; // max px joystick move

    if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
    }

    joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;

    // Normalize coordinates -1 to 1
    joystickCur = {
        x: dx / maxRadius,
        y: dy / maxRadius
    };
}

function onJoystickEnd() {
    joystickActive = false;
    joystickKnob.style.transform = 'translate(-50%, -50%)';
    joystickCur = { x: 0, y: 0 };
}

// Touch Event Listeners for Game Screen Camera Rotations
function onMouseDown(e) {
    if (e.target.closest('#mobile-controls') || e.target.closest('.overlay') || e.target.closest('.modal-overlay')) return;
    isDraggingCamera = true;
    previousTouchX = e.clientX;
    previousTouchY = e.clientY;
}

function onMouseMove(e) {
    if (!isDraggingCamera) return;
    const deltaX = e.clientX - previousTouchX;
    const deltaY = e.clientY - previousTouchY;
    
    cameraYaw -= deltaX * 0.4;
    cameraPitch += deltaY * 0.4;
    cameraPitch = Math.max(10, Math.min(80, cameraPitch)); // clamp

    previousTouchX = e.clientX;
    previousTouchY = e.clientY;
}

function onMouseUp() {
    isDraggingCamera = false;
}

function onTouchStart(e) {
    const touch = e.touches[0];
    
    // Check if touch is inside Joystick area
    const joystickZone = document.querySelector('.joystick-zone');
    const joystickRect = joystickZone.getBoundingClientRect();
    if (touch.clientX >= joystickRect.left && touch.clientX <= joystickRect.right &&
        touch.clientY >= joystickRect.top && touch.clientY <= joystickRect.bottom) {
        onJoystickStart(touch.clientX, touch.clientY);
    } else {
        // Dragging camera
        if (e.target.closest('#mobile-controls') || e.target.closest('.overlay') || e.target.closest('.modal-overlay')) return;
        isDraggingCamera = true;
        previousTouchX = touch.clientX;
        previousTouchY = touch.clientY;
    }
}

function onTouchMove(e) {
    const touch = e.touches[0];
    if (joystickActive) {
        e.preventDefault();
        onJoystickMove(touch.clientX, touch.clientY);
    } else if (isDraggingCamera) {
        const deltaX = touch.clientX - previousTouchX;
        const deltaY = touch.clientY - previousTouchY;
        
        cameraYaw -= deltaX * 0.5;
        cameraPitch += deltaY * 0.5;
        cameraPitch = Math.max(10, Math.min(80, cameraPitch));

        previousTouchX = touch.clientX;
        previousTouchY = touch.clientY;
    }
}

function onTouchEnd() {
    onJoystickEnd();
    isDraggingCamera = false;
}

function onMouseWheel(e) {
    cameraDistance += e.deltaY * 0.02;
    cameraDistance = Math.max(minCameraDistance, Math.min(maxCameraDistance, cameraDistance));
}

// --- DIALOGUE UI ENGINE ---
function showDialogue(speaker, text) {
    GameState.isDialogueActive = true;
    document.getElementById('dialogue-name').innerText = speaker;
    document.getElementById('dialogue-text').innerText = text;
    document.getElementById('dialogue-box').classList.remove('hidden');
    document.getElementById('interaction-prompt').classList.add('hidden');
}

function advanceDialogue() {
    GameState.isDialogueActive = false;
    document.getElementById('dialogue-box').classList.add('hidden');
}

// --- WORLD TIME LOOP & SCHEDULING SYSTEM ---
function updateWorldTime(dt) {
    GameState.timeAccumulator += dt * 3.0; // 1 real sec = 3 game minutes
    if (GameState.timeAccumulator >= 1.0) {
        GameState.timeMinute += Math.floor(GameState.timeAccumulator);
        GameState.timeAccumulator %= 1.0;
        
        if (GameState.timeMinute >= 60) {
            GameState.timeHour += Math.floor(GameState.timeMinute / 60);
            GameState.timeMinute %= 60;
            
            if (GameState.timeHour >= 24) {
                GameState.timeHour = 0;
                newDayReset();
            }
        }
        updateTimeHUD();
    }
}

function updateTimeHUD() {
    const h = GameState.timeHour.toString().padStart(2, '0');
    const m = GameState.timeMinute.toString().padStart(2, '0');
    document.getElementById('world-time').innerText = `${h}:${m}`;
}

// Resets metrics for a new day
function newDayReset() {
    GameState.day++;
    GameState.missionCompletedToday = false;
    GameState.wateringProgress = 0;
    GameState.harvestProgress = 0;
    GameState.footballKicks = 0;
    GameState.groceriesBought = false;
    
    // Rotate mission
    GameState.activeMissionIndex = (GameState.activeMissionIndex + 1) % Missions.length;
    
    // Choose weather randomly
    const weathers = ['Sunny', 'Cloudy', 'Rain', 'Fog'];
    GameState.weather = weathers[Math.floor(Math.random() * weathers.length)];
    
    document.getElementById('world-day').innerText = `Day ${GameState.day}`;
    updateWeatherState();
    updateHUD();
    saveGame();
}

function updateWeatherState() {
    let wEmoji = '☀️';
    if (GameState.weather === 'Cloudy') {
        wEmoji = '☁️';
        scene.fog.color.setHex(0xb0bec5);
        renderer.setClearColor(0xb0bec5);
        sunLight.intensity = 0.4;
    } else if (GameState.weather === 'Rain') {
        wEmoji = '🌧️';
        scene.fog.color.setHex(0x78909c);
        renderer.setClearColor(0x78909c);
        sunLight.intensity = 0.2;
        initRain();
    } else if (GameState.weather === 'Fog') {
        wEmoji = '🌫️';
        scene.fog.color.setHex(0xcfd8dc);
        scene.fog.density = 0.045; // thick fog
        renderer.setClearColor(0xcfd8dc);
        sunLight.intensity = 0.3;
    } else { // Sunny
        scene.fog.color.setHex(0xb2dfdb);
        scene.fog.density = 0.012;
        renderer.setClearColor(0xb2dfdb);
        sunLight.intensity = 0.8;
        if (rainParticles) scene.remove(rainParticles);
    }
    document.getElementById('world-weather').innerText = `${wEmoji} ${GameState.weather}`;
}

function initRain() {
    if (rainParticles) scene.remove(rainParticles);
    
    const count = 1000;
    const geo = new THREE.BufferGeometry();
    const positions = [];
    
    for (let i = 0; i < count; i++) {
        positions.push(
            Math.random() * 80 - 40,
            Math.random() * 30 + 5,
            Math.random() * 80 - 40
        );
    }
    
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xe0f7fa, size: 0.15, transparent: true, opacity: 0.6 });
    rainParticles = new THREE.Points(geo, mat);
    scene.add(rainParticles);
}

function animateRain() {
    if (!rainParticles || GameState.weather !== 'Rain') return;
    const pos = rainParticles.geometry.attributes.position.array;
    for (let i = 1; i < pos.length; i += 3) {
        pos[i] -= 0.6; // Rain speed down
        if (pos[i] < 0) {
            pos[i] = Math.random() * 30 + 10; // Reset height
        }
    }
    rainParticles.geometry.attributes.position.needsUpdate = true;
}

// --- NPC AI SCHEDULE EXECUTION ---
function executeNPCSchedules() {
    const hour = GameState.timeHour;
    
    // Wasan Schedule
    // 06:00 Wake up, 07:00 Breakfast, 08:00 Work (Fields), 17:00 Go Home, 22:00 Sleep
    if (Entities.Wasan.isNPC) {
        if (hour >= 22 || hour < 6) {
            Entities.Wasan.targetPos = { x: -1, z: -1 }; // Bed
        } else if (hour >= 8 && hour < 17) {
            Entities.Wasan.targetPos = { x: MapLocations.RiceFields.x - 5, z: MapLocations.RiceFields.z - 5 }; // Rice farming
        } else {
            Entities.Wasan.targetPos = { x: 0, z: -3 }; // Relax at home
        }
    }

    // Jijah Schedule
    // 06:00 Cook, 08:00 Clean House, 11:00 Water Plants (Garden), 16:00 Market, 22:00 Sleep
    if (Entities.Jijah.isNPC) {
        if (hour >= 22 || hour < 6) {
            Entities.Jijah.targetPos = { x: -2, z: -1 }; // Bed
        } else if (hour >= 11 && hour < 13) {
            Entities.Jijah.targetPos = { x: MapLocations.Garden.x, z: MapLocations.Garden.z }; // Garden patch
        } else if (hour >= 16 && hour < 18) {
            Entities.Jijah.targetPos = { x: MapLocations.Market.x, z: MapLocations.Market.z }; // Market
        } else {
            Entities.Jijah.targetPos = { x: -2, z: -2 }; // Living room
        }
    }

    // Sibling Follow / NPC Schedule
    const siblingName = GameState.activeCharacter === 'Azka' ? 'Zaki' : 'Azka';
    const sibling = Entities[siblingName];
    if (sibling.isNPC) {
        if (isZakiFollowing && GameState.activeCharacter === 'Azka') {
            sibling.targetPos = {
                x: Entities.Azka.mesh.position.x - Math.sin(Entities.Azka.mesh.rotation.y)*2,
                z: Entities.Azka.mesh.position.z - Math.cos(Entities.Azka.mesh.rotation.y)*2
            };
        } else {
            // Standard sibling routine (e.g. school at 08:00 to 13:00)
            if (hour >= 8 && hour < 13) {
                sibling.targetPos = { x: MapLocations.School.x, z: MapLocations.School.z };
            } else if (hour >= 13 && hour < 17) {
                sibling.targetPos = { x: MapLocations.Playground.x, z: MapLocations.Playground.z }; // Playground
            } else if (hour >= 21 || hour < 6) {
                sibling.targetPos = { x: 1, z: -1 }; // Bed
            } else {
                sibling.targetPos = { x: 2, z: 2 }; // Home yard
            }
        }
    }
}

// Update NPC translation and obstacle avoidance
function updateNPCs(dt) {
    for (let name in Entities) {
        const ent = Entities[name];
        if (!ent || ent.isNPC === false || name === 'Football' || name === 'Animals') continue;
        
        if (ent.targetPos) {
            const pos = ent.mesh.position;
            const dx = ent.targetPos.x - pos.x;
            const dz = ent.targetPos.z - pos.z;
            const dist = Math.sqrt(dx * dx + dz * dz);
            
            if (dist > 1.2) {
                ent.animType = 'walk';
                // Direction
                const angle = Math.atan2(dx, dz);
                ent.mesh.rotation.y = angle;
                
                // Translate
                const step = ent.speed * dt;
                const nextX = pos.x + Math.sin(angle) * step;
                const nextZ = pos.z + Math.cos(angle) * step;
                
                // Obstacle Collision Avoidance
                let collided = false;
                const tempBox = new THREE.Box3(
                    new THREE.Vector3(nextX - 0.4, 0, nextZ - 0.4),
                    new THREE.Vector3(nextX + 0.4, 2, nextZ + 0.4)
                );
                
                colliders.forEach(c => {
                    if (c.box.intersectsBox(tempBox)) {
                        collided = true;
                    }
                });
                
                if (!collided) {
                    pos.x = nextX;
                    pos.z = nextZ;
                } else {
                    // Try side routing
                    ent.mesh.rotation.y += Math.PI / 4;
                }
                
                animateCharacterLimbWalk(ent, dt, 1.2);
            } else {
                ent.animType = 'idle';
                resetCharacterLimbs(ent);
            }
        }
    }

    // Animals Wandering
    Entities.Animals.forEach(anim => {
        anim.timer += dt;
        if (anim.timer > 3.0) {
            anim.timer = 0;
            anim.wandering = Math.random() > 0.4;
            anim.angle = Math.random() * Math.PI * 2;
        }

        if (anim.wandering) {
            const step = anim.speed * dt;
            anim.mesh.rotation.y = anim.angle;
            
            const nextX = anim.mesh.position.x + Math.sin(anim.angle) * step;
            const nextZ = anim.mesh.position.z + Math.cos(anim.angle) * step;
            
            // Limit bounds
            if (Math.abs(nextX) < 70 && Math.abs(nextZ) < 70) {
                anim.mesh.position.x = nextX;
                anim.mesh.position.z = nextZ;
                
                // Soft leg wiggle
                const t = clock.getElapsedTime() * 10;
                anim.mesh.position.y = 0.05 + Math.abs(Math.sin(t)) * 0.1;
            }
        } else {
            anim.mesh.position.y = 0;
        }
    });
}

// Character limb rotation loops
function animateCharacterLimbWalk(ent, dt, speedMultiplier) {
    const data = ent.mesh.userData;
    data.animTime += dt * 8 * speedMultiplier;
    
    data.legL.rotation.x = Math.sin(data.animTime) * 0.6;
    data.legR.rotation.x = -Math.sin(data.animTime) * 0.6;
    data.armL.rotation.x = -Math.sin(data.animTime) * 0.5;
    data.armR.rotation.x = Math.sin(data.animTime) * 0.5;
}

function resetCharacterLimbs(ent) {
    const data = ent.mesh.userData;
    data.legL.rotation.x = 0;
    data.legR.rotation.x = 0;
    data.armL.rotation.x = 0;
    data.armR.rotation.x = 0;
}

// --- PLAYER PHYSICS & CONTROLS LOOP ---
function updatePlayer(dt) {
    const active = Entities[GameState.activeCharacter];
    if (!active) return;

    let moveX = 0;
    let moveZ = 0;

    // 1. Keyboard Inputs translation
    if (keys.w) moveZ = -1;
    if (keys.s) moveZ = 1;
    if (keys.a) moveX = -1;
    if (keys.d) moveX = 1;

    // 2. Mobile Joystick Overrides
    if (joystickActive) {
        moveX = joystickCur.x;
        moveZ = joystickCur.y;
    }

    const inputStrength = Math.sqrt(moveX * moveX + moveZ * moveZ);
    
    if (inputStrength > 0.15) {
        active.animType = keys.Shift || document.getElementById('btn-sprint').classList.contains('active') ? 'run' : 'walk';
        
        // Relational to camera heading
        const camAngle = cameraYaw * Math.PI / 180;
        const targetAngle = Math.atan2(moveX, moveZ) + camAngle;
        
        active.mesh.rotation.y = targetAngle;

        // Velocity calc
        const speed = active.animType === 'run' ? active.speed * 1.8 : active.speed;
        const step = speed * dt * Math.min(1.0, inputStrength);
        
        const nextX = active.mesh.position.x + Math.sin(targetAngle) * step;
        const nextZ = active.mesh.position.z + Math.cos(targetAngle) * step;

        // Collision Checks
        let collided = false;
        const playerSize = 0.5;
        const tempBox = new THREE.Box3(
            new THREE.Vector3(nextX - playerSize, active.mesh.position.y, nextZ - playerSize),
            new THREE.Vector3(nextX + playerSize, active.mesh.position.y + 1.8, nextZ + playerSize)
        );

        // Interaction Proximity Checks
        let closeToTrigger = null;
        let triggerName = "";

        colliders.forEach(c => {
            if (c.box.intersectsBox(tempBox)) {
                if (c.type) {
                    closeToTrigger = c;
                    triggerName = c.type;
                } else {
                    collided = true; // Block solid physics collider
                }
            }
        });

        if (!collided) {
            active.mesh.position.x = nextX;
            active.mesh.position.z = nextZ;
            
            // Sound Footstep sound effects
            if (active.mesh.position.y <= 0.05) {
                const triggerRate = active.animType === 'run' ? 0.25 : 0.45;
                if (!active.lastFootstepTime || clock.getElapsedTime() - active.lastFootstepTime > triggerRate) {
                    SoundEngine.playFootstep();
                    active.lastFootstepTime = clock.getElapsedTime();
                }
            }
        }

        // Action Prompter trigger Display
        if (closeToTrigger) {
            document.getElementById('prompt-action').innerText = triggerName.replace('_', ' ');
            document.getElementById('interaction-prompt').classList.remove('hidden');
        } else {
            document.getElementById('interaction-prompt').classList.add('hidden');
        }

        // Leg wiggles animation
        const animSpeed = active.animType === 'run' ? 2.0 : 1.0;
        animateCharacterLimbWalk(active, dt, animSpeed);

    } else {
        active.animType = 'idle';
        resetCharacterLimbs(active);
        document.getElementById('interaction-prompt').classList.add('hidden');
    }

    // Vertical Jump Arc Physics (gravity)
    if (active.mesh.position.y > 0.01) {
        if (!active.velocityY) active.velocityY = 0;
        active.velocityY -= 15.0 * dt; // Gravity pull down
        active.mesh.position.y += active.velocityY * dt;
        
        if (active.mesh.position.y <= 0) {
            active.mesh.position.y = 0;
            active.velocityY = 0;
        }
    }
}

// Distance helper
function getDistance(p1, p2) {
    const dx = p1.x - p2.x;
    const dz = p1.z - p2.z;
    return Math.sqrt(dx * dx + dz * dz);
}

// --- MISSION CHECKER ---
function checkMissions() {
    const activeMission = Missions[GameState.activeMissionIndex];
    if (!activeMission || GameState.missionCompletedToday) return;

    if (activeMission.check()) {
        GameState.missionCompletedToday = true;
        GameState.coins += activeMission.rewardCoins;
        GameState.xp += activeMission.rewardXP;
        
        SoundEngine.playQuestComplete();
        spawnInteractionSparkle(Entities[GameState.activeCharacter].mesh.position);
        updateHUD();

        showDialogue("CONGRATULATIONS!", `You successfully completed the Daily Mission: "${activeMission.title}"! Earned 🪙${activeMission.rewardCoins} and +${activeMission.rewardXP} XP!`);
        saveGame();
    }
}

// --- HUD RENDERING & REFRESH ---
function updateHUD() {
    document.getElementById('hud-coins').innerText = GameState.coins;
    document.getElementById('hud-xp').innerText = GameState.xp;
    
    // XP Bar fill width percentage
    const xpPercent = Math.min(100, (GameState.xp % 100));
    document.getElementById('xp-bar-fill').style.width = xpPercent + '%';

    // Daily Mission updates
    const activeMission = Missions[GameState.activeMissionIndex];
    if (GameState.missionCompletedToday) {
        document.getElementById('mission-desc').innerText = "All done today! Sleep to reset.";
    } else {
        document.getElementById('mission-desc').innerText = activeMission.desc;
    }

    // Heart levels fill
    document.getElementById('rel-wasan-fill').style.width = GameState.relations.wasan + '%';
    document.getElementById('rel-jijah-fill').style.width = GameState.relations.jijah + '%';
    document.getElementById('rel-sibling-fill').style.width = GameState.relations.sibling + '%';
}

// --- MINIMAP PAINTER ---
const minimapCanvas = document.getElementById('minimap-canvas');
let minimapCtx;

if (minimapCanvas) {
    minimapCtx = minimapCanvas.getContext('2d');
}

function drawMinimap() {
    if (!minimapCtx) return;
    
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    
    minimapCtx.clearRect(0, 0, w, h);
    
    // Center of map represents 0,0 in 3D world (spanning -80 to +80)
    const mapScale = w / 160; 
    const cx = w / 2;
    const cy = h / 2;

    // Draw river
    minimapCtx.fillStyle = '#4dd0e1';
    minimapCtx.fillRect(0, cy + MapLocations.RiverBridge.z * mapScale - 3, w, 6);

    // Draw bridge
    minimapCtx.fillStyle = '#795548';
    minimapCtx.fillRect(cx - 2, cy + MapLocations.RiverBridge.z * mapScale - 4, 4, 8);

    // Draw key structural hubs
    minimapCtx.fillStyle = '#e57373'; // House
    minimapCtx.beginPath();
    minimapCtx.arc(cx + MapLocations.House.x * mapScale, cy + MapLocations.House.z * mapScale, 4, 0, Math.PI*2);
    minimapCtx.fill();

    minimapCtx.fillStyle = '#2e7d32'; // Mosque
    minimapCtx.beginPath();
    minimapCtx.arc(cx + MapLocations.Mosque.x * mapScale, cy + MapLocations.Mosque.z * mapScale, 4, 0, Math.PI*2);
    minimapCtx.fill();

    minimapCtx.fillStyle = '#fbc02d'; // School
    minimapCtx.beginPath();
    minimapCtx.arc(cx + MapLocations.School.x * mapScale, cy + MapLocations.School.z * mapScale, 4, 0, Math.PI*2);
    minimapCtx.fill();

    minimapCtx.fillStyle = '#ff9800'; // Market
    minimapCtx.beginPath();
    minimapCtx.arc(cx + MapLocations.Market.x * mapScale, cy + MapLocations.Market.z * mapScale, 4, 0, Math.PI*2);
    minimapCtx.fill();

    // Draw Active Player Dot
    const active = Entities[GameState.activeCharacter];
    if (active) {
        const px = cx + active.mesh.position.x * mapScale;
        const pz = cy + active.mesh.position.z * mapScale;
        
        minimapCtx.fillStyle = GameState.activeCharacter === 'Azka' ? '#2196f3' : '#e91e63';
        minimapCtx.beginPath();
        minimapCtx.arc(px, pz, 5, 0, Math.PI*2);
        minimapCtx.fill();
        
        // Heading pointer
        const heading = active.mesh.rotation.y;
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.lineWidth = 2;
        minimapCtx.beginPath();
        minimapCtx.moveTo(px, pz);
        minimapCtx.lineTo(px + Math.sin(heading)*10, pz + Math.cos(heading)*10);
        minimapCtx.stroke();
    }
}

// --- LOCAL STORAGE PROGRESS SAVER ---
function saveGame() {
    const data = {
        coins: GameState.coins,
        xp: GameState.xp,
        day: GameState.day,
        timeHour: GameState.timeHour,
        timeMinute: GameState.timeMinute,
        activeMissionIndex: GameState.activeMissionIndex,
        missionCompletedToday: GameState.missionCompletedToday,
        relations: GameState.relations,
        weather: GameState.weather
    };
    localStorage.setItem('GWSM_SAVE_DATA', JSON.stringify(data));
}

function loadGame() {
    const dataStr = localStorage.getItem('GWSM_SAVE_DATA');
    if (dataStr) {
        try {
            const data = JSON.parse(dataStr);
            GameState.coins = data.coins || 10;
            GameState.xp = data.xp || 0;
            GameState.day = data.day || 1;
            GameState.timeHour = data.timeHour || 6;
            GameState.timeMinute = data.timeMinute || 0;
            GameState.activeMissionIndex = data.activeMissionIndex || 0;
            GameState.missionCompletedToday = data.missionCompletedToday || false;
            GameState.relations = data.relations || { wasan: 50, jijah: 50, sibling: 60 };
            GameState.weather = data.weather || 'Sunny';
            return true;
        } catch(e) {
            console.error("Failed to load save", e);
        }
    }
    return false;
}

// --- MAIN CONTROLS ENGINE ANIM LOOP ---
function update(dt) {
    updateWorldTime(dt);
    
    updatePlayer(dt);
    
    executeNPCSchedules();
    updateNPCs(dt);
    
    animateRain();
    
    // Orbital camera positioning following active player smoothly
    const active = Entities[GameState.activeCharacter];
    if (active) {
        const yawRad = cameraYaw * Math.PI / 180;
        const pitchRad = cameraPitch * Math.PI / 180;

        const targetX = active.mesh.position.x - Math.sin(yawRad) * Math.cos(pitchRad) * cameraDistance;
        const targetZ = active.mesh.position.z - Math.cos(yawRad) * Math.cos(pitchRad) * cameraDistance;
        const targetY = active.mesh.position.y + Math.sin(pitchRad) * cameraDistance + 1.0; // slightly above player

        // Lerp camera position for cinematic softness
        camera.position.x += (targetX - camera.position.x) * 0.1;
        camera.position.z += (targetZ - camera.position.z) * 0.1;
        camera.position.y += (targetY - camera.position.y) * 0.1;

        // Camera looks slightly above the player's pivot
        camera.lookAt(active.mesh.position.x, active.mesh.position.y + 0.8, active.mesh.position.z);
    }

    // Re-orient directional light/sun slightly to follow player and save shadow resolution
    sunLight.position.set(active.mesh.position.x + 30, 80, active.mesh.position.z + 40);

    drawMinimap();
}

function tick() {
    requestAnimationFrame(tick);
    
    const dt = Math.min(clock.getDelta(), 0.1); // Clamp dt to avoid frame jumps
    
    update(dt);
    
    renderer.render(scene, camera);
}

// --- EVENT HOOKS SYSTEM ---
document.getElementById('btn-new-game').addEventListener('click', () => {
    SoundEngine.init();
    SoundEngine.playAction();
    SoundEngine.startMusic();
    
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('game-hud').classList.remove('hidden');
    
    initEngine();
    createWorld();
    spawnEntities();
    updateWeatherState();
    updateHUD();
    
    tick();
    
    showDialogue("Mother", "Good morning Azka! Please check your Daily Mission at the top of the screen.");
});

// Check if continue save exists
if (localStorage.getItem('GWSM_SAVE_DATA')) {
    const btnCont = document.getElementById('btn-continue');
    btnCont.classList.remove('disabled');
    btnCont.addEventListener('click', () => {
        SoundEngine.init();
        SoundEngine.playAction();
        SoundEngine.startMusic();
        
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('game-hud').classList.remove('hidden');
        
        loadGame();
        initEngine();
        createWorld();
        spawnEntities();
        
        // Setup initial loaded position
        document.getElementById('world-day').innerText = `Day ${GameState.day}`;
        updateWeatherState();
        updateHUD();
        
        tick();
    });
}

document.getElementById('btn-settings').addEventListener('click', () => {
    SoundEngine.init();
    SoundEngine.playAction();
    document.getElementById('settings-modal').classList.remove('hidden');
});

document.getElementById('btn-settings-close').addEventListener('click', () => {
    GameState.settings.sound = document.getElementById('setting-sound').checked;
    GameState.settings.weather = document.getElementById('setting-weather').checked;
    GameState.settings.shadows = document.getElementById('setting-shadows').checked;
    
    if (GameState.settings.sound) {
        SoundEngine.init();
        SoundEngine.startMusic();
    } else {
        SoundEngine.stopMusic();
    }
    
    if (renderer) {
        renderer.shadowMap.enabled = GameState.settings.shadows;
    }
    
    document.getElementById('settings-modal').classList.add('hidden');
});

document.getElementById('btn-credits').addEventListener('click', () => {
    SoundEngine.init();
    SoundEngine.playAction();
    document.getElementById('credits-modal').classList.remove('hidden');
});

document.getElementById('btn-credits-close').addEventListener('click', () => {
    document.getElementById('credits-modal').classList.add('hidden');
});

// Action hooks
document.getElementById('btn-action').addEventListener('touchstart', (e) => {
    e.preventDefault();
    triggerAction();
});
document.getElementById('btn-action').addEventListener('click', () => {
    triggerAction();
});

document.getElementById('btn-jump').addEventListener('touchstart', (e) => {
    e.preventDefault();
    triggerJump();
});
document.getElementById('btn-jump').addEventListener('click', () => {
    triggerJump();
});

const sprintBtn = document.getElementById('btn-sprint');
sprintBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    sprintBtn.classList.toggle('active');
});
sprintBtn.addEventListener('click', () => {
    sprintBtn.classList.toggle('active');
});

// Dialogue box click skip
document.getElementById('dialogue-box').addEventListener('click', advanceDialogue);
