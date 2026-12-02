const options = {
  meals: Array.from({ length: 21 }, (_, index) => `${index + 1}食`),
  calories: ["減量", "体型維持", "筋肉増量", "高カロリー"],
  preference: ["高たんぱく", "低糖質", "卵なし", "牛乳なし", "豚肉なし", "魚なし"],
  appliance: ["電子レンジ", "エアフライヤー", "オーブン", "炊飯器", "フライパン"],
};

const resultOrder = ["meals", "calories", "preference", "appliance", "budget"];
const workspace = document.querySelector(".workspace");
const stageStart = document.querySelector("#stageStart");
const startButton = document.querySelector("#startButton");
const resetButton = document.querySelector("#resetButton");
const soundButton = document.querySelector("#soundButton");
const fullscreenButton = document.querySelector("#fullscreenButton");

let isRunning = false;
let soundEnabled = true;
let audioContext = null;

function randomIndex(length) {
  if (window.crypto?.getRandomValues) {
    const value = new Uint32Array(1);
    window.crypto.getRandomValues(value);
    return value[0] % length;
  }
  return Math.floor(Math.random() * length);
}

function randomValue(key) {
  if (key === "budget") {
    const value = 158 + randomIndex(31584 - 158 + 1);
    return `¥${value.toLocaleString("ja-JP")}`;
  }
  const values = options[key];
  return values[randomIndex(values.length)];
}

function lineFor(key) {
  return document.querySelector(`[data-key="${key}"]`);
}

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function initAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioContext = new AudioContextClass();
  }
  if (audioContext?.state === "suspended") audioContext.resume();
}

function tone(frequency, duration, volume = 0.018) {
  if (!soundEnabled || !audioContext) return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "square";
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

function clearResults() {
  resultOrder.forEach((key) => {
    const line = lineFor(key);
    line.className = key === "budget" ? "roulette-line budget-line" : "roulette-line";
    line.textContent = key === "budget" ? "¥?" : "?";
  });
}

function reset() {
  if (isRunning) return;
  clearResults();
  stageStart.classList.remove("is-hidden");
  startButton.textContent = "スタート";
}

async function rollLine(key, index) {
  const line = lineFor(key);
  line.classList.add("is-visible", "is-rolling");
  const startedAt = performance.now();
  let step = 0;

  while (performance.now() - startedAt < 600) {
    line.textContent = randomValue(key);
    tone(315 + (step % 5) * 32, 0.035, 0.012);
    step += 1;
    await wait(58);
  }

  line.textContent = randomValue(key);
  line.classList.remove("is-rolling");
  line.classList.add("is-settled");
  tone(560 + index * 68, 0.1, 0.03);
}

async function start() {
  if (isRunning) return;
  initAudio();
  isRunning = true;
  stageStart.classList.add("is-hidden");
  clearResults();

  for (let index = 0; index < resultOrder.length; index += 1) {
    await rollLine(resultOrder[index], index);
    await wait(100);
  }

  isRunning = false;
  startButton.textContent = "もう一度";
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await workspace.requestFullscreen();
    }
  } catch (_error) {
    fullscreenButton.blur();
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  soundButton.textContent = soundEnabled ? "♪" : "×";
  soundButton.setAttribute("aria-label", soundEnabled ? "サウンド オン" : "サウンド オフ");
  if (soundEnabled) {
    initAudio();
    tone(720, 0.1, 0.03);
  }
}

stageStart.addEventListener("click", start);
startButton.addEventListener("click", start);
resetButton.addEventListener("click", reset);
soundButton.addEventListener("click", toggleSound);
fullscreenButton.addEventListener("click", toggleFullscreen);

document.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.code === "Enter") {
    event.preventDefault();
    start();
  }
  if (event.key.toLowerCase() === "r") reset();
  if (event.key.toLowerCase() === "f") toggleFullscreen();
  if (event.key.toLowerCase() === "m") toggleSound();
});

reset();
