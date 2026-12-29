document.getElementById('beginSetup').addEventListener('click', function() {
    showScreen("setupPanel");
});

let currentScreenId = "landingPanel";
let returnScreenId = "landingPanel";

function showScreen(screenId) {
    const screenIds = ["landingPanel", "setupPanel", "gamePanel", "rulesPanel", "creditsPanel"];
    if (!screenIds.includes(screenId)) {
        throw new Error(`Écran inconnu : ${screenId}`);
    }

    if (screenId !== "rulesPanel" && screenId !== "creditsPanel") {
        returnScreenId = screenId;
    }

    screenIds.forEach(id => {
        document.getElementById(id).classList.toggle("hidden", id !== screenId);
    });
    currentScreenId = screenId;
}

// --- Gestion du formulaire de configuration des joueurs ---
// Input noms (texte)
const playerNamesForm = document.getElementById("playerNamesForm");
playerNamesForm.addEventListener("input", event => {
    if (event.target.matches('input[name="playerName"]')) {
        event.target.setCustomValidity("");
    }
});
// Input monarque (radio button)
playerNamesForm.addEventListener("change", event => {
    if (!event.target.matches('input[name="firstMonarch"]')) return;

    const selectedIndex = Number(event.target.value);
    playerNamesForm.querySelectorAll(".player-setup").forEach((playerSetup, index) => {
        playerSetup.classList.toggle("is-first-monarch", index === selectedIndex);
    });
});

playerNamesForm.addEventListener("submit", event => {
    event.preventDefault();
    const nameInputs = Array.from(playerNamesForm.querySelectorAll('input[name="playerName"]'));
    const names = nameInputs.map(input => input.value.trim());
    const emptyNameIndex = names.findIndex(name => name.length === 0);
    if (emptyNameIndex !== -1) {
        nameInputs[emptyNameIndex].setCustomValidity("Le nom du joueur ne peut pas être vide.");
        nameInputs[emptyNameIndex].reportValidity();
        return;
    }

    players.forEach((player, index) => {
        player.name = names[index];
    });
    firstMonarchIndex = Number(playerNamesForm.querySelector('input[name="firstMonarch"]:checked').value);
    round.contributors = players.filter((_, index) => index !== firstMonarchIndex);
    showScreen("gamePanel");
    launchTimerScreen();
});

// -- Menu des paramètres ---

document.getElementById("menuToggle").addEventListener("click", () => {
    pauseDebateTimer();
    document.getElementById("menuDialog").showModal();
});

document.getElementById("closeMenu").addEventListener("click", () => {
    document.getElementById("menuDialog").close();
});

document.getElementById("openRulesFromMenu").addEventListener("click", () => {
    document.getElementById("menuDialog").close();
    document.getElementById("rulesContinue").textContent =
        returnScreenId === "landingPanel" ? "Retour à l’accueil" : "Reprendre la partie";
    showScreen("rulesPanel");
});

document.getElementById("rulesContinue").addEventListener("click", () => {
    showScreen(returnScreenId);
});

document.getElementById("toggleSound").addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem("ragondins.sound", String(soundEnabled));
    if (soundEnabled) {
        updateDebateTimerSound();
    } else {
        stopDebateTimerSound();
    }
    updateSettingsButtons();
});

document.getElementById("toggleVibration").addEventListener("click", () => {
    vibrationEnabled = !vibrationEnabled;
    localStorage.setItem("ragondins.vibration", String(vibrationEnabled));
    updateSettingsButtons();
});

document.getElementById("openCredits").addEventListener("click", () => {
    showCredits();
});

document.getElementById("creditsBack").addEventListener("click", () => {
    showScreen(returnScreenId);
});

document.getElementById("restartGame").addEventListener("click", restartGame);

// --- Configuration et données ---
const playerCount = 4;

// --- Etat de la partie ---

// contient {nom, avatar} des joueurs
let players = [
    {name: "Joueur 1", avatar: "./UI/ragondin_camille.png"},
    {name: "Joueur 2", avatar: "./UI/ragondin_eau.png"},
    {name: "Joueur 3", avatar: "./UI/ragondin_fred.png"},
    {name: "Joueur 4", avatar: "./UI/ragondin_nolwenn.png"}
];       
let debateTimerInterval = null;
let debateTimerSound = null;
let firstMonarchIndex = 0;

// gère participants au débat
let round = {
    contributors: players.filter((_, index) => index !== firstMonarchIndex),
    debateTimers: players.map(() => 60), // 60 secondes pour chaque joueur
    activeDebateTimerIndex: null
};


// --- Etat de l'interface ---
let soundEnabled = localStorage.getItem("ragondins.sound") === "true";
let vibrationEnabled = localStorage.getItem("ragondins.vibration") === "true";
updateSettingsButtons();

function launchTimerScreen(){

    var container = document.getElementById("gamePanel");
    container.replaceChildren();
    playSound("./SFX/trompette.ogg", 0.25);

    const monarchPicker = createElement("fieldset", "monarch-picker", "");
    monarchPicker.append(createElement("legend", "", "Choisir le monarque"));
    const monarchOptions = createElement("div", "monarch-options", "");
    players.forEach((player, index) => {
        const label = createElement("label", "monarch-option", "");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "monarch";
        radio.value = String(index);
        radio.checked = index === firstMonarchIndex;
        radio.addEventListener("change", () => {
            selectMonarch(index);
            monarchOptions.querySelectorAll(".monarch-option").forEach((option, optionIndex) => {
                option.classList.toggle("is-monarch", optionIndex === index);
            });
        });
        const crown = document.createElement("img");
        crown.className = "monarch-option-crown";
        crown.src = "./UI/couronne.png";
        crown.alt = "";
        label.append(radio, createElement("span", "", player.name), crown);
        label.classList.toggle("is-monarch", index === firstMonarchIndex);
        monarchOptions.append(label);
    });
    monarchPicker.append(monarchOptions);
    container.append(monarchPicker);
    
    container.append(
        createElement("h2", "turn-title", "Débat des conseillers"),
        createElement("p", "turn-copy", `Le monarque a fait sa première estimation, mais vous pouvez encore tourner le vent en votre faveur !`)
    );


    // --- GESTION DES TIMERS ---
    const timers = createElement("div", "debate-timers", "");
    renderDebateTimerButtons(timers);
    container.append(timers);

    const resetButton = makeButton("Réinitialiser les timers", resetDebateTimers, { stepAction: false });
    resetButton.classList.add("reset-timers");
    container.append(resetButton);

}

function pauseDebateTimer() {
    if (round.activeDebateTimerIndex === null) return;

    clearDebateInterval();
    round.activeDebateTimerIndex = null;
    updateDebateTimerButtons();
}

function restartGame() {
    pauseDebateTimer();
    round.debateTimers.fill(60);
    round.activeDebateTimerIndex = null;
    document.getElementById("menuDialog").close();
    showScreen("setupPanel");
}

async function showCredits() {
    if (!await dataLoadPromise) return;

    renderCreditsCards();
    document.getElementById("menuDialog").close();
    showScreen("creditsPanel");
}

function selectMonarch(index) {
    // Chaque changement de monarque démarre un nouveau débat avec des timers complets.
    clearDebateInterval();
    round.activeDebateTimerIndex = null;
    round.debateTimers.fill(60);
    firstMonarchIndex = index;
    round.contributors = players.filter((_, playerIndex) => playerIndex !== index);

    renderDebateTimerButtons(document.querySelector(".debate-timers"));
    playSound("./SFX/trompette.ogg", 0.25);
}


function renderDebateTimerButtons(container) {
    // Genère les boutons de timer pour chaque contributeur au débat
    container.replaceChildren();
    round.contributors.forEach(contributor => {
        const index = players.indexOf(contributor);
        const button = document.createElement("button");
        button.className = "debate-timer";
        button.type = "button";
        button.id = `debateTimer${index}`;
        button.setAttribute("aria-pressed", "false");
        const avatar = document.createElement("img");
        avatar.className = "debate-timer-avatar";
        avatar.src = contributor.avatar;
        avatar.alt = "";

        const details = createElement("span", "debate-timer-details", "");
        details.append(
            createElement("span", "debate-timer-player", contributor.name),
            createElement("strong", "debate-timer-time", formatTimer(round.debateTimers[index])),
            createElement("span", "debate-timer-action", "Démarrer")
        );
        button.append(avatar, details);
        button.addEventListener("click", () => toggleDebateTimer(index));
        container.append(button);
    });
    updateDebateTimerButtons();
}

function resetDebateTimers() {
    clearDebateInterval();
    round.debateTimers.fill(60);
    round.activeDebateTimerIndex = null;
    updateDebateTimerButtons();
}

function startDebate(firstGuess) {
    round.firstGuess = firstGuess;
    round.debateTimers.fill(60);
    round.activeDebateTimerIndex = null;
    document.getElementById("matchIntroPanel").classList.add("hidden");
    document.getElementById("characterSection").classList.remove("hidden");
    document.getElementById("ragondinCharacterPanel").classList.remove("hidden");
    renderTurn();
}

function toggleDebateTimer(index) {
    if (round.debateTimers[index] === 0) return;

    clearDebateInterval();
    // Si le timer est déjà actif, on le met en pause. Sinon, on démarre le timer pour ce joueur.
    if (round.activeDebateTimerIndex === index) {
        round.activeDebateTimerIndex = null;
    } else {
        round.activeDebateTimerIndex = index;
        debateTimerInterval = setInterval(() => {
            round.debateTimers[index] = Math.max(0, round.debateTimers[index] - 1);
            // Timer fini ?
            if (round.debateTimers[index] === 0) {
                clearDebateInterval();
                round.activeDebateTimerIndex = null;
                playSound("./SFX/dingdong.ogg", 0.25);
            } else {
                updateDebateTimerSound();
            }
            updateDebateTimerButtons();
        }, 1000);
        updateDebateTimerSound();
    }
    updateDebateTimerButtons();
}

// Stop running the debate timer interval if it exists
function clearDebateInterval() {
    if (debateTimerInterval !== null) {
        clearInterval(debateTimerInterval);
        debateTimerInterval = null;
    }
    stopDebateTimerSound();
}

function updateDebateTimerSound() {
    const activeIndex = round.activeDebateTimerIndex;
    if (
        !soundEnabled ||
        debateTimerInterval === null ||
        activeIndex === null ||
        round.debateTimers[activeIndex] > 10
    ) {
        stopDebateTimerSound();
        return;
    }

    if (debateTimerSound === null) {
        debateTimerSound = new Audio("./SFX/timer.ogg");
        debateTimerSound.loop = true;
        debateTimerSound.volume = 0.15;
    }
    if (debateTimerSound.paused) {
        debateTimerSound.play().catch(error => {
            if (error.name !== "AbortError") {
                console.error("Impossible de jouer le son ./SFX/timer.ogg.", error);
            }
        });
    }
}

function stopDebateTimerSound() {
    if (debateTimerSound === null) return;

    debateTimerSound.pause();
    debateTimerSound.currentTime = 0;
}

function updateDebateTimerButtons() {
    // Met à jour l'état des boutons de timer pour chaque contributeur au débat
    round.contributors.forEach(contributor => {
        const index = players.indexOf(contributor);
        const button = document.getElementById(`debateTimer${index}`);
        if (!button) return;

        const seconds = round.debateTimers[index];
        const isActive = round.activeDebateTimerIndex === index;
        button.setAttribute("aria-pressed", String(isActive));
        button.classList.toggle("active", isActive);
        button.disabled = seconds === 0;
        button.querySelector(".debate-timer-time").textContent = formatTimer(seconds);
        button.querySelector(".debate-timer-action").textContent = seconds === 0
            ? "Terminé"
            : isActive ? "Pause" : "Démarrer";
    });
}



// --- UTILITAIRES ---
function formatTimer(seconds) {
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text;
    return element;
}

function makeButton(text, onClick, { stepAction = true } = {}) {
    const button = document.createElement("button");
    button.className = stepAction ? "button step-action" : "button";
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", onClick);
    return button;
}

// --- Gestion des boutons de paramètres ---
function updateSettingsButtons() {
    const soundButton = document.getElementById("toggleSound");
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    document.getElementById("soundIcon").src = soundEnabled ? "./UI/sound_on.png" : "./UI/sound_off.png";
    document.getElementById("soundLabel").textContent = soundEnabled ? "Son activé" : "Son désactivé";

    const vibrationButton = document.getElementById("toggleVibration");
    vibrationButton.setAttribute("aria-pressed", String(vibrationEnabled));
    document.getElementById("vibrationIcon").src = vibrationEnabled
        ? "./UI/vibration_on.png"
        : "./UI/vibration_off.png";
    document.getElementById("vibrationLabel").textContent = vibrationEnabled
        ? "Vibrations activées"
        : "Vibrations désactivées";
}


// --- Gestion des crédits ---

function renderCreditsCards() {
    const creditsCharacters = document.getElementById("creditsCharacters");
    const teamRagondin = [
        {name: "Camille Jouanet", image: "./UI/ragondin_camille.png", description: "Développement web"},
        {name: "Gabriel Sargent", image: "./UI/ragondin_roi.png", description: "Direction artistique"},
        {name: "Frédéric L. Tremblay", image: "./UI/ragondin_fred.png", description: "Game design"},
        {name: "Nolwenn Tricaud-Malherbe", image: "./UI/ragondin_nolwenn.png", description: "UI/UX"},
    ];


    creditsCharacters.replaceChildren(...teamRagondin.map(ragondin => {
        const panel = createElement("article", "character-panel", "");
        const layout = createElement("div", "character-layout", "");
        const image = document.createElement("img");
        image.src = `${ragondin.image}`;
        image.alt = ragondin.name;

        const details = createElement("div", "character-details", "");
        details.append(
            createElement("h3", "credit-character-name", ragondin.name),
            createElement("span", "description", ragondin.description)
        );

        const modifiers = document.createElement("ul");
        modifiers.append(
            createElement("li", "bonus", `Bonus : ${pickRandom(bonus).name}`),
            createElement("li", "malus", `Malus : ${pickRandom(malus).name}`)
        );
        details.append( modifiers);
        layout.append(image, details);
        panel.append(layout);
        return panel;
    }));
}


function pickRandom(items) {
    if (items.length === 0) {
        throw new Error("Aucun modificateur n’est disponible.");
    }
    return items[Math.floor(Math.random() * items.length)];
}


function playSound(soundFile, volume = 0.5) {
    if (soundEnabled) {
        const audio = new Audio(soundFile);
        audio.volume = volume;
        audio.play().catch(error => {
            console.error(`Impossible de jouer le son ${soundFile}.`, error);
        });
    }
}

// --- Gestions des données ---
async function loadJSON(name) {
    const response = await fetch(`./${name}`);
    if (!response.ok) {
        throw new Error(`Impossible de charger ${name} : ${response.status}`);
    }
    console.log(`Loaded ${name}`);
    return response.json();
}

async function loadData() {
    console.log("loading champions, bonus and malus");
    [bonus, malus, names] = await Promise.all([
        loadJSON("./data/bonus.json"),
        loadJSON("./data/malus.json"),
        loadJSON("./data/names.json")
    ]);

//     console.log("names:");
// console.log(names);
// console.log("bonus:");
// console.log(bonus);
// console.log("malus:");
// console.log(malus);
//     console.log("Loaded bonus, malus and names");
    generateName();
}

let bonus = [];
let malus = [];
let names = [];
const dataLoadPromise = loadData().then(() => true).catch(error => {
    console.error(error);
    alert("Impossible de charger les données du jeu.");
    return false;
});




function generateName(){
    const nameInputs = document.querySelectorAll('#playerNamesForm input[name="playerName"]');
    nameInputs.forEach(input => {
        const [titleIndex, firstNameIndex, adjectiveIndex] = pickRandomList(3);
        input.placeholder = [
            names[titleIndex].titre,
            names[firstNameIndex].prenom,
            names[adjectiveIndex].adjectif
        ].join(" ").replace(/\s+/g, " ").trim();
    });
}

function pickRandomList(length){
    if (names.length === 0) {
        throw new Error("Aucun nom n’est disponible pour le randomizer.");
    }

    return Array.from({ length }, () => Math.floor(Math.random() * names.length));
}