const DURATIONS = {
  work: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

const CIRCUMFERENCE = 2 * Math.PI * 90;

const state = {
  mode: "work",
  secondsLeft: DURATIONS.work,
  running: false,
  intervalId: null,
  sessionCount: Number(localStorage.getItem("pomodoro_sessions") || 0),
};

const timeDisplay = document.getElementById("timeDisplay");
const ringProgress = document.getElementById("ringProgress");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const sessionCountEl = document.getElementById("sessionCount");
const modeButtons = document.querySelectorAll(".mode-btn");
const alarmSound = document.getElementById("alarmSound");

ringProgress.style.strokeDasharray = CIRCUMFERENCE;
sessionCountEl.textContent = state.sessionCount;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function updateDisplay() {
  timeDisplay.textContent = formatTime(state.secondsLeft);
  const total = DURATIONS[state.mode];
  const ratio = state.secondsLeft / total;
  ringProgress.style.strokeDashoffset = CIRCUMFERENCE * (1 - ratio);
  document.title = `${formatTime(state.secondsLeft)} - ポモドーロ`;
}

function switchMode(mode, { autoStart = false } = {}) {
  state.mode = mode;
  state.secondsLeft = DURATIONS[mode];
  document.body.className = `mode-${mode}`;
  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });
  pauseTimer();
  updateDisplay();
  if (autoStart) startTimer();
}

function tick() {
  state.secondsLeft -= 1;
  updateDisplay();
  if (state.secondsLeft <= 0) {
    handleTimerComplete();
  }
}

function startTimer() {
  if (state.running) return;
  state.running = true;
  startBtn.textContent = "一時停止";
  state.intervalId = setInterval(tick, 1000);
}

function pauseTimer() {
  state.running = false;
  startBtn.textContent = "開始";
  clearInterval(state.intervalId);
}

function resetTimer() {
  pauseTimer();
  state.secondsLeft = DURATIONS[state.mode];
  updateDisplay();
}

function handleTimerComplete() {
  pauseTimer();
  playAlarm();

  if (state.mode === "work") {
    state.sessionCount += 1;
    localStorage.setItem("pomodoro_sessions", state.sessionCount);
    sessionCountEl.textContent = state.sessionCount;
    const nextMode = state.sessionCount % 4 === 0 ? "long" : "short";
    switchMode(nextMode);
  } else {
    switchMode("work");
  }
}

function playAlarm() {
  try {
    alarmSound.currentTime = 0;
    alarmSound.play();
  } catch (e) {
    /* ignore playback errors */
  }
  if (document.hidden && window.Notification && Notification.permission === "granted") {
    new Notification("ポモドーロ完了！", { body: "次のセッションを始めましょう。" });
  }
}

startBtn.addEventListener("click", () => {
  state.running ? pauseTimer() : startTimer();
});

resetBtn.addEventListener("click", resetTimer);

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => switchMode(btn.dataset.mode));
});

if (window.Notification && Notification.permission === "default") {
  Notification.requestPermission();
}

updateDisplay();
switchMode("work");

/* --- Task list --- */
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");

function loadTasks() {
  return JSON.parse(localStorage.getItem("pomodoro_tasks") || "[]");
}

function saveTasks(tasks) {
  localStorage.setItem("pomodoro_tasks", JSON.stringify(tasks));
}

function renderTasks() {
  const tasks = loadTasks();
  taskList.innerHTML = "";
  tasks.forEach((task, index) => {
    const li = document.createElement("li");
    if (task.done) li.classList.add("done");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", () => {
      const t = loadTasks();
      t[index].done = checkbox.checked;
      saveTasks(t);
      renderTasks();
    });

    const span = document.createElement("span");
    span.className = "task-text";
    span.textContent = task.text;

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "✕";
    deleteBtn.addEventListener("click", () => {
      const t = loadTasks();
      t.splice(index, 1);
      saveTasks(t);
      renderTasks();
    });

    li.append(checkbox, span, deleteBtn);
    taskList.appendChild(li);
  });
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  const tasks = loadTasks();
  tasks.push({ text, done: false });
  saveTasks(tasks);
  taskInput.value = "";
  renderTasks();
});

renderTasks();
