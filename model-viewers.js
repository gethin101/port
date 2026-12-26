import * as THREE from
"https://esm.sh/three@0.180.0";

import { OBJLoader } from
"https://esm.sh/three@0.180.0/examples/jsm/loaders/OBJLoader.js";

import { MTLLoader } from
"https://esm.sh/three@0.180.0/examples/jsm/loaders/MTLLoader.js";

import { OrbitControls } from
"https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js";


// ==========================================
// CREATE INTERACTIVE MODEL VIEWER
// ==========================================

function createModelViewer(containerId, objPath, mtlPath) {

    const container = document.getElementById(containerId);

    if (!container) return;


    // ==========================================
    // SCENE
    // ==========================================

    const scene = new THREE.Scene();


    // ==========================================
    // CAMERA
    // ==========================================

    const camera = new THREE.PerspectiveCamera(
        40,
        1,
        0.01,
        100
    );

    camera.position.set(5, 3, 6);


    // ==========================================
    // RENDERER
    // ==========================================

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

    container.appendChild(renderer.domElement);


    // ==========================================
    // LIGHTING
    // ==========================================

    scene.add(
        new THREE.AmbientLight(0xffffff, 2)
    );

    const mainLight = new THREE.DirectionalLight(
        0xffffff,
        3
    );

    mainLight.position.set(5, 8, 6);
    scene.add(mainLight);

    const greenLight = new THREE.DirectionalLight(
        0x72ff9d,
        1.5
    );

    greenLight.position.set(-5, 3, -5);
    scene.add(greenLight);


    // ==========================================
    // ORBIT CONTROLS
    // ==========================================

    const controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.8;

    controls.enablePan = false;

    controls.minDistance = 2.5;
    controls.maxDistance = 12;


    // ==========================================
    // MODEL GROUP
    // ==========================================

    const modelGroup = new THREE.Group();

    scene.add(modelGroup);


    // ==========================================
    // LOAD MODEL MATERIALS
    // ==========================================

    const mtlLoader = new MTLLoader();

    mtlLoader.load(
        mtlPath,

        (materials) => {

            materials.preload();

            const objLoader = new OBJLoader();

            objLoader.setMaterials(materials);

            objLoader.load(
                objPath,

                (model) => {

                    // ==========================================
                    // CENTRE AND SCALE MODEL
                    // ==========================================

                    const box = new THREE.Box3()
                        .setFromObject(model);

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

                        model.scale.setScalar(scale);

                        model.position.copy(centre)
                            .multiplyScalar(-scale);
                    }

                    modelGroup.add(model);

                    console.log(
                        `${containerId} loaded successfully`
                    );

                },

                undefined,

                (error) => {

                    console.error(
                        `Failed loading ${containerId}`,
                        error
                    );

                }
            );
        },

        undefined,

        (error) => {

            console.error(
                `Failed loading materials for ${containerId}`,
                error
            );

        }
    );


    // ==========================================
    // RESPONSIVE RESIZING
    // ==========================================

    function resize() {

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;

        camera.updateProjectionMatrix();

        renderer.setSize(
            width,
            height,
            false
        );
    }

    const resizeObserver = new ResizeObserver(resize);

    resizeObserver.observe(container);

    resize();


    // ==========================================
    // PAUSE ROTATION WHEN INTERACTING
    // ==========================================

    controls.addEventListener("start", () => {

        controls.autoRotate = false;

    });

    controls.addEventListener("end", () => {

        controls.autoRotate = true;

    });


    // ==========================================
    // ANIMATION LOOP
    // ==========================================

    function animate() {

        requestAnimationFrame(animate);

        controls.update();

        renderer.render(scene, camera);
    }

    animate();
}


// ==========================================
// BACKGROUND MODEL LOADING
// ==========================================

let modelsStarted = false;


function initialiseModels() {

    // Prevent models loading multiple times
    if (modelsStarted) return;

    modelsStarted = true;

    console.log(
        "Loading Hackpad and Robot in background..."
    );


    // ==========================================
    // GETHIN HACKPAD
    // ==========================================

    createModelViewer(
        "hackpadViewer",
        "./models/hackpad_model_render.obj",
        "./models/hackpad_model_render.mtl"
    );


    // ==========================================
    // GG BATTLE ROBOT
    // ==========================================

    createModelViewer(
        "robotViewer",
        "./models/robot_model_render.obj",
        "./models/robot_model_render.mtl"
    );
}


// ==========================================
// WAIT FOR LAPTOP TO LOAD
// ==========================================

window.addEventListener(
    "laptopModelLoaded",
    initialiseModels,
    { once: true }
);


// ==========================================
// LAPTOP ALREADY LOADED CHECK
// ==========================================

// If the laptop finished loading before
// this script registered its event listener,
// initialise the models immediately.

if (window.laptopModelReady) {

    initialiseModels();

}
