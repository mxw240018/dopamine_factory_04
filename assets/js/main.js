// main.js

// batteries
let dopamineLevel = 50;
let energyLevel = 50;

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function updateBattery(fillId, level) {
    const fill = document.getElementById(fillId);
    if (fill) {
        fill.style.width = level + "%";
        fill.style.background =
            level < 20
                ? "linear-gradient(90deg, #ff4b4b, #ff0000)"
                : "linear-gradient(90deg, #9a9dff, #4b7bff)";
    }

    const num = document.getElementById(fillId.replace("-fill", "-number"));
    if (num) num.textContent = level + "%";
}

function increaseDopamine(a) {
    dopamineLevel = clamp(dopamineLevel + a, 0, 100);
    updateBattery("dopamine-fill", dopamineLevel);
    updateVisualState();
}

function increaseEnergy(a) {
    energyLevel = clamp(energyLevel + a, 0, 100);
    updateBattery("energy-fill", energyLevel);
    updateVisualState();
}

window.addEventListener("load", () => {
    updateBattery("dopamine-fill", dopamineLevel);
    updateBattery("energy-fill", energyLevel);
    updateVisualState();
});

// visual-state
function updateVisualState() {
    const overlay = document.getElementById("burnout-overlay");

    if (overlay) {
        if (energyLevel < 10) overlay.style.background = "rgba(50,0,40,0.35)";
        else if (energyLevel < 20) overlay.style.background = "rgba(50,0,40,0.2)";
        else if (energyLevel < 40) overlay.style.background = "rgba(50,0,40,0.1)";
        else overlay.style.background = "rgba(50,0,40,0.0)";
    }

    const desat = (100 - dopamineLevel) / 100;
    document.body.style.filter = `grayscale(${Math.min(desat * 0.9, 0.9)})`;
}

// products
const products = [
    { label: "🩷 Blanket", dopamine: 30, energy: 30 },
    { label: "🍪 Cookie", dopamine: 10, energy: -2 },
    { label: "🎂 Cake", dopamine: 10, energy: -2 },
    { label: "📚 Books", dopamine: 10, energy: -6 },
    { label: "🎮 Game", dopamine: 30, energy: -10 },
    { label: "🧴 Water", dopamine: 10, energy: 12 },
    { label: "👟 Shoe", dopamine: 16, energy: -16 },
    { label: "🍓 Strawberry", dopamine: 6, energy: 8 },
    { label: "💊 Meds", dopamine: 5, energy: 10 },
    { label: "📱 Phone", dopamine: 9, energy: -20 },
    { label: "🐈 Cat", dopamine: 100, energy: 100 },
    { label: "🎓 Diploma", dopamine: 50, energy: -10 },
    { label: "📄 Homework", dopamine: -38, energy: -40 },
    { label: "💬 Text", dopamine: 5, energy: -4 },
    { label: "💵 Money", dopamine: 30, energy: 0 },
    { label: "🎵 Music", dopamine: 20, energy: 8 },
    { label: "🪞 Mirror", dopamine: -999, energy: -999 },
    { label: "📦 Package", dopamine: 9, energy: -6 },
    { label: "🙋‍♀️ Wave", dopamine: 6, energy: -1 },
    { label: "🗣️ Chat", dopamine: 10, energy: -5 },
    { label: "🤗 Hug", dopamine: 18, energy: -4 },
    { label: "👥 Group", dopamine: 5, energy: -10 }
];

function getRandomProduct() {
    return products[Math.floor(Math.random() * products.length)];
}

// dropper
function dropItem(product) {
    const item = document.createElement("div");
    item.classList.add("dropped-item");
    item.textContent = product.label;

    const dropper = document.getElementById("dropper");
    if (!dropper) return;

    dropper.appendChild(item);
    setTimeout(() => item.remove(), 1500);
}

// belt
let grabbedProduct = null;
let consumeCount = 0;
let dragEnergyInterval = null;

function placeProductOnBelt(product) {
    const beltItem = document.createElement("div");
    beltItem.classList.add("belt-product");
    beltItem.textContent = product.label;
    beltItem.dataset.dopamine = product.dopamine;
    beltItem.dataset.energy = product.energy;

    const machine = document.getElementById("factory-machine");
    if (!machine) return;

    machine.appendChild(beltItem);

    setTimeout(() => {
        if (document.body.contains(beltItem) && beltItem !== grabbedProduct) {
            beltItem.remove();
        }
    }, 4000);
}

// consume
function consumeProduct(el) {
    consumeCount++;

    let d = parseInt(el.dataset.dopamine || "0", 10);
    let e = parseInt(el.dataset.energy || "0", 10);

    if (d === -999 && e === -999) {
        dopamineLevel = 10;
        energyLevel = 10;
        updateBattery("dopamine-fill", dopamineLevel);
        updateBattery("energy-fill", energyLevel);
        updateVisualState();
        el.remove();
        return;
    }

    let spike = d * Math.max(1, 1 - consumeCount * 0.08);

    if (energyLevel < 40) spike *= 0.7;
    if (energyLevel < 20) spike *= 0.4;
    if (energyLevel < 10) spike *= 0.2;

    increaseDopamine(Math.floor(spike));
    increaseEnergy(e);

    if (dopamineLevel > 90) {
        dopamineLevel = 40;
        energyLevel = clamp(energyLevel - 12, 0, 100);
        updateBattery("dopamine-fill", dopamineLevel);
        updateBattery("energy-fill", energyLevel);
        updateVisualState();
    }

    el.remove();
}

function checkDropIntoBin(el) {
    const bin = document.getElementById("consume-bin");
    if (!bin) return;

    const b = bin.getBoundingClientRect();
    const p = el.getBoundingClientRect();

    const overlap =
        p.left < b.right &&
        p.right > b.left &&
        p.top < b.bottom &&
        p.bottom > b.top;

    if (overlap) consumeProduct(el);
}

// drag
document.addEventListener("mousedown", (e) => {
    if (e.target.classList.contains("belt-product")) {
        grabbedProduct = e.target;
        grabbedProduct.style.animation = "none";
        grabbedProduct.style.position = "fixed";
        grabbedProduct.style.pointerEvents = "none";

        const cursor = document.getElementById("cursor");
        if (cursor) cursor.classList.add("grabbing");

        if (dragEnergyInterval) clearInterval(dragEnergyInterval);
        dragEnergyInterval = setInterval(() => increaseEnergy(-1), 1000);
    }
});

document.addEventListener("mousemove", (e) => {
    const cursor = document.getElementById("cursor");
    if (cursor) {
        cursor.style.left = e.clientX + "px";
        cursor.style.top = e.clientY + "px";
    }

    if (grabbedProduct) {
        const r = grabbedProduct.getBoundingClientRect();
        grabbedProduct.style.left = (e.clientX - r.width / 2) + "px";
        grabbedProduct.style.top = (e.clientY - r.height / 2) + "px";
    }
});

document.addEventListener("mouseup", () => {
    if (grabbedProduct) {
        checkDropIntoBin(grabbedProduct);
        grabbedProduct = null;
    }

    const cursor = document.getElementById("cursor");
    if (cursor) cursor.classList.remove("grabbing");

    if (dragEnergyInterval) {
        clearInterval(dragEnergyInterval);
        dragEnergyInterval = null;
    }
});

// dropper-loop
function activateDropper() {
    const p = getRandomProduct();
    dropItem(p);
    setTimeout(() => placeProductOnBelt(p), 900);
}

function scheduleDropper() {
    let delay = 3000;
    if (energyLevel < 40) delay = 4000;
    if (energyLevel < 20) delay = 5500;
    if (energyLevel < 10) delay = 7000;

    setTimeout(() => {
        activateDropper();
        scheduleDropper();
    }, delay);
}

scheduleDropper();

// idle drains
setInterval(() => increaseEnergy(-1), 5000);
setInterval(() => increaseDopamine(-1), 6000);
setInterval(() => {
    if (dopamineLevel > 60 && energyLevel < 100) increaseEnergy(1);
}, 6000);


