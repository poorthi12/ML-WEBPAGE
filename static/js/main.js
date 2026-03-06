import * as THREE from "https://esm.sh/three";
import { OrbitControls } from "https://esm.sh/three/examples/jsm/controls/OrbitControls.js";
import GUI from "https://esm.sh/lil-gui";

/**
 * Base setup
 */
const canvas = document.querySelector("canvas.webgl");
const scene = new THREE.Scene();

// GUI Setup
const gui = new GUI({ title: "Galaxy Generator", width: 300 });
const galaxyFolder = gui.addFolder("Galaxy");
const animationFolder = gui.addFolder("Animation");

// Logic to hide only on Dashboard
gui.close();

// UI Interactivity: Open new page on click
// UI Interactivity: Open new page on click (Safe Check)
const initBtn = document.querySelector('.btn-glow');

if (initBtn) {
    initBtn.addEventListener('click', () => {
        window.location.href = '/dashboard'; 
    });
}

/**
 * Galaxy parameters
 */
const parameters = {
    count: 100000,
    size: 0.01,
    radius: 5,
    branches: 6,
    spin: 1,
    randomness: 0.2,
    randomnessPower: 2.2,
    insideColor: "#ffff00",
    outsideColor: "#0000ff",
    rotationSpeed: 0.1,
    pulseSpeed: 0.5,
    pulseIntensity: 0.2,
    animateColors: false,
    animateSpin: true
};

const galaxyGroup = new THREE.Group();
scene.add(galaxyGroup);

let galaxyPoints = null;
let galaxyGeometry = null;
let galaxyMaterial = null;
let ambientStars = null;
let shootingStars = [];
let time = 0;

/**
 * Generate galaxy
 */
const generateGalaxy = () => {
    if (galaxyPoints !== null) {
        galaxyGeometry.dispose();
        galaxyMaterial.dispose();
        galaxyGroup.remove(galaxyPoints);
    }

    galaxyGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(parameters.count * 3);
    const colors = new Float32Array(parameters.count * 3);

    const colorInside = new THREE.Color(parameters.insideColor);
    const colorOutside = new THREE.Color(parameters.outsideColor);

    for (let i = 0; i < parameters.count; i++) {
        const i3 = i * 3;

        const radius_i = Math.random() * parameters.radius;
        const spinAngle = radius_i * parameters.spin;
        const branchAngle = ((i % parameters.branches) / parameters.branches) * Math.PI * 2;

        const randomX = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius_i;
        const randomY = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius_i;
        const randomZ = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius_i;

        positions[i3] = Math.cos(branchAngle + spinAngle) * radius_i + randomX;
        positions[i3 + 1] = randomY;
        positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius_i + randomZ;

        const mixedColor = colorInside.clone().lerp(colorOutside, radius_i / parameters.radius);
        colors[i3] = mixedColor.r;
        colors[i3 + 1] = mixedColor.g;
        colors[i3 + 2] = mixedColor.b;
    }

    galaxyGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    galaxyGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    galaxyMaterial = new THREE.PointsMaterial({
        size: parameters.size,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true
    });

    galaxyPoints = new THREE.Points(galaxyGeometry, galaxyMaterial);
    galaxyGroup.add(galaxyPoints);

    if (!ambientStars) generateAmbientStars();
};

const generateAmbientStars = () => {
    const count = 5000;
    const radius = 50;
    const starsGeometry = new THREE.BufferGeometry();
    const starsPositions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        starsPositions[i3] = radius * Math.sin(phi) * Math.cos(theta);
        starsPositions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        starsPositions[i3 + 2] = radius * Math.cos(phi);
    }

    starsGeometry.setAttribute("position", new THREE.BufferAttribute(starsPositions, 3));
    const starsMaterial = new THREE.PointsMaterial({ size: 0.1, sizeAttenuation: true, color: "#ffffff", transparent: true, opacity: 0.8 });
    ambientStars = new THREE.Points(starsGeometry, starsMaterial);
    galaxyGroup.add(ambientStars);
};

const createShootingStar = () => {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 20;
    const position = new THREE.Vector3(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
    const direction = new THREE.Vector3(-position.x + (Math.random() - 0.5) * 10, -position.y + (Math.random() - 0.5) * 10, -position.z + (Math.random() - 0.5) * 10).normalize();

    const starMesh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    starMesh.position.copy(position);

    const trailGeometry = new THREE.BufferGeometry();
    const trailPositions = new Float32Array(20 * 3);
    for (let i = 0; i < 20; i++) {
        const i3 = i * 3;
        trailPositions[i3] = position.x - i * 0.1 * direction.x;
        trailPositions[i3 + 1] = position.y - i * 0.1 * direction.y;
        trailPositions[i3 + 2] = position.z - i * 0.1 * direction.z;
    }
    trailGeometry.setAttribute("position", new THREE.BufferAttribute(trailPositions, 3));
    const trail = new THREE.Points(trailGeometry, new THREE.PointsMaterial({ size: 0.1, color: "#ffffff", transparent: true, opacity: 0.6 }));

    const shootingStar = new THREE.Group();
    shootingStar.add(starMesh, trail);
    shootingStar.userData = { direction, active: true };
    scene.add(shootingStar);
    shootingStars.push(shootingStar);
};

setInterval(() => { if (Math.random() > 0.7) createShootingStar(); shootingStars = shootingStars.filter(s => s.userData.active); }, 2000);

/**
 * GUI Controls
 */
galaxyFolder.add(parameters, "count").min(100).max(1000000).step(100).onFinishChange(generateGalaxy);
galaxyFolder.add(parameters, "size").min(0.001).max(0.1).step(0.001).onFinishChange(generateGalaxy);
galaxyFolder.add(parameters, "radius").min(0.01).max(20).step(0.01).onFinishChange(generateGalaxy);
galaxyFolder.add(parameters, "branches").min(2).max(20).step(1).onFinishChange(generateGalaxy);
galaxyFolder.add(parameters, "spin").min(-5).max(5).step(0.001).onFinishChange(generateGalaxy);
galaxyFolder.add(parameters, "randomness").min(0).max(2).step(0.001).onFinishChange(generateGalaxy);
galaxyFolder.add(parameters, "randomnessPower").min(1).max(10).step(0.001).onFinishChange(generateGalaxy);
galaxyFolder.addColor(parameters, "insideColor").onFinishChange(generateGalaxy);
galaxyFolder.addColor(parameters, "outsideColor").onFinishChange(generateGalaxy);

animationFolder.add(parameters, "rotationSpeed").min(0).max(1).step(0.01);
animationFolder.add(parameters, "pulseSpeed").min(0).max(2).step(0.01);
animationFolder.add(parameters, "pulseIntensity").min(0).max(1).step(0.01);
animationFolder.add(parameters, "animateColors");
animationFolder.add(parameters, "animateSpin");

/**
 * Camera, Renderer & Animation
 */
const sizes = { width: window.innerWidth, height: window.innerHeight };
window.addEventListener("resize", () => {
    sizes.width = window.innerWidth; sizes.height = window.innerHeight;
    camera.aspect = sizes.width / sizes.height; camera.updateProjectionMatrix();
    renderer.setSize(sizes.width, sizes.height); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100);
camera.position.set(3, 3, 3);
scene.add(camera);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor("#000000");

generateGalaxy();

const clock = new THREE.Clock();
const tick = () => {
    const delta = clock.getDelta();
    time += delta;
    controls.update();

    galaxyGroup.rotation.y += delta * parameters.rotationSpeed;
    const pulse = Math.sin(time * parameters.pulseSpeed) * parameters.pulseIntensity;
    galaxyGroup.scale.set(1 + pulse, 1 + pulse, 1 + pulse);

    if (parameters.animateSpin && galaxyPoints) {
        const positions = galaxyPoints.geometry.attributes.position.array;
        for (let i = 0; i < parameters.count; i++) {
            const i3 = i * 3;
            const x = positions[i3];
            const z = positions[i3 + 2];
            const distance = Math.sqrt(x * x + z * z);
            const angle = Math.sin(time * 0.2) * 0.5 * (distance / parameters.radius) * delta;
            positions[i3] = x * Math.cos(angle) - z * Math.sin(angle);
            positions[i3 + 2] = x * Math.sin(angle) + z * Math.cos(angle);
        }
        galaxyPoints.geometry.attributes.position.needsUpdate = true;
    }

    shootingStars.forEach(star => {
        star.position.addScaledVector(star.userData.direction, delta * 30);
        if (star.position.length() < 1) { star.userData.active = false; scene.remove(star); }
    });

    renderer.render(scene, camera);
    window.requestAnimationFrame(tick);
};

tick();
// Back to Top Logic
const backToTopBtn = document.getElementById('backToTop');

window.addEventListener('scroll', () => {
    // Show button after scrolling down 300px
    if (window.scrollY > 300) {
        backToTopBtn.style.display = 'flex';
    } else {
        backToTopBtn.style.display = 'none';
    }
});

backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});
// Intersection Observer for Scroll Animations
const observerOptions = {
    threshold: 0.5
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
        }
    });
}, observerOptions);

const miniProjectSection = document.querySelector('.mini-projects-section');
if (miniProjectSection) {
    observer.observe(miniProjectSection);
}
const slider = document.querySelector(".dev-slider");
const cards = document.querySelectorAll(".dev-large-card");
const leftBtn = document.querySelector(".left-btn");
const rightBtn = document.querySelector(".right-btn");

let currentIndex = 0;
const totalCards = cards.length;

document.addEventListener("DOMContentLoaded", function () {
    const slider = document.querySelector(".dev-slider");
    const cards = document.querySelectorAll(".dev-large-card");
    const leftBtn = document.querySelector(".left-btn");
    const rightBtn = document.querySelector(".right-btn");

    // Check if slider exists before running logic
    if (!slider || cards.length === 0 || !leftBtn || !rightBtn) {
        return;
    }

    let currentIndex = 0;
    const totalCards = cards.length;

    function updateSlider() {
        // Use the card's own width if the wrapper is missing
        const cardWidth = cards[0].offsetWidth + 20; // card width + gap
        slider.style.transform = `translateX(-${currentIndex * cardWidth}px)`;

        cards.forEach((card, index) => {
            card.classList.toggle("active", index === currentIndex);
        });

        // Update button appearance
        leftBtn.style.opacity = currentIndex === 0 ? "0.3" : "1";
        rightBtn.style.opacity = currentIndex === totalCards - 1 ? "0.3" : "1";
    }

    rightBtn.addEventListener("click", () => {
        if (currentIndex < totalCards - 1) {
            currentIndex++;
            updateSlider();
        }
    });

    leftBtn.addEventListener("click", () => {
        if (currentIndex > 0) {
            currentIndex--;
            updateSlider();
        }
    });

    // Initialize the slider state
    updateSlider();
});
/* ============================================================
   INTERACTIVE UI COMPONENTS
   (Add this to your main.js or a separate scripts.js)
   ============================================================ */

document.addEventListener("DOMContentLoaded", function () {
    const slider = document.querySelector(".dev-slider");
    const cards = document.querySelectorAll(".dev-large-card");
    const leftBtn = document.querySelector(".left-btn");
    const rightBtn = document.querySelector(".right-btn");
    const dotsContainer = document.querySelector(".dev-dots-container");

    if (!slider || cards.length === 0) return;

    let currentIndex = 0;
    const totalCards = cards.length;
    let autoSlideInterval;

    // 1. Create Dots dynamically
    cards.forEach((_, index) => {
        const dot = document.createElement("div");
        dot.classList.add("dot");
        if (index === 0) dot.classList.add("active");
        dot.addEventListener("click", () => {
            stopAutoSlide();
            currentIndex = index;
            updateSlider();
            startAutoSlide();
        });
        dotsContainer.appendChild(dot);
    });

    const dots = document.querySelectorAll(".dot");

    function updateSlider() {
        const cardWidth = cards[0].offsetWidth + 20; 
        slider.style.transform = `translateX(-${currentIndex * cardWidth}px)`;

        // Update active card class
        cards.forEach((card, index) => {
            card.classList.toggle("active", index === currentIndex);
        });

        // Update dots
        dots.forEach((dot, index) => {
            dot.classList.toggle("active", index === currentIndex);
        });

        // Update button opacity
        if(leftBtn && rightBtn) {
            leftBtn.style.opacity = currentIndex === 0 ? "0.3" : "1";
            rightBtn.style.opacity = currentIndex === totalCards - 1 ? "0.3" : "1";
        }
    }

    const nextSlide = () => {
        currentIndex = (currentIndex + 1) % totalCards; // Loops back to 0 automatically
        updateSlider();
    };

    const startAutoSlide = () => {
        autoSlideInterval = setInterval(nextSlide, 3000); 
    };

    const stopAutoSlide = () => {
        clearInterval(autoSlideInterval);
    };

    // Event Listeners for Buttons
    rightBtn?.addEventListener("click", () => {
        stopAutoSlide();
        nextSlide();
        startAutoSlide();
    });

    leftBtn?.addEventListener("click", () => {
        stopAutoSlide();
        currentIndex = (currentIndex - 1 + totalCards) % totalCards;
        updateSlider();
        startAutoSlide();
    });

    // Pause on hover
    slider.addEventListener('mouseenter', stopAutoSlide);
    slider.addEventListener('mouseleave', startAutoSlide);

    updateSlider();
    startAutoSlide();
});
const mailButton = document.getElementById('contactMail');

if (mailButton) {
    mailButton.addEventListener('click', (e) => {
        // Copy to clipboard as a backup
        const email = "myselfpoornagowda@gmail.com";
        navigator.clipboard.writeText(email);
        
        // Visual feedback
        const tooltip = mailButton.querySelector('.tooltip');
        tooltip.innerText = "COPIED & OPENING...";
        
        setTimeout(() => {
            tooltip.innerText = "OPEN_MAIL_CLIENT";
        }, 3000);
    });
}   
const infoBtn = document.getElementById("infoBtn");
const infoBox = document.getElementById("infoBox");

infoBtn.addEventListener("click", () => {
  infoBox.classList.toggle("show");
});
