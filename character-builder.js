
/* =====================================================
   2D VECTOR ENGINE
   CHARACTER BUILDER
   VERSION: 1.0
===================================================== */

"use strict";

// ==========================================
// 1. DEFAULT CHARACTER
// ==========================================

const DEFAULT_CHARACTER = {
    id: null,
    name: "Character 1",

    skinColor: "#f2c6a0",
    hairColor: "#302018",
    hairStyle: "short",

    shirtColor: "#2878c8",
    pantsColor: "#303b59",
    eyeColor: "#292929",

    expression: "happy",
    bodyType: "average",
    pose: "standing",
    role: "none"
};

let character = { ...DEFAULT_CHARACTER };

// ==========================================
// 2. ELEMENT REFERENCES
// ==========================================

const elements = {
    preview: document.getElementById("characterPreview"),
    name: document.getElementById("characterName"),

    skin: document.getElementById("skinColor"),
    hair: document.getElementById("hairColor"),
    hairstyle: document.getElementById("hairStyle"),

    shirt: document.getElementById("shirtColor"),
    pants: document.getElementById("pantsColor"),
    eyes: document.getElementById("eyeColor"),
    role: document.getElementById("roleStyle"),
    bodyType: document.getElementById("bodyType"),
    animationPlay: document.getElementById("animationPlayButton"),
    animationStop: document.getElementById("animationStopButton"),
    animationSpeed: document.getElementById("animationSpeed"),

    save: document.getElementById("saveButton"),
    reset: document.getElementById("resetButton"),

    saved: document.getElementById("savedCharacters"),
    status: document.getElementById("previewStatus")
};

// ==========================================
// 3. STORAGE
// ==========================================

const STORAGE_KEY = "VECTOR_ENGINE_CHARACTERS_V1";

function getSavedCharacters() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        const parsed = data ? JSON.parse(data) : [];

        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("Could not read saved characters:", error);
        return [];
    }
}

function saveCharactersToStorage(characters) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(characters)
        );

        return true;
    } catch (error) {
        console.error("Could not save characters:", error);

        alert(
            "Unable to save character. Browser storage may be full or unavailable."
        );

        return false;
    }
}

// ==========================================
// 4. SVG HELPERS
// ==========================================

let animationPlaying = false;
let animationSpeed = 1;

function svgElement(content) {
    return `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 400 600"
            role="img"
            aria-label="Cartoon character preview"
            class="character-svg pose-${character.pose || "standing"} ${animationPlaying ? "is-animating" : ""}"
            style="--animation-speed:${animationSpeed}"
        >
            <g class="character-motion">
                ${content}
            </g>
        </svg>
    `;
}

// ==========================================
// 5. HAIRSTYLE GENERATOR
// ==========================================

function drawHair() {
    const color = character.hairColor;

    if (character.role === "engineer") {
        return `
            <path
                d="M112 150 Q112 70 200 66 Q288 70 288 150 Z"
                fill="#f5c542"
                stroke="#c9942a"
                stroke-width="4"
            />
            <rect x="100" y="142" width="200" height="22" rx="11" fill="#e0a92e"/>
            <rect x="192" y="62" width="16" height="46" rx="8" fill="#f7d46a"/>
            <circle cx="168" cy="146" r="20" fill="#bfe9ff" stroke="#3a3f47" stroke-width="5"/>
            <circle cx="232" cy="146" r="20" fill="#bfe9ff" stroke="#3a3f47" stroke-width="5"/>
            <line x1="188" y1="146" x2="212" y2="146" stroke="#3a3f47" stroke-width="5"/>
        `;
    }

    switch (character.hairStyle) {

        case "short":
            return `
                <path
                    d="M115 183
                       Q112 85 200 82
                       Q290 85 285 183
                       Q260 132 200 133
                       Q145 132 115 183 Z"
                    fill="${color}"
                />
            `;

        case "spiky":
            return `
                <path
                    d="M112 184
                       L120 125
                       L145 146
                       L160 91
                       L185 133
                       L210 75
                       L230 133
                       L258 94
                       L266 148
                       L288 126
                       L285 184
                       Q200 130 112 184 Z"
                    fill="${color}"
                />
            `;

        case "long":
            return `
                <path
                    d="M115 185
                       Q110 80 200 82
                       Q290 80 285 185
                       L300 330
                       Q275 355 270 305
                       L270 180
                       Q200 125 130 180
                       L130 305
                       Q125 355 100 330 Z"
                    fill="${color}"
                />
            `;

        case "bald":
            return "";

        default:
            return "";
    }
}

// ==========================================
// 6. FACE EXPRESSIONS
// ==========================================

function drawEyes() {
    const color = character.eyeColor;

    switch (character.expression) {

        case "happy":
            return `
                <path
                    d="M150 218 Q165 200 180 218"
                    fill="none"
                    stroke="${color}"
                    stroke-width="7"
                    stroke-linecap="round"
                />
                <path
                    d="M220 218 Q235 200 250 218"
                    fill="none"
                    stroke="${color}"
                    stroke-width="7"
                    stroke-linecap="round"
                />
            `;

        case "sad":
            return `
                <path
                    d="M150 218 Q165 232 180 218"
                    fill="none"
                    stroke="${color}"
                    stroke-width="7"
                    stroke-linecap="round"
                />
                <path
                    d="M220 218 Q235 232 250 218"
                    fill="none"
                    stroke="${color}"
                    stroke-width="7"
                    stroke-linecap="round"
                />
            `;

        case "angry":
            return `
                <path
                    d="M145 202 L182 216"
                    stroke="${color}"
                    stroke-width="9"
                    stroke-linecap="round"
                />
                <path
                    d="M218 216 L255 202"
                    stroke="${color}"
                    stroke-width="9"
                    stroke-linecap="round"
                />
                <circle cx="165" cy="232" r="6" fill="${color}"/>
                <circle cx="235" cy="232" r="6" fill="${color}"/>
            `;

        case "surprised":
            return `
                <circle cx="165" cy="220" r="12" fill="white"/>
                <circle cx="235" cy="220" r="12" fill="white"/>
                <circle cx="165" cy="220" r="6" fill="${color}"/>
                <circle cx="235" cy="220" r="6" fill="${color}"/>
            `;

        case "neutral":
            return `
                <circle cx="165" cy="220" r="9" fill="${color}"/>
                <circle cx="235" cy="220" r="9" fill="${color}"/>
            `;

        case "thinking":
            return `
                <circle cx="170" cy="212" r="8" fill="${color}"/>
                <circle cx="240" cy="212" r="8" fill="${color}"/>
                <path d="M150 196 L182 190" stroke="${color}" stroke-width="6" stroke-linecap="round"/>
            `;

        case "excited":
            return `
                <circle cx="165" cy="220" r="13" fill="white"/>
                <circle cx="235" cy="220" r="13" fill="white"/>
                <circle cx="165" cy="220" r="7" fill="${color}"/>
                <circle cx="235" cy="220" r="7" fill="${color}"/>
            `;

        default:
            return "";
    }
}

function drawMouth() {

    switch (character.expression) {

        case "happy":
            return `
                <path
                    d="M170 265 Q200 295 230 265"
                    fill="#8b3434"
                    stroke="#6c2525"
                    stroke-width="4"
                    stroke-linecap="round"
                />
            `;

        case "sad":
            return `
                <path
                    d="M170 282 Q200 250 230 282"
                    fill="none"
                    stroke="#8b3434"
                    stroke-width="5"
                    stroke-linecap="round"
                />
            `;

        case "angry":
            return `
                <path
                    d="M175 280 Q200 268 225 280"
                    fill="none"
                    stroke="#8b3434"
                    stroke-width="6"
                    stroke-linecap="round"
                />
            `;

        case "surprised":
            return `
                <ellipse
                    cx="200"
                    cy="278"
                    rx="13"
                    ry="19"
                    fill="#8b3434"
                />
            `;

        case "neutral":
            return `
                <path
                    d="M175 275 Q200 285 225 275"
                    fill="none"
                    stroke="#8b3434"
                    stroke-width="5"
                    stroke-linecap="round"
                />
            `;

        case "thinking":
            return `
                <path
                    d="M175 280 Q200 272 222 280"
                    fill="none"
                    stroke="#8b3434"
                    stroke-width="5"
                    stroke-linecap="round"
                />
            `;

        case "excited":
            return `
                <path
                    d="M165 262 Q200 310 235 262"
                    fill="#8b3434"
                    stroke="#6c2525"
                    stroke-width="4"
                    stroke-linecap="round"
                />
            `;

        default:
            return "";
    }
}

// ==========================================
// 7. COMPLETE CHARACTER DRAWING
// ==========================================

function drawCharacterLegacy() {

    const c = character;

    const svg = svgElement(`

        <!-- GROUND SHADOW -->
        <ellipse
            cx="200"
            cy="550"
            rx="105"
            ry="18"
            fill="#000000"
            opacity="0.15"
        />

        <!-- LEGS -->
        <path
            d="M145 410 L135 510 Q135 525 155 525
               L180 525 L190 415 Z"
            fill="${c.pantsColor}"
            stroke="#202b40"
            stroke-width="5"
        />

        <path
            d="M210 415 L220 510 Q220 525 240 525
               L265 525 L255 410 Z"
            fill="${c.pantsColor}"
            stroke="#202b40"
            stroke-width="5"
        />

        <!-- SHOES -->
        <path
            d="M130 510 Q110 520 120 540
               L185 540 Q195 525 175 515 Z"
            fill="#333333"
        />

        <path
            d="M220 515 Q205 525 215 540
               L280 540 Q290 520 265 510 Z"
            fill="#333333"
        />

        <!-- BODY -->
        <path
            d="M130 320
               Q120 310 125 340
               L115 425
               Q200 455 285 425
               L275 340
               Q280 310 270 320
               Q200 290 130 320 Z"
            fill="${c.shirtColor}"
            stroke="#202b40"
            stroke-width="5"
        />

        <!-- NECK -->
        <rect
            x="180"
            y="292"
            width="40"
            height="55"
            rx="12"
            fill="${c.skinColor}"
        />

        <!-- LEFT ARM -->
        <path
            d="M130 335 Q105 360 95 420"
            stroke="${c.shirtColor}"
            stroke-width="28"
            stroke-linecap="round"
            fill="none"
        />

        <circle
            cx="95"
            cy="425"
            r="15"
            fill="${c.skinColor}"
        />

        <!-- RIGHT ARM -->
        <path
            d="M270 335 Q295 360 305 420"
            stroke="${c.shirtColor}"
            stroke-width="28"
            stroke-linecap="round"
            fill="none"
        />

        <circle
            cx="305"
            cy="425"
            r="15"
            fill="${c.skinColor}"
        />

        <!-- EARS -->
        <ellipse
            cx="116"
            cy="220"
            rx="17"
            ry="27"
            fill="${c.skinColor}"
        />

        <ellipse
            cx="284"
            cy="220"
            rx="17"
            ry="27"
            fill="${c.skinColor}"
        />

        <!-- FACE -->
        <ellipse
            cx="200"
            cy="220"
            rx="88"
            ry="112"
            fill="${c.skinColor}"
            stroke="#754e3a"
            stroke-width="3"
        />

        <!-- HAIR -->
        ${drawHair()}

        <!-- EYES -->
        ${drawEyes()}

        <!-- MOUTH -->
        ${drawMouth()}

        <!-- EYEBROWS -->
        ${
            c.expression === "angry"
                ? ""
                : `
                    <path
                        d="M145 192 Q165 180 182 192"
                        fill="none"
                        stroke="${c.hairColor}"
                        stroke-width="5"
                        stroke-linecap="round"
                    />

                    <path
                        d="M218 192 Q235 180 255 192"
                        fill="none"
                        stroke="${c.hairColor}"
                        stroke-width="5"
                        stroke-linecap="round"
                    />
                `
        }

        <!-- CHEEKS -->
        <ellipse
            cx="137"
            cy="258"
            rx="13"
            ry="7"
            fill="#e88d8d"
            opacity="0.45"
        />

        <ellipse
            cx="263"
            cy="258"
            rx="13"
            ry="7"
            fill="#e88d8d"
            opacity="0.45"
        />

    `);

    elements.preview.innerHTML = svg;
}

// ==========================================
function drawCharacter() {
    const c = character;

    const bodyWidths = {
        slim: 0.82,
        average: 1,
        stocky: 1.22
    };

    const bodyWidth = bodyWidths[c.bodyType] || 1;

    const poses = {
        standing: `
            <path d="M145 410 L135 510 L175 525 L190 415 Z" fill="${c.pantsColor}" stroke="#202b40" stroke-width="5"/>
            <path d="M210 415 L220 510 L265 525 L255 410 Z" fill="${c.pantsColor}" stroke="#202b40" stroke-width="5"/>
            <path d="M130 510 Q110 520 120 540 L185 540 Q195 525 175 515 Z" fill="#333333"/>
            <path d="M220 515 Q205 525 215 540 L280 540 Q290 520 265 510 Z" fill="#333333"/>
            <path d="M130 335 Q105 360 95 420" stroke="${c.shirtColor}" stroke-width="28" stroke-linecap="round" fill="none"/>
            <circle cx="95" cy="425" r="15" fill="${c.skinColor}"/>
            <path d="M270 335 Q295 360 305 420" stroke="${c.shirtColor}" stroke-width="28" stroke-linecap="round" fill="none"/>
            <circle cx="305" cy="425" r="15" fill="${c.skinColor}"/>
            <path d="M130 320 Q120 310 125 340 L115 425 Q200 455 285 425 L275 340 Q280 310 270 320 Q200 290 130 320 Z" fill="${c.shirtColor}" stroke="#202b40" stroke-width="5"/>
        `,
        walking: `
            <path d="M145 410 L105 475 L85 515 L125 530 L175 455 L190 415 Z" fill="${c.pantsColor}" stroke="#202b40" stroke-width="5"/>
            <path d="M210 415 L235 460 L285 485 L275 520 L215 500 L190 445 Z" fill="${c.pantsColor}" stroke="#202b40" stroke-width="5"/>
            <path d="M85 515 Q65 525 75 545 L135 545 L130 525 Z" fill="#333333"/>
            <path d="M270 505 Q280 490 300 495 L320 520 L305 535 L270 525 Z" fill="#333333"/>
            <path d="M130 335 Q95 350 90 390 L75 425" stroke="${c.shirtColor}" stroke-width="28" stroke-linecap="round" fill="none"/>
            <circle cx="75" cy="430" r="15" fill="${c.skinColor}"/>
            <path d="M270 335 Q300 355 315 390 L325 420" stroke="${c.shirtColor}" stroke-width="28" stroke-linecap="round" fill="none"/>
            <circle cx="325" cy="425" r="15" fill="${c.skinColor}"/>
            <path d="M130 320 Q120 310 125 340 L115 425 Q200 455 285 425 L275 340 Q280 310 270 320 Q200 290 130 320 Z" fill="${c.shirtColor}" stroke="#202b40" stroke-width="5"/>
        `,
        running: `
            <path d="M145 410 L105 455 L65 485 L90 515 L155 480 L190 415 Z" fill="${c.pantsColor}" stroke="#202b40" stroke-width="5"/>
            <path d="M210 415 L250 455 L290 440 L315 465 L270 495 L215 475 Z" fill="${c.pantsColor}" stroke="#202b40" stroke-width="5"/>
            <path d="M65 485 L45 505 L55 525 L100 520 L90 500 Z" fill="#333333"/>
            <path d="M290 440 L325 430 L345 445 L330 465 L305 465 Z" fill="#333333"/>
            <path d="M130 335 Q95 330 85 365 L65 390" stroke="${c.shirtColor}" stroke-width="28" stroke-linecap="round" fill="none"/>
            <circle cx="60" cy="395" r="15" fill="${c.skinColor}"/>
            <path d="M270 335 Q305 330 315 365 L335 385" stroke="${c.shirtColor}" stroke-width="28" stroke-linecap="round" fill="none"/>
            <circle cx="340" cy="390" r="15" fill="${c.skinColor}"/>
            <path d="M130 320 Q120 310 125 340 L115 425 Q200 455 285 425 L275 340 Q280 310 270 320 Q200 290 130 320 Z" fill="${c.shirtColor}" stroke="#202b40" stroke-width="5"/>
        `,
        sitting: `
            <path d="M145 405 L145 455 L225 455 L235 485 L210 500 L125 485 L115 445 Z" fill="${c.pantsColor}" stroke="#202b40" stroke-width="5"/>
            <path d="M210 405 L225 455 L285 455 L295 485 L270 500 L205 485 L185 445 Z" fill="${c.pantsColor}" stroke="#202b40" stroke-width="5"/>
            <path d="M125 485 L105 505 L115 525 L175 525 L180 510 L155 495 Z" fill="#333333"/>
            <path d="M270 485 L260 510 L275 530 L330 530 L335 510 L300 490 Z" fill="#333333"/>
            <path d="M130 335 Q105 360 105 400 L115 440" stroke="${c.shirtColor}" stroke-width="28" stroke-linecap="round" fill="none"/>
            <circle cx="115" cy="445" r="15" fill="${c.skinColor}"/>
            <path d="M270 335 Q295 360 295 400 L285 440" stroke="${c.shirtColor}" stroke-width="28" stroke-linecap="round" fill="none"/>
            <circle cx="285" cy="445" r="15" fill="${c.skinColor}"/>
            <path d="M130 320 Q120 310 125 340 L115 425 Q200 455 285 425 L275 340 Q280 310 270 320 Q200 290 130 320 Z" fill="${c.shirtColor}" stroke="#202b40" stroke-width="5"/>
        `
    };

    const poseMarkup = poses[c.pose] || poses.standing;

    const svg = svgElement(`
        <ellipse cx="200" cy="550" rx="105" ry="18" fill="#000000" opacity="0.15"/>

        <g transform="translate(200 0) scale(${bodyWidth} 1) translate(-200 0)">
            ${poseMarkup}
        </g>

        <rect x="180" y="292" width="40" height="55" rx="12" fill="${c.skinColor}"/>

        <ellipse cx="116" cy="220" rx="17" ry="27" fill="${c.skinColor}"/>
        <ellipse cx="284" cy="220" rx="17" ry="27" fill="${c.skinColor}"/>

        <ellipse cx="200" cy="220" rx="88" ry="112" fill="${c.skinColor}" stroke="#754e3a" stroke-width="3"/>

        ${drawHair()}
        ${drawEyes()}
        ${drawMouth()}

        ${c.expression === "angry" ? "" : `
            <path d="M145 192 Q165 180 182 192" fill="none" stroke="${c.hairColor}" stroke-width="5" stroke-linecap="round"/>
            <path d="M218 192 Q235 180 255 192" fill="none" stroke="${c.hairColor}" stroke-width="5" stroke-linecap="round"/>
        `}

        <ellipse cx="137" cy="258" rx="13" ry="7" fill="#e88d8d" opacity="0.45"/>
        <ellipse cx="263" cy="258" rx="13" ry="7" fill="#e88d8d" opacity="0.45"/>
    `);

    elements.preview.innerHTML = svg;
}

// 8. UPDATE FORM FROM CHARACTER
// ==========================================

function updateForm() {

    elements.name.value = character.name;

    elements.skin.value = character.skinColor;
    elements.hair.value = character.hairColor;
    elements.hairstyle.value = character.hairStyle;

    elements.shirt.value = character.shirtColor;
    elements.pants.value = character.pantsColor;
    elements.eyes.value = character.eyeColor;
    elements.role.value = character.role || "none";
    elements.bodyType.value = character.bodyType || "average";

    document.querySelectorAll("[data-pose]").forEach(button => {
        button.classList.toggle(
            "selected-pose",
            button.dataset.pose === (character.pose || "standing")
        );
    });

    document.querySelectorAll("[data-expression]").forEach(button => {
        button.classList.toggle(
            "selected-expression",
            button.dataset.expression === character.expression
        );
    });

    drawCharacter();
}

// ==========================================
// 9. FORM EVENTS
// ==========================================

elements.name.addEventListener("input", event => {
    character.name = event.target.value;
});

elements.skin.addEventListener("change", event => {
    character.skinColor = event.target.value;
    drawCharacter();
});

elements.hair.addEventListener("input", event => {
    character.hairColor = event.target.value;
    drawCharacter();
});

elements.hairstyle.addEventListener("change", event => {
    character.hairStyle = event.target.value;
    drawCharacter();
});

elements.shirt.addEventListener("input", event => {
    character.shirtColor = event.target.value;
    drawCharacter();
});

elements.pants.addEventListener("input", event => {
    character.pantsColor = event.target.value;
    drawCharacter();
});

elements.eyes.addEventListener("input", event => {
    character.eyeColor = event.target.value;
    drawCharacter();
});

elements.role.addEventListener("change", event => {
    character.role = event.target.value;
    drawCharacter();
    elements.status.textContent = "Role: " + character.role;
});

// ==========================================
elements.bodyType.addEventListener("change", event => {
    character.bodyType = event.target.value;
    drawCharacter();
    elements.status.textContent = "Body type: " + character.bodyType;
});

document.querySelectorAll("[data-pose]").forEach(button => {
    button.addEventListener("click", () => {
        character.pose = button.dataset.pose;
        updateForm();
        elements.status.textContent = "Pose: " + character.pose;
    });
});

// 10. EXPRESSION EVENTS
// ==========================================

document.querySelectorAll("[data-expression]").forEach(button => {

    button.addEventListener("click", () => {

        character.expression = button.dataset.expression;

        updateForm();

        elements.status.textContent =
            "Expression: " + character.expression;
    });

});

// ==========================================
// 11. SAVE CHARACTER
// ==========================================

function saveCharacter() {

    const name = elements.name.value.trim();

    if (!name) {
        alert("Please enter a character name.");
        elements.name.focus();
        return;
    }

    character.name = name;

    const characters = getSavedCharacters();

    const id = character.id || (
        typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : "character-" + Date.now() + "-" + Math.random().toString(16).slice(2)
    );

    character.id = id;

    const existingIndex = characters.findIndex(
        item => item.id === id
    );

    const characterCopy = { ...character };

    if (existingIndex >= 0) {
        characters[existingIndex] = characterCopy;
    } else {
        characters.push(characterCopy);
    }

    if (!saveCharactersToStorage(characters)) {
        return;
    }

    renderSavedCharacters();

    elements.status.textContent = "Character saved successfully";

    alert("Character saved successfully!");
}

elements.save.addEventListener("click", saveCharacter);

// ==========================================
// 12. LOAD CHARACTER
// ==========================================

function loadCharacter(id) {

    const characters = getSavedCharacters();

    const selected = characters.find(
        item => item.id === id
    );

    if (!selected) {
        alert("Character not found.");
        return;
    }

    character = {
        ...DEFAULT_CHARACTER,
        ...selected
    };

    updateForm();

    elements.status.textContent =
        "Loaded: " + character.name;
}

// ==========================================
// 13. DELETE CHARACTER
// ==========================================

function deleteCharacter(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this character?"
    );

    if (!confirmed) return;

    const characters = getSavedCharacters().filter(
        item => item.id !== id
    );

    if (!saveCharactersToStorage(characters)) {
        return;
    }

    if (character.id === id) {
        character = { ...DEFAULT_CHARACTER };
        updateForm();
    }

    renderSavedCharacters();
}

// ==========================================
// 14. RENDER SAVED CHARACTER LIST
// ==========================================

function renderSavedCharacters() {

    const characters = getSavedCharacters();

    elements.saved.innerHTML = "";

    if (characters.length === 0) {

        elements.saved.innerHTML = `
            <p class="empty-message">
                No saved characters yet.
            </p>
        `;

        return;
    }

    characters.forEach(item => {

        const row = document.createElement("div");
        row.className = "saved-character";

        const name = document.createElement("span");
        name.className = "saved-character-name";
        name.textContent = item.name;

        const actions = document.createElement("div");
        actions.className = "saved-character-actions";

        const loadButton = document.createElement("button");
        loadButton.textContent = "Load";

        loadButton.addEventListener("click", () => {
            loadCharacter(item.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {
            deleteCharacter(item.id);
        });

        actions.append(loadButton, deleteButton);
        row.append(name, actions);

        elements.saved.appendChild(row);

    });

}

// ==========================================
// 15. RESET CHARACTER
// ==========================================

elements.reset.addEventListener("click", () => {

    const confirmed = confirm(
        "Reset the current character design?"
    );

    if (!confirmed) return;

    character = { ...DEFAULT_CHARACTER };

    updateForm();

    elements.status.textContent = "Design reset";
});

// ==========================================
// 16. CHARACTER ANIMATION CONTROLS
// ==========================================

elements.animationPlay.addEventListener("click", () => {
    animationPlaying = true;
    drawCharacter();
    elements.status.textContent = "Animation playing: " + character.pose;
});

elements.animationStop.addEventListener("click", () => {
    animationPlaying = false;
    drawCharacter();
    elements.status.textContent = "Animation stopped";
});

elements.animationSpeed.addEventListener("change", event => {
    animationSpeed = Number(event.target.value) || 1;
    drawCharacter();
    elements.status.textContent = "Animation speed: " + animationSpeed + "x";
});

// ==========================================
// 17. INITIALIZATION
// ==========================================

function initializeCharacterBuilder() {

    updateForm();

    renderSavedCharacters();

    elements.status.textContent = "Live Preview";

    console.log("Character Builder initialized.");
}

initializeCharacterBuilder();
