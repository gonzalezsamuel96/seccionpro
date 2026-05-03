const commercialSections = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240];

const resistivity = {
  copper: 0.0175,
  aluminum: 0.0285,
};

const form = document.querySelector("#calculator-form");
const resetButton = document.querySelector("#reset-button");
const saveButton = document.querySelector("#save-button");
const clearHistoryButton = document.querySelector("#clear-history-button");
const historyList = document.querySelector("#history-list");
const powerField = document.querySelector("#power-field");
const currentField = document.querySelector("#current-field");
const historyKey = "seccionpro-history";
let lastResult = null;

const fields = {
  inputMode: () => document.querySelector("input[name='inputMode']:checked").value,
  power: document.querySelector("#power"),
  current: document.querySelector("#current"),
  cosphi: document.querySelector("#cosphi"),
  phase: document.querySelector("#phase"),
  voltage: document.querySelector("#voltage"),
  distance: document.querySelector("#distance"),
  drop: document.querySelector("#drop"),
  material: document.querySelector("#material"),
  loadType: document.querySelector("#load-type"),
};

const output = {
  status: document.querySelector("#status-pill"),
  recommendedSection: document.querySelector("#recommended-section"),
  reason: document.querySelector("#reason"),
  current: document.querySelector("#metric-current"),
  drop: document.querySelector("#metric-drop"),
  volts: document.querySelector("#metric-volts"),
  minSection: document.querySelector("#metric-min-section"),
  singleSummary: document.querySelector("#single-summary"),
  threeSummary: document.querySelector("#three-summary"),
  phaseAdvice: document.querySelector("#phase-advice"),
};

function toNumber(input, fallback = 0) {
  const value = Number(input.value);
  return Number.isFinite(value) ? value : fallback;
}

function formatNumber(value, digits = 1) {
  return new Intl.NumberFormat("es-ES", {
    maximumFractionDigits: digits,
    minimumFractionDigits: value % 1 === 0 ? 0 : Math.min(digits, 1),
  }).format(value);
}

function getCurrent({ inputMode, powerKw, currentA, voltage, cosphi, phase }) {
  if (inputMode === "current") {
    return currentA;
  }

  const watts = powerKw * 1000;
  if (phase === "three") {
    return watts / (Math.sqrt(3) * voltage * cosphi);
  }

  return watts / (voltage * cosphi);
}

function getVoltageDrop({ phase, distance, current, rho, section }) {
  const multiplier = phase === "three" ? Math.sqrt(3) : 2;
  return (multiplier * distance * current * rho) / section;
}

function getMinSection({ phase, distance, current, rho, maxDropVolts }) {
  const multiplier = phase === "three" ? Math.sqrt(3) : 2;
  return (multiplier * distance * current * rho) / maxDropVolts;
}

function nextCommercialSection(minSection) {
  return commercialSections.find((section) => section >= minSection) ?? commercialSections.at(-1);
}

function setPhaseDefaultVoltage() {
  fields.voltage.value = fields.phase.value === "three" ? 400 : 230;
}

function getInputSnapshot() {
  return {
    inputMode: fields.inputMode(),
    power: fields.power.value,
    current: fields.current.value,
    cosphi: fields.cosphi.value,
    phase: fields.phase.value,
    voltage: fields.voltage.value,
    distance: fields.distance.value,
    drop: fields.drop.value,
    material: fields.material.value,
    loadType: fields.loadType.value,
  };
}

function applyInputSnapshot(snapshot) {
  document.querySelector(`input[name='inputMode'][value='${snapshot.inputMode}']`).checked = true;
  fields.power.value = snapshot.power;
  fields.current.value = snapshot.current;
  fields.cosphi.value = snapshot.cosphi;
  fields.phase.value = snapshot.phase;
  fields.voltage.value = snapshot.voltage;
  fields.distance.value = snapshot.distance;
  fields.drop.value = snapshot.drop;
  fields.material.value = snapshot.material;
  fields.loadType.value = snapshot.loadType;
  updateMode();
}

function updateMode() {
  const isPowerMode = fields.inputMode() === "power";
  powerField.classList.toggle("hidden", !isPowerMode);
  currentField.classList.toggle("hidden", isPowerMode);
  calculate();
}

function getLoadAdvice(loadType) {
  const advice = {
    general: "Comprueba protecciones, método de instalación y condiciones reales antes de ejecutar.",
    motor: "En motores revisa arranque, curva de protección y cos φ real de la placa.",
    ev: "En recarga de vehículo eléctrico revisa simultaneidad, protecciones dedicadas y normativa aplicable.",
    pump: "En bombas ten en cuenta arranque, longitud de línea y posibles bajadas de tensión.",
    lighting: "En iluminación exterior revisa longitud total, agrupamiento y protección diferencial adecuada.",
  };

  return advice[loadType];
}

function calculate() {
  const inputMode = fields.inputMode();
  const phase = fields.phase.value;
  const voltage = Math.max(toNumber(fields.voltage), 1);
  const distance = Math.max(toNumber(fields.distance), 0);
  const maxDropPercent = Math.max(toNumber(fields.drop), 0.1);
  const cosphi = Math.min(Math.max(toNumber(fields.cosphi, 1), 0.1), 1);
  const rho = resistivity[fields.material.value];
  const powerKw = Math.max(toNumber(fields.power), 0);
  const currentA = Math.max(toNumber(fields.current), 0);

  const current = getCurrent({ inputMode, powerKw, currentA, voltage, cosphi, phase });
  const maxDropVolts = voltage * (maxDropPercent / 100);
  const minSection = getMinSection({ phase, distance, current, rho, maxDropVolts });
  const recommended = nextCommercialSection(minSection);
  const actualDropVolts = getVoltageDrop({ phase, distance, current, rho, section: recommended });
  const actualDropPercent = voltage > 0 ? (actualDropVolts / voltage) * 100 : 0;
  const previousSection = commercialSections[commercialSections.indexOf(recommended) - 1];
  const previousDrop = previousSection
    ? (getVoltageDrop({ phase, distance, current, rho, section: previousSection }) / voltage) * 100
    : null;

  const singleCurrent = inputMode === "power"
    ? getCurrent({ inputMode, powerKw, currentA, voltage: 230, cosphi, phase: "single" })
    : currentA;
  const threeCurrent = inputMode === "power"
    ? getCurrent({ inputMode, powerKw, currentA, voltage: 400, cosphi, phase: "three" })
    : currentA / Math.sqrt(3);

  output.recommendedSection.textContent = `${formatNumber(recommended)} mm²`;
  output.current.textContent = `${formatNumber(current)} A`;
  output.drop.textContent = `${formatNumber(actualDropPercent, 2)}%`;
  output.volts.textContent = `${formatNumber(actualDropVolts, 2)} V`;
  output.minSection.textContent = `${formatNumber(minSection, 2)} mm²`;
  output.singleSummary.textContent = `${formatNumber(singleCurrent)} A`;
  output.threeSummary.textContent = `${formatNumber(threeCurrent)} A/fase`;

  output.status.className = "status-pill";
  if (recommended === commercialSections.at(-1) && minSection > recommended) {
    output.status.textContent = "Fuera de rango";
    output.status.classList.add("danger");
  } else if (actualDropPercent > maxDropPercent * 0.9) {
    output.status.textContent = "Al límite";
    output.status.classList.add("warn");
  } else {
    output.status.textContent = "Dentro de límite";
  }

  if (previousDrop && previousDrop > maxDropPercent) {
    output.reason.textContent = `Se recomienda ${formatNumber(recommended)} mm² porque con ${formatNumber(previousSection)} mm² la caída sería ${formatNumber(previousDrop, 2)}%, superior al ${formatNumber(maxDropPercent, 1)}%.`;
  } else {
    output.reason.textContent = `Con ${formatNumber(recommended)} mm² la caída estimada es ${formatNumber(actualDropPercent, 2)}%, dentro del límite del ${formatNumber(maxDropPercent, 1)}%.`;
  }

  const phaseTip = singleCurrent > 40 || distance >= 40
    ? "La trifásica puede interesar: reduce intensidad por fase y ayuda en líneas largas o cargas altas."
    : "La monofásica puede ser suficiente si la potencia contratada, protección y caída de tensión encajan.";
  output.phaseAdvice.textContent = `${phaseTip} ${getLoadAdvice(fields.loadType.value)}`;

  lastResult = {
    createdAt: new Date().toISOString(),
    inputs: getInputSnapshot(),
    current,
    actualDropPercent,
    actualDropVolts,
    minSection,
    recommended,
  };
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(historyKey)) ?? [];
  } catch {
    return [];
  }
}

function setHistory(items) {
  localStorage.setItem(historyKey, JSON.stringify(items.slice(0, 8)));
}

function renderHistory() {
  const items = getHistory();

  if (items.length === 0) {
    historyList.innerHTML = '<p class="empty-history">Aún no hay cálculos guardados.</p>';
    return;
  }

  historyList.innerHTML = "";
  items.forEach((item, index) => {
    const system = item.inputs.phase === "three" ? "Trifásica" : "Monofásica";
    const material = item.inputs.material === "copper" ? "Cu" : "Al";
    const date = new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(item.createdAt));
    const row = document.createElement("article");
    row.className = "history-item";
    row.innerHTML = `
      <div>
        <strong>${formatNumber(item.recommended)} mm² ${material}</strong>
        <span>${system} · ${formatNumber(item.current)} A · ${formatNumber(item.actualDropPercent, 2)}% · ${item.inputs.distance} m · ${date}</span>
      </div>
      <button class="load-history-button" type="button" data-index="${index}">Cargar</button>
    `;
    historyList.append(row);
  });
}

function saveCurrentCalculation() {
  calculate();
  const history = getHistory();
  setHistory([lastResult, ...history]);
  renderHistory();
}

document.querySelectorAll("input[name='inputMode']").forEach((input) => {
  input.addEventListener("change", updateMode);
});

fields.phase.addEventListener("change", () => {
  setPhaseDefaultVoltage();
  calculate();
});

form.addEventListener("input", calculate);
form.addEventListener("change", calculate);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  calculate();
});

resetButton.addEventListener("click", () => {
  form.reset();
  setPhaseDefaultVoltage();
  updateMode();
});

saveButton.addEventListener("click", saveCurrentCalculation);

clearHistoryButton.addEventListener("click", () => {
  setHistory([]);
  renderHistory();
});

historyList.addEventListener("click", (event) => {
  const button = event.target.closest(".load-history-button");
  if (!button) {
    return;
  }

  const item = getHistory()[Number(button.dataset.index)];
  if (item) {
    applyInputSnapshot(item.inputs);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js");
  });
}

updateMode();
renderHistory();
