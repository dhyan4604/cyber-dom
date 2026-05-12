// --- Storage (safe on mobile/in-app browsers) ---
function createSafeStorage() {
    const memory = new Map();

    function canUse(storage) {
        if (!storage) return false;
        try {
            const k = '__cyberdom_test__';
            storage.setItem(k, '1');
            storage.removeItem(k);
            return true;
        } catch {
            return false;
        }
    }

    const primary = canUse(window.localStorage) ? window.localStorage : null;
    const secondary = !primary && canUse(window.sessionStorage) ? window.sessionStorage : null;

    const api = {
        type: primary ? 'localStorage' : secondary ? 'sessionStorage' : 'memory',
        getItem(key) {
            try {
                if (primary) return primary.getItem(key);
                if (secondary) return secondary.getItem(key);
            } catch {}
            return memory.has(key) ? memory.get(key) : null;
        },
        setItem(key, value) {
            try {
                if (primary) return primary.setItem(key, value);
                if (secondary) return secondary.setItem(key, value);
            } catch {}
            memory.set(key, String(value));
        },
        removeItem(key) {
            try {
                if (primary) return primary.removeItem(key);
                if (secondary) return secondary.removeItem(key);
            } catch {}
            memory.delete(key);
        }
    };

    if (api.type !== 'localStorage') {
        console.warn(`[CyberDom] localStorage unavailable, using ${api.type}. Data may not persist across browser restarts.`);
    }

    return api;
}

function safeJsonParse(value) {
    if (!value) return null;
    try { return JSON.parse(value); } catch { return null; }
}

const storage = createSafeStorage();

// --- Database Simulation via Storage ---
const DB_KEY = 'cyberUsers_v4';
let users = safeJsonParse(storage.getItem(DB_KEY)) || [];
let currentUser = null;

function saveUsers() {
    storage.setItem(DB_KEY, JSON.stringify(users));
}

function getUser(username) {
    return users.find(u => u.username === username);
}

// Fixed Admin Credentials
const ADMIN_ID = "admin";
const ADMIN_PASS = "admin123";

// --- Cyber FX Canvas (UI upgrade) ---
function initFXCanvas() {
    const canvas = document.getElementById('fx-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ctx || prefersReducedMotion) return;

    const state = {
        w: 0,
        h: 0,
        dpr: Math.max(1, Math.min(2, window.devicePixelRatio || 1)),
        mouse: { x: 0, y: 0, active: false },
        t: 0,
        particles: []
    };

    function resize() {
        state.w = Math.floor(window.innerWidth);
        state.h = Math.floor(window.innerHeight);
        canvas.width = Math.floor(state.w * state.dpr);
        canvas.height = Math.floor(state.h * state.dpr);
        canvas.style.width = state.w + 'px';
        canvas.style.height = state.h + 'px';
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    }

    function resetParticles() {
        const count = Math.max(40, Math.min(110, Math.floor((state.w * state.h) / 22000)));
        state.particles = Array.from({ length: count }, () => ({
            x: Math.random() * state.w,
            y: Math.random() * state.h,
            vx: (Math.random() - 0.5) * 0.25,
            vy: (Math.random() - 0.5) * 0.25,
            r: 1 + Math.random() * 1.8,
            a: 0.12 + Math.random() * 0.22
        }));
    }

    function step() {
        state.t += 1;
        ctx.clearRect(0, 0, state.w, state.h);

        // Background glow
        const g = ctx.createRadialGradient(state.w * 0.2, state.h * 0.15, 0, state.w * 0.2, state.h * 0.15, Math.max(state.w, state.h) * 0.8);
        g.addColorStop(0, 'rgba(0,240,255,0.08)');
        g.addColorStop(0.5, 'rgba(112,0,255,0.03)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, state.w, state.h);

        // Particles + links
        const linkDist = 140;
        for (let i = 0; i < state.particles.length; i++) {
            const p = state.particles[i];
            p.x += p.vx;
            p.y += p.vy;

            if (p.x < -20) p.x = state.w + 20;
            if (p.x > state.w + 20) p.x = -20;
            if (p.y < -20) p.y = state.h + 20;
            if (p.y > state.h + 20) p.y = -20;

            const mx = state.mouse.active ? state.mouse.x : state.w * 0.65;
            const my = state.mouse.active ? state.mouse.y : state.h * 0.45;
            const dxm = mx - p.x;
            const dym = my - p.y;
            const dm = Math.hypot(dxm, dym);
            const pull = Math.max(0, (220 - dm) / 220) * 0.006;
            p.vx += dxm * pull * 0.001;
            p.vy += dym * pull * 0.001;
            p.vx *= 0.995;
            p.vy *= 0.995;

            // Draw dot
            ctx.beginPath();
            ctx.fillStyle = `rgba(0,240,255,${p.a})`;
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();

            for (let j = i + 1; j < state.particles.length; j++) {
                const q = state.particles[j];
                const dx = p.x - q.x;
                const dy = p.y - q.y;
                const d = Math.hypot(dx, dy);
                if (d < linkDist) {
                    const alpha = (1 - d / linkDist) * 0.18;
                    ctx.strokeStyle = `rgba(255,0,122,${alpha})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(q.x, q.y);
                    ctx.stroke();
                }
            }
        }

        requestAnimationFrame(step);
    }

    window.addEventListener('resize', () => { resize(); resetParticles(); }, { passive: true });
    window.addEventListener('mousemove', (e) => { state.mouse.x = e.clientX; state.mouse.y = e.clientY; state.mouse.active = true; }, { passive: true });
    window.addEventListener('mouseleave', () => { state.mouse.active = false; }, { passive: true });

    resize();
    resetParticles();
    requestAnimationFrame(step);
}

// --- View Management ---
const views = {
    intro: document.getElementById('intro-view'),
    auth: document.getElementById('auth-view'),
    game: document.getElementById('game-view'),
    adminLogin: document.getElementById('admin-login-view'),
    admin: document.getElementById('admin-view')
};

function showView(viewName) {
    Object.values(views).forEach(v => v.classList.remove('active-view'));
    setTimeout(() => {
        Object.values(views).forEach(v => v.classList.add('hidden'));
        if (views[viewName]) {
            views[viewName].classList.remove('hidden');
            setTimeout(() => views[viewName].classList.add('active-view'), 50);
        }
    }, 500);
}

// --- Intro Animation ---
const introLines = [
    "Hi, I'm Dhyan Desai.",
    "I build interactive web experiences with clean UI and cyber aesthetics.",
    "CyberDom is a gamified coding challenge engine built in pure HTML, CSS, and JavaScript.",
    "Level up by typing the correct code line to complete each mission.",
    "Ready? Click “Enter CyberDom” to begin."
];
const typewriterEl = document.getElementById('typewriter-text');
const enterBtn = document.getElementById('enter-btn');

async function runIntro() {
    const session = sessionStorage.getItem('sessionUser');
    if(session) {
        if(session === 'ADMIN_SESSION') { loadAdmin(); showView('admin'); return; }
        currentUser = getUser(session);
        if(currentUser) {
            initGame(); showView('game');
            return;
        }
    }

    typewriterEl.innerHTML = '';
    for (let i = 0; i < introLines.length; i++) {
        const line = introLines[i];
        const p = document.createElement('div');
        typewriterEl.appendChild(p);
        
        for (let j = 0; j < line.length; j++) {
            p.innerHTML = line.substring(0, j + 1) + '<span class="cursor"></span>';
            await new Promise(r => setTimeout(r, 30));
        }
        p.innerHTML = line;
        await new Promise(r => setTimeout(r, 400));
    }
    enterBtn.classList.remove('hidden');
}

enterBtn.addEventListener('click', () => showView('auth'));

// --- User Auth Logic ---
let authMode = 'login';
const authTabs = document.querySelectorAll('.auth-tab');
const authTitle = document.getElementById('auth-title');
const authForm = document.getElementById('auth-form');
const errText = document.getElementById('auth-error');

authTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
        authTabs.forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        authMode = e.target.dataset.target;
        authTitle.innerText = authMode === 'login' ? 'User Login' : 'Create Account';
        errText.innerText = '';
    });
});

authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('auth-username').value.trim();
    const pass = document.getElementById('auth-password').value;
    errText.innerText = '';

    if (!user || !pass) { errText.innerText = 'Fields cannot be empty'; return; }

    if (authMode === 'signup') {
        if (getUser(user)) { errText.innerText = 'Username already exists'; return; }
        if (user.toLowerCase() === 'admin') { errText.innerText = 'Reserved username'; return; }
        
        const newUser = { username: user, password: pass, level: 1, hints: 3 };
        users.push(newUser);
        saveUsers();
        currentUser = newUser;
        sessionStorage.setItem('sessionUser', user);
        initGame();
        showView('game');
    } 
    else if (authMode === 'login') {
        const existing = getUser(user);
        if (!existing || existing.password !== pass) { errText.innerText = 'Invalid credentials'; return; }
        
        currentUser = existing;
        sessionStorage.setItem('sessionUser', user);
        initGame();
        showView('game');
    }
});

// --- Admin Auth Logic ---
const adminForm = document.getElementById('admin-login-form');
const adminErrText = document.getElementById('admin-error');

adminForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('admin-username').value.trim();
    const pass = document.getElementById('admin-password').value;
    adminErrText.innerText = '';

    if (user === ADMIN_ID && pass === ADMIN_PASS) {
        sessionStorage.setItem('sessionUser', 'ADMIN_SESSION');
        loadAdmin();
        showView('admin');
    } else {
        adminErrText.innerText = 'Access Denied: Invalid Credentials';
    }
});

document.getElementById('logout-btn').addEventListener('click', logout);
document.getElementById('admin-logout-btn').addEventListener('click', () => {
    window.location.hash = ''; // Clear hash
    logout();
});

function logout() {
    currentUser = null;
    sessionStorage.removeItem('sessionUser');
    document.getElementById('auth-username').value = '';
    document.getElementById('auth-password').value = '';
    document.getElementById('admin-username').value = '';
    document.getElementById('admin-password').value = '';
    showView('auth');
}

// --- Admin Logic ---
function loadAdmin() {
    const tbody = document.getElementById('users-tbody');
    tbody.innerHTML = '';
    
    users.forEach(u => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${u.username}</td>
            <td>${u.level}</td>
            <td>${u.hints}</td>
            <td>
                <button class="action-btn reset" onclick="resetUser('${u.username}')">Reset Lvl</button>
                <button class="action-btn" onclick="deleteUser('${u.username}')">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.resetUser = function(username) {
    const u = getUser(username);
    if(u) { u.level = 1; u.hints = 3; saveUsers(); loadAdmin(); }
}
window.deleteUser = function(username) {
    if(confirm(`Delete user ${username}?`)) {
        users = users.filter(u => u.username !== username);
        saveUsers();
        loadAdmin();
    }
}

document.getElementById('export-excel-btn').addEventListener('click', () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Username,Password,Current Level,Hints Remaining\n";
    users.forEach(u => {
        let row = `"${u.username}","${u.password}",${u.level},${u.hints}`;
        csvContent += row + "\r\n";
    });
    
    var encodedUri = encodeURI(csvContent);
    var link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "CyberDom_Users_Data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

// --- Infinite Game Engine: Gamified Templates ---
let currentTask = null;
const inputEl = document.getElementById('code-input');
const logsEl = document.getElementById('terminal-logs');
const learningTierEl = document.getElementById('learning-tier');
const trackNoteEl = document.getElementById('track-note');
const trackButtons = Array.from(document.querySelectorAll('.track-btn'));

const TRACKS = ['html', 'css', 'js'];
let selectedTrack = storage.getItem('cyberdom_selectedTrack') || 'html';

function ensureProgressShape(user) {
    if (!user) return;
    if (!user.progress || typeof user.progress !== 'object') user.progress = {};
    for (const t of TRACKS) {
        if (!Number.isFinite(user.progress[t])) user.progress[t] = 1;
    }
}

function setSelectedTrack(track) {
    if (!TRACKS.includes(track)) return;
    selectedTrack = track;
    storage.setItem('cyberdom_selectedTrack', selectedTrack);
    renderTrackUI();
    generateTask();
}

function renderTrackUI() {
    const isUnlocked = isJsUnlocked();
    for (const btn of trackButtons) {
        const t = btn.dataset.track;
        const active = t === selectedTrack;
        btn.classList.toggle('active', active);
        if (t === 'js') btn.disabled = !isUnlocked;
        else btn.disabled = false;
    }

    if (trackNoteEl) {
        if (selectedTrack === 'js' && !isUnlocked) {
            trackNoteEl.innerText = 'Complete HTML + CSS first to unlock JavaScript.';
        } else if (!isUnlocked) {
            trackNoteEl.innerText = 'Finish HTML + CSS to unlock JavaScript.';
        } else {
            trackNoteEl.innerText = '';
        }
    }
}

function getLearningTier(level) {
    // Structured learning path first, then adaptive difficulty.
    if (level <= 6) return { name: 'Basics', min: 1, max: 1 };
    if (level <= 9) return { name: 'Intermediate', min: 1, max: 2 };
    return { name: 'Advanced', min: 1, max: 3 };
}

function logTerminal(msg, type="") {
    const div = document.createElement('div');
    div.className = `log ${type}`;
    div.innerText = `> ${msg}`;
    logsEl.appendChild(div);
    logsEl.scrollTop = logsEl.scrollHeight;
}

function initGame() {
    document.getElementById('player-name').innerText = currentUser.username;
    ensureProgressShape(currentUser);
    renderTrackUI();
    updateUIFromUser();
    generateTask();
}

function updateUIFromUser() {
    document.getElementById('player-lvl').innerText = currentUser.level;
    document.getElementById('hint-count').innerText = currentUser.hints;
    if(currentUser.hints <= 0) document.getElementById('hint-btn').disabled = true;
    else document.getElementById('hint-btn').disabled = false;
}

document.getElementById('hint-btn').addEventListener('click', () => {
    const hintBox = document.getElementById('hint-box');
    if (!hintBox.classList.contains('hidden')) return;

    if (currentUser.hints > 0) {
        currentUser.hints--;
        saveUsers();
        updateUIFromUser();
        hintBox.innerText = `/* Hint: ${currentTask.hint} */`;
        hintBox.classList.remove('hidden');
        logTerminal("Hint accessed. Remaining: " + currentUser.hints);
    }
});

// 10 Rich Animated Templates for Infinite Generation
const templates = [
    {
        id: "htmlHeading",
        track: "html",
        title: "HTML Basics: Heading",
        difficulty: 1,
        generate: () => {
            return {
                file: 'index.html',
                desc: "Start with HTML fundamentals. Add an H1 heading with the text 'Hello, Dhyan' inside the container.",
                hint: "<h1>Hello, Dhyan</h1>",
                before: "<span class='t'>&lt;div</span> <span class='p'>class</span>=<span class='v'>'container'</span><span class='t'>&gt;</span>",
                after: "<span class='t'>&lt;/div&gt;</span>",
                validate: /<h1>\s*Hello,\s*Dhyan\s*<\/h1>/i,
                visual: `<div class="task-firewall" id="v-target" style="border-color: rgba(148,163,184,0.35); color: rgba(240,240,240,0.85); box-shadow:none;">CONTAINER: EMPTY</div>`,
                solve: (el) => { el.innerHTML = "CONTAINER: HEADING ADDED"; el.style.color = "#00ff88"; el.style.borderColor = "#00ff88"; }
            };
        }
    },
    {
        id: "htmlLink",
        track: "html",
        title: "HTML Basics: Link",
        difficulty: 1,
        generate: () => {
            return {
                file: 'index.html',
                desc: "Add a link (anchor tag) to your portfolio (https://dhyandesai.vercel.app/) that opens in a new tab.",
                hint: `<a href=\"https://dhyandesai.vercel.app/\" target=\"_blank\" rel=\"noopener noreferrer\">Portfolio</a>`,
                before: "<span class='t'>&lt;nav</span><span class='t'>&gt;</span>",
                after: "<span class='t'>&lt;/nav&gt;</span>",
                validate: /<a\s+[^>]*href=['"]https:\/\/dhyandesai\.vercel\.app\/['"][^>]*target=['"]_blank['"][^>]*>.*?<\/a>/i,
                visual: `<div class="task-firewall" id="v-target" style="border-color: rgba(96,165,250,0.35); color: rgba(240,240,240,0.85); box-shadow:none;">NAV: NO LINKS</div>`,
                solve: (el) => { el.innerHTML = "NAV: PORTFOLIO LINK OK"; el.style.color = "#00ff88"; el.style.borderColor = "#00ff88"; }
            };
        }
    },
    {
        id: "reactor",
        track: "css",
        title: "Reactor Cooling",
        difficulty: 1,
        generate: () => {
            const colors = ['cyan', '#00ff88', '#b026ff'];
            const c = colors[Math.floor(Math.random() * colors.length)];
            return {
                file: 'system.css',
                desc: `The core reactor is critically overheating! Change the background-color to '${c}' to activate the cooling sequence.`,
                hint: `background-color: ${c};`,
                before: "<span class='p'>.core-reactor</span> {\n  <span class='p'>width</span>: <span class='v'>100px</span>;\n  <span class='p'>height</span>: <span class='v'>100px</span>;",
                after: "}",
                validate: new RegExp(`background(-color)?\\s*:\\s*${c.replace('#','\\#')}\\s*;`, 'i'),
                visual: `<div class="task-reactor" id="v-target"></div>`,
                solve: (el) => { el.style.background = c; el.style.animation = 'none'; el.style.boxShadow = `0 0 50px ${c}`; }
            };
        }
    },
    {
        id: "laser",
        track: "css",
        title: "Laser Bypass",
        difficulty: 1,
        generate: () => {
            return {
                file: 'security.css',
                desc: "A security laser grid blocks our path. Disable it by completely removing it from the document flow using the display property.",
                hint: "display: none;",
                before: "<span class='p'>.security-lasers</span> {",
                after: "}",
                validate: /display\s*:\s*none\s*;/i,
                visual: `<div class="task-lasers" id="v-target"></div>`,
                solve: (el) => { el.style.display = 'none'; }
            };
        }
    },
    {
        id: "drone",
        track: "css",
        title: "Drone Containment",
        difficulty: 1,
        generate: () => {
            return {
                file: 'combat.css',
                desc: "Enemy sentry drones are scattered! Use flexbox to force them into the center of the containment field.",
                hint: "justify-content: center;",
                before: "<span class='p'>.containment-field</span> {\n  <span class='p'>display</span>: <span class='v'>flex</span>;",
                after: "}",
                validate: /justify-content\s*:\s*center\s*;/i,
                visual: `<div class="task-field" id="v-target"><div class="task-drone"></div><div class="task-drone"></div></div>`,
                solve: (el) => { el.style.justifyContent = 'center'; el.querySelectorAll('.task-drone').forEach(d => d.style.animation = 'none'); }
            };
        }
    },
    {
        id: "firewall",
        track: "html",
        title: "Firewall Breach",
        difficulty: 2,
        generate: () => {
            const payload = "hack-" + Math.floor(Math.random() * 999);
            return {
                file: 'network.html',
                desc: `We need a backdoor interface. Inject an HTML button element with the class '${payload}' into the firewall.`,
                hint: `<button class="${payload}"></button>`,
                before: "<span class='t'>&lt;div</span> <span class='p'>id</span>=<span class='v'>'firewall'</span><span class='t'>&gt;</span>",
                after: "<span class='t'>&lt;/div&gt;</span>",
                validate: new RegExp(`<button\\s+class=['"]${payload}['"]>.*?</button>`, 'i'),
                visual: `<div class="task-firewall" id="v-target">FIREWALL ACTIVE</div>`,
                solve: (el) => { el.innerHTML = "BREACH SUCCESS"; el.style.color = "#00ff88"; el.style.borderColor = "#00ff88"; el.style.boxShadow = "0 0 30px rgba(0, 255, 136, 0.4)"; }
            };
        }
    },
    {
        id: "shield",
        track: "css",
        title: "Shield Calibration",
        difficulty: 1,
        generate: () => {
            return {
                file: 'defense.css',
                desc: "The deflector shield is too rigid. Soften its edges to a perfect circle by setting border-radius to 50%.",
                hint: "border-radius: 50%;",
                before: "<span class='p'>.deflector-shield</span> {\n  <span class='p'>width</span>: <span class='v'>150px</span>;\n  <span class='p'>height</span>: <span class='v'>150px</span>;",
                after: "}",
                validate: /border-radius\s*:\s*50%\s*;/i,
                visual: `<div class="task-shield" id="v-target"></div>`,
                solve: (el) => { el.style.borderRadius = '50%'; el.style.boxShadow = 'inset 0 0 50px #00f0ff, 0 0 30px #00f0ff'; }
            };
        }
    },
    {
        id: "memory",
        track: "js",
        title: "Memory Allocation",
        difficulty: 2,
        generate: () => {
            const val = Math.floor(Math.random() * 5000) + 1000;
            return {
                file: 'core.js',
                desc: `The neural network is missing its target parameter. Declare a variable named 'targetNode' and set it to ${val}.`,
                hint: `let targetNode = ${val};`,
                before: "<span class='k'>function</span> <span class='v'>override</span>() {",
                after: "  <span class='k'>return</span> targetNode;\n}",
                validate: new RegExp(`(let|const|var)\\s+targetNode\\s*=\\s*${val}\\s*;`, 'i'),
                visual: `<div class="task-memory" id="v-target">ERR: NULL_NODE</div>`,
                solve: (el) => { el.innerHTML = `NODE: ${val} ALLOCATED`; el.style.color = "#00ff88"; el.style.borderLeftColor = "#00ff88"; }
            };
        }
    },
    {
        id: "cloak",
        track: "css",
        title: "Cloaking Mechanism",
        difficulty: 1,
        generate: () => {
            return {
                file: 'stealth.css',
                desc: "Our signal is exposed! Engage the cloaking device by setting opacity to 0.",
                hint: "opacity: 0;",
                before: "<span class='p'>.ship-signal</span> {",
                after: "}",
                validate: /opacity\s*:\s*0\s*;/i,
                visual: `<div class="task-signal" id="v-target">📡</div>`,
                solve: (el) => { el.style.opacity = '0'; }
            };
        }
    },
    {
        id: "warp",
        track: "css",
        title: "Warp Drive Setup",
        difficulty: 2,
        generate: () => {
            return {
                file: 'engine.css',
                desc: "The engine cores are misaligned. Use CSS Grid to split the engine room into exactly 3 equal columns.",
                hint: "grid-template-columns: 1fr 1fr 1fr;",
                before: "<span class='p'>.engine-room</span> {\n  <span class='p'>display</span>: <span class='v'>grid</span>;",
                after: "}",
                validate: /grid-template-columns\s*:\s*1fr\s+1fr\s+1fr\s*;/i,
                visual: `<div class="task-grid" id="v-target"><div class="g-core"></div><div class="g-core"></div><div class="g-core"></div></div>`,
                solve: (el) => { el.style.gridTemplateColumns = '1fr 1fr 1fr'; el.classList.add('aligned'); }
            };
        }
    },
    {
        id: "gravity",
        track: "css",
        title: "Gravity Override",
        difficulty: 1,
        generate: () => {
            return {
                file: 'physics.css',
                desc: "The cargo is floating away! Pull it down by applying a CSS transform of translateY(80px).",
                hint: "transform: translateY(80px);",
                before: "<span class='p'>.cargo-crate</span> {",
                after: "}",
                validate: /transform\s*:\s*translateY\(\s*80px\s*\)\s*;/i,
                visual: `<div class="task-cargo" id="v-target">📦</div>`,
                solve: (el) => { el.style.transform = 'translateY(20px)'; }
            };
        }
    },
    {
        id: "decrypt",
        track: "js",
        title: "Signal Decryption",
        difficulty: 2,
        generate: () => {
            const words = ['execute', 'bypass', 'override', 'connect'];
            const w = words[Math.floor(Math.random() * words.length)];
            return {
                file: 'crypto.js',
                desc: `Intercepted a string format error. Define a constant string 'payload' containing '${w}'.`,
                hint: `const payload = '${w}';`,
                before: "<span class='c'>// Injecting payload</span>\n",
                after: "<span class='v'>runSequence</span>(payload);",
                validate: new RegExp(`const\\s+payload\\s*=\\s*['"]${w}['"]\\s*;`, 'i'),
                visual: `<div class="task-decrypt" id="v-target">ENCRYPTED: ********</div>`,
                solve: (el) => { el.innerHTML = `DECRYPTED: ${w.toUpperCase()}`; el.style.color = "#00f0ff"; el.style.borderColor = "#00f0ff"; }
            };
        }
    }
];

// Curriculum per track: concept-first progression.
const CURRICULUM = {
    html: [
        "htmlHeading",
        "htmlLink",
        "firewall"
    ],
    css: [
        "reactor",
        "laser",
        "drone",
        "shield",
        "cloak",
        "gravity",
        "warp"
    ],
    js: [
        "memory",
        "decrypt"
    ]
};

function isJsUnlocked() {
    if (!currentUser) return false;
    ensureProgressShape(currentUser);
    return currentUser.progress.html > CURRICULUM.html.length && currentUser.progress.css > CURRICULUM.css.length;
}

// Wire track selector events once.
trackButtons.forEach(btn => {
    btn.addEventListener('click', () => setSelectedTrack(btn.dataset.track));
});

function generateTask() {
    const lvl = currentUser.level;
    document.getElementById('hint-box').classList.add('hidden');
    logsEl.innerHTML = '<div class="log">> System ready for input...</div>';
    inputEl.value = "";
    inputEl.disabled = false;
    
    ensureProgressShape(currentUser);

    // Enforce unlock rules: JS only after HTML + CSS curricula are completed.
    if (selectedTrack === 'js' && !isJsUnlocked()) {
        selectedTrack = 'html';
        storage.setItem('cyberdom_selectedTrack', selectedTrack);
    }

    renderTrackUI();

    // Track progression index (1-based)
    const step = currentUser.progress[selectedTrack];
    const list = CURRICULUM[selectedTrack] || [];

    // Tier is still based on overall level (for the badge), but questions are track-based.
    const tier = getLearningTier(lvl);
    if (learningTierEl) learningTierEl.innerText = tier.name;

    let template = null;

    // Concept-first: follow curriculum order within the selected track.
    if (step >= 1 && step <= list.length) {
        const id = list[step - 1];
        template = templates.find(t => t.id === id) || null;
    }

    // After finishing a track's curriculum, keep practicing that track (random within it).
    if (!template) {
        const pool = templates.filter(t => t.track === selectedTrack);
        template = (pool.length ? pool : templates)[Math.floor(Math.random() * (pool.length ? pool.length : templates.length))];
    }

    const t = template.generate();
    t.title = template.title; // Append title
    
    currentTask = t;
    renderTask(t);
}

function renderTask(t) {
    document.getElementById('task-title').innerText = t.title;
    document.getElementById('task-desc').innerText = t.desc;
    document.getElementById('task-file').innerText = t.file;
    
    document.getElementById('code-before').innerHTML = t.before;
    document.getElementById('code-after').innerHTML = t.after;
    
    const lines = (t.before.match(/\n/g)||[]).length + (t.after.match(/\n/g)||[]).length + 1;
    document.getElementById('line-numbers').innerHTML = Array.from({length: lines}, (_, i) => i + 1).join('<br>');
    
    document.getElementById('visual-stage').innerHTML = t.visual;
    inputEl.focus();
}

inputEl.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
        const val = inputEl.value.trim();
        logTerminal(`Executing: ${val}`);
        
        if (currentTask.validate.test(val)) {
            logTerminal("SYNTAX ACCEPTED.", "succ");
            currentTask.solve(document.getElementById('v-target'));
            inputEl.disabled = true;
            
            // Track progression (concept flow)
            ensureProgressShape(currentUser);
            if (TRACKS.includes(selectedTrack)) {
                currentUser.progress[selectedTrack] = (currentUser.progress[selectedTrack] || 1) + 1;
            }

            // Level up
            currentUser.level++;
            // Reward hint every 5 levels
            if (currentUser.level % 5 === 0) currentUser.hints++;
            saveUsers();
            
            setTimeout(() => {
                const overlay = document.getElementById('feedback-overlay');
                overlay.classList.remove('hidden');
                setTimeout(() => {
                    overlay.classList.add('hidden');
                    renderTrackUI();
                    updateUIFromUser();
                    generateTask();
                }, 1500);
            }, 1000);
            
        } else {
            logTerminal("ERROR: Invalid logic.", "err");
            inputEl.parentElement.style.animation = "none";
            setTimeout(() => inputEl.parentElement.style.animation = "blink 0.3s", 10);
        }
    }
});

// Boot Route Handler
window.onload = () => {
    initFXCanvas();
    if (window.location.hash === '#admin') {
        showView('adminLogin');
    } else {
        runIntro();
    }
};

window.addEventListener('hashchange', () => {
    if (window.location.hash === '#admin') {
        showView('adminLogin');
    }
});
