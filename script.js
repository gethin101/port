import * as THREE from "https://esm.sh/three@0.180.0";

import { OBJLoader } from
"https://esm.sh/three@0.180.0/examples/jsm/loaders/OBJLoader.js";

import { MTLLoader } from
"https://esm.sh/three@0.180.0/examples/jsm/loaders/MTLLoader.js";


// ==========================================
// PAGE RESET
// ==========================================

if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
}

window.scrollTo(0, 0);


// ==========================================
// SETTINGS
// ==========================================

const ZOOM_DURATION = 2200;
const FADE_DURATION = 800;
const TYPING_SPEED = 25;
const PORTFOLIO_DURATION = 1500;
const MIN_LOADING_DURATION = 1500;

const loadingStartTime = performance.now();


// ==========================================
// SCENE
// ==========================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x080808);


// ==========================================
// CAMERA
// ==========================================

const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.01,
    1000
);


// ==========================================
// SAVED CAMERA VIEWS
// ==========================================

const startView = {

    zoom: 0.75,

    rotation: {
        x: -72,
        y: 2,
        z: -5
    },

    position: new THREE.Vector3(
        3.04,
        1.09,
        5.47
    ),

    target: new THREE.Vector3(
        -1.11,
        -0.55,
        0.59
    )
};


const endView = {

    zoom: 3.4,

    rotation: {
        x: -71,
        y: -1,
        z: -4
    },

    position: new THREE.Vector3(
        -1.26,
        0.93,
        4.98
    ),

    target: new THREE.Vector3(
        0.08,
        0.25,
        -1.4
    )
};


// ==========================================
// RENDERER
// ==========================================

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(
    window.innerWidth,
    window.innerHeight
);

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

document.getElementById("scene").appendChild(
    renderer.domElement
);


// ==========================================
// LIGHTING
// ==========================================

scene.add(
    new THREE.AmbientLight(0xffffff, 1.5)
);

const directionalLight = new THREE.DirectionalLight(
    0xffffff,
    3
);

directionalLight.position.set(5, 10, 7);

scene.add(directionalLight);


const fillLight = new THREE.DirectionalLight(
    0x6699ff,
    1
);

fillLight.position.set(-5, 3, -5);

scene.add(fillLight);


// ==========================================
// LAPTOP GROUP
// ==========================================

const laptopGroup = new THREE.Group();

laptopGroup.position.x = 0.3;
laptopGroup.position.y = -0.3;

scene.add(laptopGroup);


// ==========================================
// ELEMENTS
// ==========================================

const hero = document.querySelector(".hero");

const terminal = document.getElementById("terminal");

const terminalText = document.getElementById("terminalText");

const introSection = document.querySelector(".intro-scroll");

const portfolio = document.querySelector(".portfolio");

const sceneElement = document.getElementById("scene");

const continuePrompt = document.getElementById(
    "continuePrompt"
);

const skipIntroButton = document.getElementById(
    "skipIntro"
);


// ==========================================
// STATE
// ==========================================

let state = "waiting";

let modelLoaded = false;
let introRequested = false;

let zoomAnimationId = null;
let scrollAnimationId = null;

const typingController = new AbortController();

const cameraTarget = new THREE.Vector3();


// ==========================================
// FEATURED MODEL LOADING SIGNAL
// ==========================================

// This flag means the featured viewers have
// permission to start loading.
//
// It does not necessarily mean the laptop
// itself has finished downloading.

window.laptopModelReady = false;


function startFeaturedModelLoading() {

    // Prevent duplicate events
    if (window.laptopModelReady) return;

    window.laptopModelReady = true;

    window.dispatchEvent(
        new Event("laptopModelLoaded")
    );

    console.log(
        "Featured 3D model loading requested."
    );
}


// ==========================================
// 3D LOADING SCREEN
// ==========================================

const loadingScreen = document.getElementById(
    "loadingScreen"
);

const loadingBar = document.getElementById(
    "loadingBar"
);

const loadingProgress = document.getElementById(
    "loadingProgress"
);

const loadingPercentage = document.getElementById(
    "loadingPercentage"
);

const loadingStatus = document.getElementById(
    "loadingStatus"
);


function showPreparing() {

    loadingBar.classList.add("indeterminate");

    loadingPercentage.textContent =
        "PREPARING ASSETS...";
}


function updateLoadingProgress(event) {

    if (!event.lengthComputable || event.total <= 0) {

        showPreparing();

        return;
    }

    loadingBar.classList.remove("indeterminate");

    loadingProgress.style.removeProperty(
        "transform"
    );

    const percent = Math.min(
        100,
        Math.max(
            0,
            (event.loaded / event.total) * 100
        )
    );

    loadingProgress.style.width = `${percent}%`;

    loadingPercentage.textContent =
        `MODEL DOWNLOAD: ${Math.floor(percent)}%`;
}


function finishLoading() {

    if (!loadingScreen.isConnected) return;

    const elapsed =
        performance.now() - loadingStartTime;

    const remaining = Math.max(
        0,
        MIN_LOADING_DURATION - elapsed
    );

    loadingBar.classList.remove("indeterminate");

    loadingProgress.style.width = "100%";

    loadingProgress.style.transform = "none";

    loadingStatus.textContent = "OBJECTS READY";

    loadingStatus.style.color = "#72ff9d";

    loadingPercentage.textContent = "100%";

    setTimeout(() => {

        if (!loadingScreen.isConnected) return;

        loadingScreen.classList.add("hidden");

        loadingScreen.addEventListener(
            "transitionend",
            () => loadingScreen.remove(),
            { once: true }
        );

    }, remaining + 150);
}


function loadingError() {

    loadingBar.classList.remove("indeterminate");

    loadingStatus.textContent =
        "FAILED TO LOAD 3D ENVIRONMENT";

    loadingStatus.style.color = "#ff5555";

    loadingPercentage.textContent =
        "PLEASE REFRESH OR SELECT SKIP INTRO";
}


showPreparing();


// ==========================================
// LOAD LAPTOP
// ==========================================

const mtlLoader = new MTLLoader();


mtlLoader.load(

    "./models/Laptop_model_v1.mtl",

    (materials) => {

        // Don't continue loading the intro
        // if the visitor has already skipped it.

        if (state === "portfolio") return;

        materials.preload();

        const objLoader = new OBJLoader();

        objLoader.setMaterials(materials);

        objLoader.load(

            "./models/Laptop_model_v1.obj",

            (laptop) => {

                if (state === "portfolio") return;

                // ==========================================
                // CENTRE AND SCALE LAPTOP
                // ==========================================

                const box = new THREE.Box3()
                    .setFromObject(laptop);

                const centre = box.getCenter(
                    new THREE.Vector3()
                );

                const size = box.getSize(
                    new THREE.Vector3()
                );

                const maxDimension = Math.max(
                    size.x,
                    size.y,
                    size.z
                );

                if (maxDimension > 0) {

                    const scale = 4 / maxDimension;

                    laptop.scale.setScalar(scale);

                    laptop.position.copy(centre)
                        .multiplyScalar(-scale);
                }

                // ==========================================
                // ADD LAPTOP TO SCENE
                // ==========================================

                laptopGroup.add(laptop);

                modelLoaded = true;

                // ==========================================
                // FINISH LAPTOP LOADING
                // ==========================================

                finishLoading();

                // ==========================================
                // START FEATURED MODELS IN BACKGROUND
                // ==========================================

                startFeaturedModelLoading();

                console.log(
                    "Laptop loaded successfully!"
                );

                // ==========================================
                // START INTRO IF REQUESTED
                // ==========================================

                if (
                    introRequested &&
                    state === "waiting"
                ) {

                    startIntro();
                }

            },

            (event) => {

                updateLoadingProgress(event);

            },

            (error) => {

                console.error(
                    "Laptop loading error:",
                    error
                );

                loadingError();

            }
        );
    },

    () => {

        showPreparing();

    },

    (error) => {

        console.error(
            "Material loading error:",
            error
        );

        loadingError();

    }
);


// ==========================================
// CURSOR
// ==========================================

const cursor = document.createElement("span");

cursor.className = "cursor";

cursor.textContent = "█";

terminalText.appendChild(cursor);


// ==========================================
// VISITOR INFORMATION
// ==========================================

function getVisitorInfo() {

    const userAgent = navigator.userAgent;

    let system = "UNKNOWN";

    if (
        userAgent.includes("iPhone") ||
        userAgent.includes("iPad")
    ) {

        system = "IOS";

    } else if (userAgent.includes("Android")) {

        system = "ANDROID";

    } else if (userAgent.includes("Windows")) {

        system = "WINDOWS";

    } else if (userAgent.includes("Mac OS")) {

        system = "MACOS";

    } else if (userAgent.includes("Linux")) {

        system = "LINUX";
    }

    let browser = "UNKNOWN";

    if (userAgent.includes("Edg/")) {

        browser = "MICROSOFT EDGE";

    } else if (userAgent.includes("Firefox/")) {

        browser = "FIREFOX";

    } else if (userAgent.includes("Chrome/")) {

        browser = "CHROME";

    } else if (userAgent.includes("Safari/")) {

        browser = "SAFARI";
    }

    const localTime = new Date()
        .toLocaleTimeString("en-GB");

    return {
        user: "GUEST",
        system,
        browser,
        localTime
    };
}


// ==========================================
// HELPERS
// ==========================================

function clamp(value, min, max) {

    return Math.min(
        Math.max(value, min),
        max
    );
}


function smoothstep(value) {

    const t = clamp(value, 0, 1);

    return t * t * (3 - 2 * t);
}


// ==========================================
// CANCELLABLE DELAY
// ==========================================

function pause(ms) {

    return new Promise((resolve, reject) => {

        if (typingController.signal.aborted) {

            reject(
                new DOMException(
                    "Cancelled",
                    "AbortError"
                )
            );

            return;
        }

        const timer = setTimeout(() => {

            typingController.signal.removeEventListener(
                "abort",
                cancel
            );

            resolve();

        }, ms);

        function cancel() {

            clearTimeout(timer);

            reject(
                new DOMException(
                    "Cancelled",
                    "AbortError"
                )
            );
        }

        typingController.signal.addEventListener(
            "abort",
            cancel,
            { once: true }
        );
    });
}


// ==========================================
// APPLY LAPTOP VIEW
// ==========================================

function applyView(progress) {

    const t = smoothstep(progress);

    laptopGroup.rotation.set(

        THREE.MathUtils.degToRad(
            THREE.MathUtils.lerp(
                startView.rotation.x,
                endView.rotation.x,
                t
            )
        ),

        THREE.MathUtils.degToRad(
            THREE.MathUtils.lerp(
                startView.rotation.y,
                endView.rotation.y,
                t
            )
        ),

        THREE.MathUtils.degToRad(
            THREE.MathUtils.lerp(
                startView.rotation.z,
                endView.rotation.z,
                t
            )
        )
    );

    camera.position.lerpVectors(
        startView.position,
        endView.position,
        t
    );

    cameraTarget.lerpVectors(
        startView.target,
        endView.target,
        t
    );

    camera.lookAt(cameraTarget);

    camera.zoom = THREE.MathUtils.lerp(
        startView.zoom,
        endView.zoom,
        t
    );

    camera.updateProjectionMatrix();

    hero.style.opacity = 1 - smoothstep(
        clamp(progress / 0.35, 0, 1)
    );
}


// ==========================================
// START INTRO
// ==========================================

function requestIntro() {

    if (state !== "waiting") return;

    if (!modelLoaded) {

        introRequested = true;

        return;
    }

    startIntro();
}


function startIntro() {

    if (state !== "waiting") return;

    state = "zooming";

    const startTime = performance.now();

    function zoomFrame(now) {

        if (state !== "zooming") return;

        const progress = clamp(
            (now - startTime) / ZOOM_DURATION,
            0,
            1
        );

        applyView(progress);

        if (progress < 1) {

            zoomAnimationId = requestAnimationFrame(
                zoomFrame
            );

        } else {

            applyView(1);

            startTerminalFade();
        }
    }

    zoomAnimationId = requestAnimationFrame(
        zoomFrame
    );
}


// ==========================================
// TERMINAL FADE
// ==========================================

function startTerminalFade() {

    if (state !== "zooming") return;

    state = "fading";

    terminal.style.visibility = "visible";

    terminal.style.opacity = "0";

    terminalText.textContent = "";

    terminalText.appendChild(cursor);

    requestAnimationFrame(() => {

        if (state !== "fading") return;

        requestAnimationFrame(() => {

            if (state !== "fading") return;

            terminal.style.opacity = "1";
        });
    });

    pause(FADE_DURATION + 100)

        .then(() => {

            if (state === "fading") {

                startTyping();
            }

        })

        .catch(() => {});
}


// ==========================================
// TERMINAL TYPING
// ==========================================

async function startTyping() {

    if (state !== "fading") return;

    state = "typing";

    terminalText.textContent = "";

    terminalText.appendChild(cursor);

    async function typeText(text) {

        for (const character of text) {

            if (typingController.signal.aborted) {
                return;
            }

            cursor.before(
                document.createTextNode(character)
            );

            await pause(TYPING_SPEED);
        }
    }

    try {

        // INITIALISATION

        await typeText(
            "> INITIALISING OPERATING SYSTEM...\n"
        );

        await pause(700);

        // CLIENT DETECTION

        await typeText(
            "\n> DETECTING CLIENT...\n\n"
        );

        const visitor = getVisitorInfo();

        await typeText(
            ` USER: ${visitor.user}\n`
        );

        await typeText(
            ` SYSTEM: ${visitor.system}\n`
        );

        await typeText(
            ` BROWSER: ${visitor.browser}\n`
        );

        await typeText(
            ` LOCAL TIME: ${visitor.localTime}\n`
        );

        await pause(300);

        await typeText(
            "\n> CLIENT DETECTED.\n"
        );

        await pause(300);

        await typeText(
            "\n> ESTABLISHING CONNECTION...\n"
        );

        await pause(300);

        await typeText(
            "\n> ACCESS GRANTED.\n"
        );

        await pause(1000);

        // LARGE WELCOME

        cursor.before(
            document.createTextNode("\n")
        );

        const welcome = document.createElement("span");

        welcome.className = "terminal-welcome";

        cursor.before(welcome);

        const welcomeText =
            "> WELCOME TO GETHIN'S PORTFOLIO";

        for (const character of welcomeText) {

            if (typingController.signal.aborted) {
                return;
            }

            welcome.textContent += character;

            await pause(TYPING_SPEED);
        }

        if (typingController.signal.aborted) return;

        state = "ready";

        continuePrompt?.classList.add("visible");

    } catch (error) {

        if (error.name !== "AbortError") {

            console.error(
                "Typing error:",
                error
            );
        }
    }
}


// ==========================================
// LOOPING PORTFOLIO HEADING
// ==========================================

let portfolioHeadingStarted = false;


async function typePortfolioHeading() {

    if (portfolioHeadingStarted) return;

    portfolioHeadingStarted = true;

    const element = document.getElementById(
        "portfolioTyping"
    );

    const text = "Hi, I'm Gethin.";

    const typingSpeed = 90;
    const deletingSpeed = 50;
    const pauseDuration = 3000;

    const sleep = (ms) =>
        new Promise(resolve => setTimeout(resolve, ms));

    while (true) {

        // TYPE TEXT

        for (let i = 0; i <= text.length; i++) {

            element.textContent = text.slice(0, i);

            await sleep(typingSpeed);
        }

        // WAIT

        await sleep(pauseDuration);

        // DELETE TEXT

        for (let i = text.length; i >= 0; i--) {

            element.textContent = text.slice(0, i);

            await sleep(deletingSpeed);
        }

        await sleep(400);
    }
}


// ==========================================
// ENTER PORTFOLIO
// ==========================================

function enterPortfolio() {

    if (state !== "ready") return;

    state = "entering";

    continuePrompt?.classList.remove("visible");

    terminal.style.opacity = "0";

    const startY = window.scrollY;

    const endY = portfolio.offsetTop;

    const startTime = performance.now();

    function scrollFrame(now) {

        if (state !== "entering") return;

        const progress = clamp(
            (now - startTime) / PORTFOLIO_DURATION,
            0,
            1
        );

        const eased = smoothstep(progress);

        window.scrollTo(
            0,
            startY + (endY - startY) * eased
        );

        if (progress < 1) {

            scrollAnimationId = requestAnimationFrame(
                scrollFrame
            );

        } else {

            finishPortfolioTransition();
        }
    }

    scrollAnimationId = requestAnimationFrame(
        scrollFrame
    );
}


// ==========================================
// FINISH TRANSITION
// ==========================================

function finishPortfolioTransition() {

    if (state !== "entering") return;

    state = "portfolio";

    cleanupIntro();

    typePortfolioHeading();

    console.log(
        "Welcome to Gethin Portfolio!"
    );
}


// ==========================================
// CLEANUP
// ==========================================

function cleanupIntro() {

    // Stop terminal typing

    typingController.abort();

    // Stop animations

    if (zoomAnimationId !== null) {

        cancelAnimationFrame(zoomAnimationId);
    }

    if (scrollAnimationId !== null) {

        cancelAnimationFrame(scrollAnimationId);
    }

    // Hide introduction elements

    sceneElement.style.display = "none";

    hero.style.display = "none";

    terminal.style.display = "none";

    skipIntroButton.style.display = "none";

    // Remove introduction section

    introSection.style.display = "none";

    // Reset scroll position

    window.scrollTo(0, 0);

    // Restore scrolling

    document.body.style.overflow = "auto";
}


// ==========================================
// SKIP INTRO
// ==========================================

function skipIntro() {

    if (state === "portfolio") return;

    // ==========================================
    // REMOVE LOADING SCREEN
    // ==========================================

    if (loadingScreen.isConnected) {

        loadingScreen.remove();
    }

    // ==========================================
    // ENTER PORTFOLIO
    // ==========================================

    state = "portfolio";

    // ==========================================
    // CLEAN UP INTRO
    // ==========================================

    cleanupIntro();

    // ==========================================
    // START PORTFOLIO HEADING
    // ==========================================

    typePortfolioHeading();

    // ==========================================
    // START FEATURED MODELS
    // ==========================================

    // This also works if the laptop has
    // not finished downloading yet.

    startFeaturedModelLoading();

    console.log(
        "Introduction skipped!"
    );
}


skipIntroButton.addEventListener(
    "click",
    skipIntro
);


// ==========================================
// INPUT HANDLING
// ==========================================

document.body.style.overflow = "hidden";


// ==========================================
// MOUSE WHEEL
// ==========================================

window.addEventListener(

    "wheel",

    (event) => {

        if (state === "portfolio") return;

        event.preventDefault();

        if (event.deltaY <= 0) return;

        if (state === "waiting") {

            requestIntro();

        } else if (state === "ready") {

            enterPortfolio();
        }

    },

    { passive: false }
);


// ==========================================
// KEYBOARD
// ==========================================

window.addEventListener("keydown", (event) => {

    if (state === "portfolio") return;

    const validKeys = [
        "ArrowDown",
        "PageDown",
        " ",
        "Enter"
    ];

    if (!validKeys.includes(event.key)) return;

    event.preventDefault();

    if (state === "waiting") {

        requestIntro();

    } else if (state === "ready") {

        enterPortfolio();
    }
});


// ==========================================
// TOUCH SWIPE
// ==========================================

let touchStartY = 0;


window.addEventListener(

    "touchstart",

    (event) => {

        if (state === "portfolio") return;

        touchStartY = event.touches[0].clientY;

    },

    { passive: true }
);


window.addEventListener(

    "touchend",

    (event) => {

        if (state === "portfolio") return;

        const touchEndY =
            event.changedTouches[0].clientY;

        if (touchStartY - touchEndY > 30) {

            if (state === "waiting") {

                requestIntro();

            } else if (state === "ready") {

                enterPortfolio();
            }
        }

    },

    { passive: true }
);


// ==========================================
// RENDER LOOP
// ==========================================

function animate() {

    if (state === "portfolio") return;

    requestAnimationFrame(animate);

    renderer.render(scene, camera);
}


applyView(0);

animate();


// ==========================================
// PAGE RESET
// ==========================================

window.addEventListener("pageshow", () => {

    if (state === "waiting") {

        window.scrollTo(0, 0);
    }
});


// ==========================================
// RESIZE
// ==========================================

window.addEventListener("resize", () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});
