// ===== FitPulse – Fitness Tracker =====
// All data is stored on the device with localStorage (no account needed).

const DATA_KEY = "fitpulse_entries";
const GOALS_KEY = "fitpulse_goals";

// Activity types: emoji, MET value (used to estimate calories), steps per minute
const ACTIVITIES = {
  Walking:  { emoji: "🚶", met: 3.8, spm: 100 },
  Running:  { emoji: "🏃", met: 9.8, spm: 160 },
  Cycling:  { emoji: "🚴", met: 7.5, spm: 0 },
  Gym:      { emoji: "🏋️", met: 5.0, spm: 0 },
  Yoga:     { emoji: "🧘", met: 2.5, spm: 0 },
  Swimming: { emoji: "🏊", met: 7.0, spm: 0 },
  HIIT:     { emoji: "🔥", met: 8.0, spm: 40 },
  Dance:    { emoji: "💃", met: 5.5, spm: 60 },
  Steps:    { emoji: "👟", met: 0, spm: 0, hidden: true }, // used by "quick add steps"
};

const DEFAULT_GOALS = { steps: 8000, calories: 500, minutes: 30, weight: 60 };
const COLORS = { steps: "#22d3ee", calories: "#f97316", minutes: "#a3e635" };

// ---------- State ----------
let entries = load(DATA_KEY, []);
let goals = { ...DEFAULT_GOALS, ...load(GOALS_KEY, {}) };
let selectedType = "Walking";
let chartMetric = "calories";

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; }
}
function save() {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(entries));
    localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
  } catch (e) { /* storage blocked */ }
}

// Date as "YYYY-MM-DD" in the user's local time zone
function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
const fmt = (n) => Math.round(n).toLocaleString("en-IN");

// Total steps / calories / minutes for one date
function totalsFor(key) {
  return entries
    .filter((e) => e.date === key)
    .reduce((t, e) => ({
      steps: t.steps + (e.steps || 0),
      calories: t.calories + (e.calories || 0),
      minutes: t.minutes + (e.duration || 0),
    }), { steps: 0, calories: 0, minutes: 0 });
}

// Calories = MET × weight (kg) × hours
function estimateCalories(type, minutes) {
  return Math.round(ACTIVITIES[type].met * goals.weight * (minutes / 60));
}
function estimateSteps(type, minutes) {
  return Math.round(ACTIVITIES[type].spm * minutes);
}

// ---------- Dashboard ----------
function renderDashboard() {
  const hour = new Date().getHours();
  $("greeting").textContent = hour < 12 ? "Good morning ☀️" : hour < 17 ? "Good afternoon 🌤" : "Good evening 🌙";
  $("todayDate").textContent = "· " + new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });

  const today = totalsFor(dateKey());
  setRing("Steps", today.steps, goals.steps);
  setRing("Calories", today.calories, goals.calories);
  setRing("Minutes", today.minutes, goals.minutes);

  renderChart();
  renderSummary();
  $("emptyTip").classList.toggle("hidden", entries.length > 0);
}

function setRing(name, value, goal) {
  const circumference = 2 * Math.PI * 50; // r = 50
  const pct = Math.min(value / goal, 1);
  const ring = $("ring" + name);
  ring.style.strokeDashoffset = circumference * (1 - pct);
  ring.style.opacity = value > 0 ? 1 : 0; // hide the round dot when empty
  $("val" + name).textContent = fmt(value);
  $("goal" + name).textContent = pct >= 1 ? "Goal reached ✅" : `of ${fmt(goal)}`;
}

function renderChart() {
  const chart = $("weekChart");
  chart.innerHTML = "";
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = daysAgo(i);
    days.push({ d, key: dateKey(d), value: totalsFor(dateKey(d))[chartMetric] });
  }
  const goal = goals[chartMetric];
  const max = Math.max(goal, ...days.map((x) => x.value));

  days.forEach((day, i) => {
    const col = document.createElement("div");
    col.className = "bar-col";
    const pct = (day.value / max) * 100;
    col.innerHTML = `
      <span class="bar-val">${day.value ? fmt(day.value) : ""}</span>
      <div class="bar ${day.value ? "filled" : ""}" style="height:0%; --bar-color:${COLORS[chartMetric]}"></div>
      <span class="bar-day ${i === 6 ? "today" : ""}">${i === 6 ? "Today" : day.d.toLocaleDateString("en-IN", { weekday: "short" })}</span>`;
    chart.appendChild(col);
    // animate bar height after it's on screen
    requestAnimationFrame(() => (col.querySelector(".bar").style.height = `${Math.max(pct, 2) * 0.8}%`));
  });
}

function renderSummary() {
  const weekKeys = Array.from({ length: 7 }, (_, i) => dateKey(daysAgo(i)));
  const weekEntries = entries.filter((e) => weekKeys.includes(e.date));
  const workouts = weekEntries.filter((e) => e.type !== "Steps");

  $("sumWorkouts").textContent = workouts.length;
  $("sumCalories").textContent = fmt(weekEntries.reduce((s, e) => s + (e.calories || 0), 0));

  // Streak: consecutive days (ending today or yesterday) with any activity
  const activeDays = new Set(entries.map((e) => e.date));
  let streak = 0;
  let start = activeDays.has(dateKey()) ? 0 : 1;
  while (activeDays.has(dateKey(daysAgo(start + streak)))) streak++;
  $("sumStreak").textContent = `${streak} 🔥`;

  // Most frequent workout type this week
  const counts = {};
  workouts.forEach((e) => (counts[e.type] = (counts[e.type] || 0) + 1));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  $("sumFav").textContent = top ? `${ACTIVITIES[top[0]].emoji} ${top[0]}` : "–";
}

// ---------- Log form ----------
function renderTypeGrid() {
  const grid = $("typeGrid");
  grid.innerHTML = "";
  Object.entries(ACTIVITIES).forEach(([name, a]) => {
    if (a.hidden) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "type-btn" + (name === selectedType ? " active" : "");
    btn.innerHTML = `<span>${a.emoji}</span>${name}`;
    btn.addEventListener("click", () => { selectedType = name; renderTypeGrid(); updateEstimate(); });
    grid.appendChild(btn);
  });
}

function updateEstimate() {
  const mins = Number($("duration").value);
  if (!mins) {
    $("estimate").textContent = "Leave calories/steps empty and FitPulse will estimate them.";
    return;
  }
  const kcal = estimateCalories(selectedType, mins);
  const steps = estimateSteps(selectedType, mins);
  $("estimate").textContent = `Estimate: ~${fmt(kcal)} kcal${steps ? ` · ~${fmt(steps)} steps` : ""} (based on ${goals.weight} kg)`;
}

$("logForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const duration = Number($("duration").value);
  if (!duration || duration < 1) return toast("Enter a duration");
  const caloriesInput = $("calories").value;
  const stepsInput = $("steps").value;

  entries.push({
    id: Date.now().toString(36),
    type: selectedType,
    duration,
    calories: caloriesInput !== "" ? Number(caloriesInput) : estimateCalories(selectedType, duration),
    steps: stepsInput !== "" ? Number(stepsInput) : estimateSteps(selectedType, duration),
    date: $("date").value,
    note: $("note").value.trim(),
  });
  save();
  e.target.reset();
  $("date").value = dateKey();
  updateEstimate();
  toast(`${ACTIVITIES[selectedType].emoji} ${selectedType} logged!`);
  switchTab("dashboard");
});

// Quick add steps from the dashboard
document.querySelectorAll("[data-steps]").forEach((btn) =>
  btn.addEventListener("click", () => {
    const steps = Number(btn.dataset.steps);
    entries.push({ id: Date.now().toString(36), type: "Steps", duration: 0, steps, calories: Math.round(steps * 0.04), date: dateKey(), note: "Quick add" });
    save();
    renderDashboard();
    toast(`+${fmt(steps)} steps 👟`);
  })
);

// ---------- History ----------
function renderHistory() {
  const list = $("historyList");
  list.innerHTML = "";
  if (!entries.length) {
    list.innerHTML = '<p class="empty-msg">No activities logged yet.</p>';
    return;
  }
  // Newest first, grouped by date
  const sorted = [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
  let lastDate = null;
  sorted.forEach((e) => {
    if (e.date !== lastDate) {
      lastDate = e.date;
      const head = document.createElement("li");
      head.className = "day-head";
      head.textContent = e.date === dateKey() ? "Today" : new Date(e.date + "T00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      list.appendChild(head);
    }
    const a = ACTIVITIES[e.type];
    const details = [e.duration ? `${e.duration} min` : null, e.steps ? `${fmt(e.steps)} steps` : null, e.note || null].filter(Boolean).join(" · ");
    const li = document.createElement("li");
    li.className = "entry";
    li.innerHTML = `<span class="emoji">${a.emoji}</span>
      <div class="info"><strong>${e.type}</strong><small></small></div>
      <span class="kcal">${fmt(e.calories)} kcal</span>
      <button class="del" title="Delete">🗑</button>`;
    li.querySelector("small").textContent = details; // safe text
    li.querySelector(".del").addEventListener("click", () => {
      entries = entries.filter((x) => x.id !== e.id);
      save();
      renderHistory();
      toast("Entry deleted");
    });
    list.appendChild(li);
  });
}

$("clearBtn").addEventListener("click", () => {
  if (!entries.length || !confirm("Delete ALL activity data? This cannot be undone.")) return;
  entries = [];
  save();
  renderHistory();
  toast("All data cleared");
});

// ---------- Sample data (great for demos) ----------
$("demoBtn").addEventListener("click", () => {
  const plan = [
    ["Running", 30], ["Yoga", 40], ["Walking", 45], ["Gym", 50], ["Cycling", 35], ["HIIT", 20], ["Walking", 30],
  ];
  plan.forEach(([type, duration], i) => {
    const date = dateKey(daysAgo(6 - i));
    entries.push({ id: Date.now().toString(36) + i, type, duration, calories: estimateCalories(type, duration), steps: estimateSteps(type, duration), date, note: "Sample" });
    entries.push({ id: Date.now().toString(36) + "s" + i, type: "Steps", duration: 0, steps: 2500 + i * 400, calories: Math.round((2500 + i * 400) * 0.04), date, note: "Sample" });
  });
  save();
  renderDashboard();
  toast("Sample week loaded 📊");
});

// ---------- Goals ----------
$("goalsBtn").addEventListener("click", () => {
  $("gSteps").value = goals.steps;
  $("gCalories").value = goals.calories;
  $("gMinutes").value = goals.minutes;
  $("gWeight").value = goals.weight;
  $("goalsModal").classList.remove("hidden");
});
$("goalsCancel").addEventListener("click", () => $("goalsModal").classList.add("hidden"));
$("goalsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  goals = {
    steps: Number($("gSteps").value),
    calories: Number($("gCalories").value),
    minutes: Number($("gMinutes").value),
    weight: Number($("gWeight").value),
  };
  save();
  $("goalsModal").classList.add("hidden");
  renderDashboard();
  toast("Goals updated 🎯");
});

// ---------- Tabs ----------
function switchTab(name) {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.id === "tab-" + name));
  document.querySelectorAll(".bottom-nav button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  if (name === "dashboard") renderDashboard();
  if (name === "history") renderHistory();
  window.scrollTo({ top: 0 });
}
document.querySelectorAll(".bottom-nav button").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

$("chartMetric").addEventListener("click", (e) => {
  if (!e.target.dataset.metric) return;
  chartMetric = e.target.dataset.metric;
  document.querySelectorAll("#chartMetric button").forEach((b) => b.classList.toggle("active", b === e.target));
  renderChart();
});

// ---------- Toast ----------
let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}

// ---------- Start ----------
$("date").value = dateKey();
$("date").max = dateKey();
$("duration").addEventListener("input", updateEstimate);
renderTypeGrid();
renderDashboard();
