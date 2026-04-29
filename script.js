const state = {
  sets: [],
  activeSetIndex: 0,
  questionIndex: 0,
  score: 0,
  answered: false,
  sound: true,
  audioContext: null
};

const els = {
  start: document.getElementById("start"),
  game: document.getElementById("game"),
  results: document.getElementById("results"),
  setList: document.getElementById("setList"),
  startButton: document.getElementById("startButton"),
  soundToggle: document.getElementById("soundToggle"),
  loadStatus: document.getElementById("loadStatus"),
  setName: document.getElementById("setName"),
  qnum: document.getElementById("qnum"),
  total: document.getElementById("total"),
  score: document.getElementById("score"),
  diagram: document.getElementById("diagram"),
  question: document.getElementById("question"),
  options: document.getElementById("options"),
  feedback: document.getElementById("feedback"),
  nextButton: document.getElementById("nextButton"),
  backButton: document.getElementById("backButton"),
  finalScore: document.getElementById("finalScore"),
  resultMessage: document.getElementById("resultMessage"),
  playAgainButton: document.getElementById("playAgainButton")
};

fetch("questions.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error("Question file could not be loaded.");
    }
    return response.json();
  })
  .then((data) => {
    state.sets = Array.isArray(data.sets) ? data.sets : [];
    if (!state.sets.length) {
      throw new Error("No question sets were found.");
    }
    renderSetList();
    els.startButton.disabled = false;
    els.startButton.textContent = "Start Set";
    els.loadStatus.textContent = "Ready.";
  })
  .catch((error) => {
    els.startButton.disabled = true;
    els.startButton.textContent = "Unavailable";
    els.loadStatus.textContent = `${error.message} Run the game from a local server if your browser blocks local JSON files.`;
  });

els.startButton.addEventListener("click", startGame);
els.nextButton.addEventListener("click", nextQuestion);
els.backButton.addEventListener("click", showStart);
els.playAgainButton.addEventListener("click", showStart);
els.soundToggle.addEventListener("click", () => {
  state.sound = !state.sound;
  els.soundToggle.textContent = state.sound ? "Sound On" : "Sound Off";
  els.soundToggle.setAttribute("aria-pressed", String(state.sound));
  playSound("tap");
});

function renderSetList() {
  els.setList.innerHTML = "";
  state.sets.forEach((set, index) => {
    const button = document.createElement("button");
    button.className = `set-card${index === state.activeSetIndex ? " selected" : ""}`;
    button.type = "button";
    button.innerHTML = `<strong>${set.name}</strong><span>${set.description}</span><small>${set.questions.length} questions</small>`;
    button.addEventListener("click", () => {
      state.activeSetIndex = index;
      playSound("tap");
      renderSetList();
    });
    els.setList.appendChild(button);
  });
}

function startGame() {
  if (!state.sets.length) return;
  unlockAudio();
  state.questionIndex = 0;
  state.score = 0;
  state.answered = false;
  els.score.textContent = "0";
  els.start.hidden = true;
  els.results.hidden = true;
  els.game.hidden = false;
  renderQuestion();
  playSound("start");
}

function showStart() {
  els.game.hidden = true;
  els.results.hidden = true;
  els.start.hidden = false;
  renderSetList();
  playSound("tap");
}

function renderQuestion() {
  const set = getActiveSet();
  const item = set.questions[state.questionIndex];
  state.answered = false;
  els.nextButton.disabled = true;
  els.setName.textContent = set.name;
  els.qnum.textContent = String(state.questionIndex + 1);
  els.total.textContent = String(set.questions.length);
  els.diagram.innerHTML = renderDiagram(item.diagram);
  els.question.textContent = item.question;
  els.feedback.textContent = "";
  els.feedback.className = "feedback";
  els.options.innerHTML = "";

  item.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.className = "option";
    button.type = "button";
    button.textContent = `${String.fromCharCode(65 + index)}. ${option}`;
    button.addEventListener("click", () => answerQuestion(index, button));
    els.options.appendChild(button);
  });
}

function answerQuestion(index, button) {
  if (state.answered) return;
  state.answered = true;
  const item = getCurrentQuestion();
  const buttons = [...els.options.querySelectorAll("button")];
  buttons.forEach((optionButton) => {
    optionButton.disabled = true;
  });

  if (index === item.answer) {
    state.score += 10;
    button.classList.add("correct");
    els.feedback.textContent = item.feedbackCorrect;
    els.feedback.classList.add("good");
    playSound("correct");
  } else {
    button.classList.add("wrong");
    buttons[item.answer].classList.add("correct");
    els.feedback.textContent = item.feedbackWrong;
    els.feedback.classList.add("bad");
    playSound("wrong");
  }

  els.score.textContent = String(state.score);
  els.nextButton.disabled = false;
  els.nextButton.textContent = state.questionIndex === getActiveSet().questions.length - 1 ? "Finish" : "Next";
}

function nextQuestion() {
  const set = getActiveSet();
  state.questionIndex += 1;
  if (state.questionIndex < set.questions.length) {
    renderQuestion();
    playSound("tap");
    return;
  }
  showResults();
}

function showResults() {
  const set = getActiveSet();
  const maxScore = set.questions.length * 10;
  const percent = Math.round((state.score / maxScore) * 100);
  els.game.hidden = true;
  els.results.hidden = false;
  els.finalScore.textContent = `${state.score} out of ${maxScore} (${percent}%)`;
  els.resultMessage.textContent = percent >= 80
    ? "Strong work. You are ready for harder earth science diagrams."
    : "Review the diagrams, then try the set again.";
  playSound(percent >= 80 ? "finish" : "wrong");
}

function getActiveSet() {
  return state.sets[state.activeSetIndex];
}

function getCurrentQuestion() {
  return getActiveSet().questions[state.questionIndex];
}

function unlockAudio() {
  if (!state.audioContext) {
    state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (state.audioContext.state === "suspended") {
    state.audioContext.resume();
  }
}

function playSound(type) {
  if (!state.sound) return;
  unlockAudio();
  const sounds = {
    start: [[220, 0.08], [330, 0.08], [440, 0.12]],
    tap: [[330, 0.05]],
    correct: [[523, 0.08], [659, 0.1], [784, 0.12]],
    wrong: [[180, 0.12], [130, 0.18]],
    finish: [[392, 0.1], [523, 0.1], [659, 0.1], [784, 0.2]]
  };
  let time = state.audioContext.currentTime;
  sounds[type].forEach(([frequency, duration]) => {
    const oscillator = state.audioContext.createOscillator();
    const gain = state.audioContext.createGain();
    oscillator.type = type === "wrong" ? "sawtooth" : "sine";
    oscillator.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.18, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain).connect(state.audioContext.destination);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
    time += duration;
  });
}

function renderDiagram(type) {
  const diagrams = {
    volcano: volcanoDiagram(),
    rocks: rockDiagram(),
    earthquake: earthquakeDiagram(),
    plateBoundary: plateBoundaryDiagram(),
    testSet4: testStyleDiagram()
  };
  return diagrams[type] || rockDiagram();
}

function volcanoDiagram() {
  return `
    <svg viewBox="0 0 680 320" role="img" aria-label="Volcano cross section">
      <rect width="680" height="320" fill="#cfe9ff"/>
      <rect y="238" width="680" height="82" fill="#6b4d3f"/>
      <polygon points="110,252 340,54 570,252" fill="#795548"/>
      <polygon points="240,252 340,78 440,252" fill="#4e342e"/>
      <path d="M340 82 C332 130 358 160 340 228" stroke="#ff7043" stroke-width="22" fill="none"/>
      <ellipse cx="340" cy="252" rx="80" ry="22" fill="#ff5722"/>
      <path d="M315 58 C325 20 363 20 374 58" fill="#5f6368"/>
      <text x="46" y="42">ash cloud</text>
      <text x="422" y="132">main vent</text>
      <text x="420" y="268">magma chamber</text>
      <line x1="128" y1="48" x2="316" y2="54" stroke="#263238"/>
      <line x1="414" y1="126" x2="358" y2="146" stroke="#263238"/>
      <line x1="520" y1="263" x2="394" y2="252" stroke="#263238"/>
    </svg>`;
}

function rockDiagram() {
  return `
    <svg viewBox="0 0 680 320" role="img" aria-label="Rock cycle diagram">
      <rect width="680" height="320" fill="#edf6ff"/>
      <circle cx="340" cy="160" r="84" fill="#ffffff" stroke="#5c6bc0" stroke-width="4"/>
      <rect x="56" y="92" width="128" height="74" rx="8" fill="#424242"/>
      <rect x="496" y="92" width="128" height="74" rx="8" fill="#d7ccc8"/>
      <rect x="276" y="230" width="128" height="58" rx="8" fill="#8d6e63"/>
      <text x="83" y="136" fill="#fff">Igneous</text>
      <text x="522" y="136">Sedimentary</text>
      <text x="296" y="266" fill="#fff">Metamorphic</text>
      <path d="M188 128 C235 95 281 93 318 115" fill="none" stroke="#1565c0" stroke-width="5" marker-end="url(#arrow)"/>
      <path d="M392 113 C434 91 477 95 492 124" fill="none" stroke="#1565c0" stroke-width="5" marker-end="url(#arrow)"/>
      <path d="M514 170 C487 226 446 254 407 260" fill="none" stroke="#1565c0" stroke-width="5" marker-end="url(#arrow)"/>
      <path d="M274 260 C226 250 184 218 157 168" fill="none" stroke="#1565c0" stroke-width="5" marker-end="url(#arrow)"/>
      <defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#1565c0"/></marker></defs>
      <text x="286" y="154">Rock Cycle</text>
    </svg>`;
}

function earthquakeDiagram() {
  return `
    <svg viewBox="0 0 680 320" role="img" aria-label="Earthquake fault diagram">
      <rect width="680" height="320" fill="#d8f0ff"/>
      <rect y="178" width="680" height="142" fill="#8d6e63"/>
      <path d="M0 232 L122 194 L220 238 L342 174 L472 234 L680 190" stroke="#3e2723" stroke-width="10" fill="none"/>
      <circle cx="342" cy="204" r="11" fill="#e53935"/>
      <circle cx="342" cy="204" r="42" fill="none" stroke="#e53935" stroke-width="3"/>
      <circle cx="342" cy="204" r="76" fill="none" stroke="#e53935" stroke-width="2"/>
      <rect x="74" y="112" width="68" height="66" fill="#90a4ae"/>
      <rect x="168" y="84" width="86" height="94" fill="#b0bec5"/>
      <text x="382" y="199">focus</text>
      <text x="386" y="94">seismic waves</text>
      <line x1="380" y1="195" x2="354" y2="204" stroke="#263238"/>
      <line x1="382" y1="98" x2="390" y2="132" stroke="#263238"/>
    </svg>`;
}

function plateBoundaryDiagram() {
  return `
    <svg viewBox="0 0 680 320" role="img" aria-label="Plate boundary diagram">
      <rect width="680" height="320" fill="#e3f2fd"/>
      <rect y="160" width="680" height="160" fill="#6d4c41"/>
      <polygon points="0,160 286,160 214,218 0,240" fill="#9e9e9e"/>
      <polygon points="680,160 394,160 466,218 680,240" fill="#bdbdbd"/>
      <path d="M322 160 C330 116 350 116 358 160" stroke="#ff7043" stroke-width="18" fill="none"/>
      <path d="M122 134 L238 134" stroke="#1565c0" stroke-width="8" marker-end="url(#plateArrowA)"/>
      <path d="M558 134 L442 134" stroke="#1565c0" stroke-width="8" marker-end="url(#plateArrowB)"/>
      <text x="270" y="72">convergent boundary</text>
      <text x="287" y="242">magma rises</text>
      <defs>
        <marker id="plateArrowA" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#1565c0"/></marker>
        <marker id="plateArrowB" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#1565c0"/></marker>
      </defs>
    </svg>`;
}

function testStyleDiagram() {
  return `
    <svg viewBox="0 0 680 320" role="img" aria-label="Test style earth changes diagram">
      <rect width="680" height="320" fill="#f8fafc"/>
      <rect x="48" y="38" width="584" height="244" rx="4" fill="#fff" stroke="#1f2937" stroke-width="3"/>
      <line x1="86" y1="214" x2="590" y2="214" stroke="#374151" stroke-width="4"/>
      <polygon points="86,214 270,214 236,250 86,268" fill="#9ca3af" stroke="#1f2937" stroke-width="2"/>
      <polygon points="590,214 406,214 440,250 590,268" fill="#d1d5db" stroke="#1f2937" stroke-width="2"/>
      <path d="M320 214 C323 174 357 174 360 214" fill="none" stroke="#ef4444" stroke-width="16"/>
      <path d="M318 166 C338 132 364 132 382 166" fill="#6b7280"/>
      <circle cx="334" cy="236" r="8" fill="#dc2626"/>
      <line x1="334" y1="236" x2="252" y2="280" stroke="#111827" stroke-width="2"/>
      <line x1="340" y1="169" x2="230" y2="118" stroke="#111827" stroke-width="2"/>
      <line x1="296" y1="214" x2="166" y2="188" stroke="#111827" stroke-width="2"/>
      <line x1="384" y1="214" x2="506" y2="188" stroke="#111827" stroke-width="2"/>
      <circle cx="230" cy="118" r="17" fill="#111827"/><text x="225" y="124" fill="#fff">A</text>
      <circle cx="166" cy="188" r="17" fill="#111827"/><text x="161" y="194" fill="#fff">B</text>
      <circle cx="506" cy="188" r="17" fill="#111827"/><text x="501" y="194" fill="#fff">C</text>
      <circle cx="252" cy="280" r="17" fill="#111827"/><text x="247" y="286" fill="#fff">D</text>
      <text x="76" y="70">Use the diagram to answer Set 4 test questions.</text>
    </svg>`;
}
