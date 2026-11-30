// Everything live on the page: the hero chatbox, the composer, the avatar ring and the stars.
// The chatbox text is built the same way Daybreak builds it, so what you see here is what
// people would see above your head.

const MAX_LENGTH = 144;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- formatting, same as the app ----

// "1:23" -> "¹:²³", how Now playing shows progress by default
function smallDigits(text) {
  const small = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  return text.replace(/[0-9]/g, d => small[d]);
}

// "Ryzen 9" -> "ʀʏᴢᴇɴ 9", the hardware module's small capitals
function smallCaps(text) {
  const normal = "abcdefghijklmnopqrstuvwxyz";
  const small = "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ";
  return [...text.toLowerCase()].map(ch => {
    const i = normal.indexOf(ch);
    return i >= 0 ? small[i] : ch;
  }).join("");
}

function clock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

// The Time module's default: "My time: 6:42 AM"
function myTime() {
  const now = new Date();
  let h = now.getHours();
  const ampm = h < 12 ? "AM" : "PM";
  h = h % 12 || 12;
  return `My time: ${h}:${String(now.getMinutes()).padStart(2, "0")} ${ampm}`;
}

// ---- a pretend song with pretend lyrics ----

const song = { artist: "Halcyon Lane", title: "Porchlight", duration: 228 };
const verse = [
  [0, ""],
  [6, "the street's still blue, the kettle's on"],
  [13, "your coat is where you left it"],
  [20, "leave the porchlight on for me"],
  [27, "I'll be home before the morning"],
  [34, ""],
  [40, "count the windows coming on"],
  [47, "one by one along the water"],
  [54, "leave the porchlight on for me"],
  [61, "I'll be home before the morning"],
];
const VERSE_LENGTH = 68;

const state = {
  songPos: 37 + Math.floor(Math.random() * 40),
  afk: false,
  afkSeconds: 0,
  cpu: 23, gpu: 61, gpuTemp: 64, vram: 7.2, ram: 18.6,
};

function lyricLine() {
  const t = state.songPos % VERSE_LENGTH;
  let line = verse[0][1];
  for (const [at, text] of verse) if (t >= at) line = text;
  // blank lines in a song are instrumental breaks
  return `🎤 ${line || "♪"}`;
}

function nowPlaying() {
  return `🎵 ${song.artist} - ${song.title}\n${smallDigits(`${clock(state.songPos)} / ${clock(song.duration)}`)}`;
}

function hardware() {
  return [
    `${smallCaps("Ryzen 7 7800X3D")} ${Math.round(state.cpu)}%`,
    `${smallCaps("GeForce RTX 4070")} ${Math.round(state.gpu)}% ${Math.round(state.gpuTemp)}°C`,
    `${smallCaps("VRAM")} ${state.vram.toFixed(0)}/12 GB`,
    `${smallCaps("RAM DDR5")} ${state.ram.toFixed(0)}/32 GB`,
  ].join(" ¦ ");
}

function status() {
  if (state.afk) {
    const s = state.afkSeconds;
    const took = s >= 60 ? `${Math.floor(s / 60)}ᵐ ${s % 60}ˢ` : `${s}ˢ`;
    return `💤 AFK for ${took}`;
  }
  return "💬 up early, come say hi";
}

// Joined in order, one line each, cut at VRChat's limit, like ModuleManager.Compose
function compose(parts) {
  const message = parts.filter(Boolean).join("\n");
  return { text: message.slice(0, MAX_LENGTH), length: Math.min(message.length, MAX_LENGTH), cut: message.length > MAX_LENGTH };
}

// ---- hero ----

const heroBubble = document.getElementById("hero-bubble");
const heroCount = document.getElementById("hero-count");

function renderHero() {
  const msg = compose([status(), myTime(), nowPlaying(), lyricLine()]);
  heroBubble.textContent = msg.text;
  heroCount.textContent = msg.length;
}

// ---- composer ----

const modules = [
  { id: "status", name: "Status", on: true, text: status,
    desc: "A rotating list of your own statuses, edited on the Status page. Shows an AFK message while you're AFK." },
  { id: "time", name: "Current time", on: true, text: myTime,
    desc: "Your local time, or the time in any time zone you pick." },
  { id: "media", name: "Now playing", on: true, text: nowPlaying,
    desc: "The song you're listening to, from Spotify, your browser or any other player." },
  { id: "hardware", name: "Hardware stats", on: false, text: hardware,
    desc: "Your CPU, GPU, VRAM and RAM usage, with temperatures and wattage if you want them." },
  { id: "lyrics", name: "Lyrics", on: true, text: lyricLine,
    desc: "Synced lyrics for the song you're listening to, line by line." },
];

const list = document.getElementById("modules");
const composerBubble = document.getElementById("composer-bubble");
const composerCount = document.getElementById("composer-count");

function renderModules() {
  list.replaceChildren(...modules.map((m, i) => {
    const li = document.createElement("li");
    li.className = "module" + (m.on ? "" : " off");

    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.className = "switch";
    toggle.checked = m.on;
    toggle.setAttribute("aria-label", m.name);
    toggle.addEventListener("change", () => { m.on = toggle.checked; li.classList.toggle("off", !m.on); renderComposer(); });

    const text = document.createElement("div");
    text.innerHTML = `<h3></h3><p></p>`;
    text.querySelector("h3").textContent = m.name;
    text.querySelector("p").textContent = m.desc;

    const order = document.createElement("div");
    order.className = "order";
    order.append(moveButton("↑", `Move ${m.name} up`, i, -1), moveButton("↓", `Move ${m.name} down`, i, 1));

    li.append(toggle, text, order);
    return li;
  }));
}

function moveButton(label, aria, index, by) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.setAttribute("aria-label", aria);
  const to = index + by;
  b.disabled = to < 0 || to >= modules.length;
  b.addEventListener("click", () => {
    [modules[index], modules[to]] = [modules[to], modules[index]];
    renderModules();
    renderComposer();
    // keep focus on the same button of the module that moved
    list.children[to]?.querySelectorAll(".order button")[by < 0 ? 0 : 1]?.focus();
  });
  return b;
}

function renderComposer() {
  const msg = compose(modules.filter(m => m.on).map(m => m.text()));
  composerBubble.textContent = msg.text;
  composerCount.textContent = `${msg.length} / ${MAX_LENGTH}${msg.cut ? " · cut off" : ""}`;
  composerCount.classList.toggle("over", msg.cut);
}

document.getElementById("afk-toggle").addEventListener("change", e => {
  state.afk = e.target.checked;
  state.afkSeconds = 0;
  renderComposer();
  renderHero();
});

// ---- the clock everything runs on ----

function tick() {
  state.songPos = (state.songPos + 1) % song.duration;
  if (state.afk) state.afkSeconds++;
  // wander a little, like real readings
  const wander = (v, by, min, max) => Math.min(max, Math.max(min, v + (Math.random() - 0.5) * by));
  state.cpu = wander(state.cpu, 6, 8, 70);
  state.gpu = wander(state.gpu, 8, 30, 98);
  state.gpuTemp = wander(state.gpuTemp, 1.5, 55, 78);
  state.vram = wander(state.vram, 0.3, 5, 11);
  state.ram = wander(state.ram, 0.2, 14, 26);
  renderHero();
  renderComposer();
}

// ---- avatar ring ----

const menu = {
  name: "Moth",
  children: [
    { name: "Toggle", children: [
      { name: "Hat", type: "bool" }, { name: "Glasses", type: "bool" },
      { name: "Tail", type: "bool" }, { name: "Halo", type: "bool" },
    ] },
    { name: "Clothing", children: [
      { name: "Jacket", type: "bool" }, { name: "Hoodie up", type: "bool" }, { name: "Scarf", type: "bool" },
    ] },
    { name: "Expressions", children: [
      { name: "Smile", type: "button" }, { name: "Blush", type: "button" }, { name: "Tongue", type: "button" },
    ] },
    { name: "Props", children: [
      { name: "Mug", type: "bool" }, { name: "Umbrella", type: "bool" }, { name: "Lantern", type: "bool" },
    ] },
    { name: "Hair", children: [
      { name: "Ponytail", type: "bool" }, { name: "Bun", type: "bool" }, { name: "Down", type: "bool" },
    ] },
  ],
};

const values = new Map([["Toggle/Glasses", true], ["Clothing/Jacket", true]]);
let path = [];

const svg = document.getElementById("radial");
const log = document.getElementById("log");
const NS = "http://www.w3.org/2000/svg";

function el(name, attrs = {}) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

function folder() {
  let f = menu;
  for (const name of path) f = f.children.find(c => c.name === name);
  return f;
}

// A ring segment between two angles in degrees, outer arc clockwise then inner arc back
function segment(cx, cy, r1, r2, from, to) {
  const rad = d => (d * Math.PI) / 180;
  const pt = (r, d) => `${(cx + r * Math.cos(rad(d))).toFixed(2)} ${(cy + r * Math.sin(rad(d))).toFixed(2)}`;
  const large = to - from > 180 ? 1 : 0;
  return `M ${pt(r2, from)} A ${r2} ${r2} 0 ${large} 1 ${pt(r2, to)} L ${pt(r1, to)} A ${r1} ${r1} 0 ${large} 0 ${pt(r1, from)} Z`;
}

function renderRadial() {
  const f = folder();
  const items = f.children;
  const span = 360 / items.length;
  svg.replaceChildren();

  items.forEach((item, i) => {
    const mid = -90 + i * span;
    const key = [...path, item.name].join("/");
    const isOn = item.type === "bool" && values.get(key) === true;

    const g = el("g", { class: "slice" + (isOn ? " on" : ""), tabindex: "0", role: "button" });
    g.setAttribute("aria-label", item.children ? `${item.name}, folder` : `${item.name}, ${item.type === "bool" ? (isOn ? "on" : "off") : "button"}`);
    if (item.type === "bool") g.setAttribute("aria-pressed", String(isOn));

    g.append(el("path", { d: segment(180, 180, 64, 168, mid - span / 2, mid + span / 2) }));

    const r = 118;
    const x = 180 + r * Math.cos((mid * Math.PI) / 180);
    const y = 180 + r * Math.sin((mid * Math.PI) / 180);
    const label = el("text", { x, y: y - 6 });
    label.textContent = item.name;
    const kind = el("text", { x, y: y + 10, class: "kind" });
    kind.textContent = item.children ? `${item.children.length} inside` : item.type === "bool" ? (isOn ? "on" : "off") : "hold";
    g.append(label, kind);

    activate(g, () => pick(item, key));
    svg.append(g);
  });

  const centre = el("g", { class: "centre", tabindex: path.length ? "0" : "-1", role: path.length ? "button" : "img" });
  centre.setAttribute("aria-label", path.length ? "Back" : `${menu.name}, current avatar`);
  centre.append(el("circle", { cx: 180, cy: 180, r: 56 }));
  const ct = el("text", { x: 180, y: 180 });
  ct.textContent = path.length ? "← Back" : menu.name;
  centre.append(ct);
  if (path.length) activate(centre, () => { path.pop(); renderRadial(); svg.querySelector(".slice")?.focus(); });
  svg.append(centre);
}

function activate(node, fn) {
  node.addEventListener("click", fn);
  node.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
  });
}

function pick(item, key) {
  if (item.children) {
    path.push(item.name);
    renderRadial();
    svg.querySelector(".slice")?.focus();
    return;
  }
  if (item.type === "bool") {
    set(key, !(values.get(key) === true));
    renderRadial();
    // keep focus where it was after redrawing
    [...svg.querySelectorAll(".slice")].find(s => s.getAttribute("aria-label").startsWith(item.name + ","))?.focus();
    return;
  }
  // buttons hold the value while pressed and go back on release, like a menu button in game
  set(key, true);
  setTimeout(() => set(key, false), 700);
}

function set(key, value) {
  values.set(key, value);
  const li = document.createElement("li");
  li.innerHTML = `<span></span> = <span class="val-${value}">${value}</span>`;
  li.firstChild.textContent = key;
  log.prepend(li);
  while (log.children.length > 5) log.lastChild.remove();
}

const presets = {
  rainy: { "Props/Umbrella": true, "Clothing/Jacket": true, "Clothing/Hoodie up": true, "Toggle/Hat": false, "Props/Mug": false },
  cosy: { "Clothing/Scarf": true, "Props/Mug": true, "Clothing/Hoodie up": true, "Props/Umbrella": false, "Props/Lantern": true },
  bare: null,
};

document.querySelectorAll("[data-preset]").forEach(b => b.addEventListener("click", () => {
  const preset = presets[b.dataset.preset];
  const keys = preset ? Object.keys(preset) : [...values.keys()];
  for (const key of keys) {
    const value = preset ? preset[key] : false;
    if ((values.get(key) === true) !== value) set(key, value);
  }
  renderRadial();
}));

// ---- stars ----

function stars() {
  const sky = document.querySelector(".stars");
  if (!sky) return;
  const count = innerWidth < 600 ? 45 : 90;
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    s.className = "star";
    // fewer and fainter towards the horizon
    const y = Math.pow(Math.random(), 1.6) * 85;
    s.style.left = `${Math.random() * 100}%`;
    s.style.top = `${y}%`;
    s.style.opacity = (0.9 - y / 110).toFixed(2);
    if (Math.random() < 0.15) s.style.width = s.style.height = "3px";
    s.style.setProperty("--t", `${3 + Math.random() * 5}s`);
    s.style.setProperty("--d", `${-Math.random() * 8}s`);
    sky.append(s);
  }
}

// ---- start ----

stars();
renderModules();
renderComposer();
renderHero();
renderRadial();
set("Toggle/Glasses", true);
setInterval(tick, 1000);
