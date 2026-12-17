/* D02 · Automation ROI Lab. Business case de automatizaciones con tres escenarios. */
"use strict";

const APP_ID = "automation-roi-lab";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const SCENARIOS = ["base", "conservative", "optimistic"];
const FIELDS = [
  { key: "volume", unit: "unit.cases", min: 0, max: 1000000, integer: true },
  { key: "minutes", unit: "unit.min", min: 0, max: 1440 },
  { key: "automation", unit: "%", min: 0, max: 100 },
  { key: "success", unit: "%", min: 0, max: 100 },
  { key: "hourlyCost", unit: "€/h", min: 0 },
  { key: "investment", unit: "€", min: 0 },
  { key: "monthlyCost", unit: "unit.eurMonth", min: 0 },
];
const COLORS = {
  base: "#0f6e64",
  conservative: "#8a4b00",
  optimistic: "#3b4fc4",
};
const MAX_MONEY = 1e12;

const STRINGS = {
  es: {
    "app.title": "Automation ROI Lab",
    "nav.label": "Secciones",
    "tab.inputs": "Supuestos",
    "tab.results": "Resultados",
    "tab.scenarios": "Escenarios",
    "tab.settings": "Ajustes",
    "sc.base": "Base",
    "sc.conservative": "Conservador",
    "sc.optimistic": "Optimista",
    "inputs.scenario": "Escenario que editas",
    "inputs.hint":
      "Cada escenario tiene su propia copia de los supuestos. Guardar solo cambia el escenario elegido.",
    "inputs.saved": "Supuestos del escenario «{name}» guardados.",
    "f.volume": "Volumen mensual",
    "f.minutes": "Minutos manuales por caso",
    "f.automation": "Automatización",
    "f.success": "Tasa de éxito",
    "f.hourlyCost": "Coste por hora",
    "f.investment": "Inversión inicial",
    "f.monthlyCost": "Coste recurrente mensual",
    "unit.cases": "casos/mes",
    "unit.min": "min",
    "unit.eurMonth": "€/mes",
    "err.number": "Escribe un número.",
    "err.integer": "Tiene que ser un número entero.",
    "err.range": "Valor entre {min} y {max}.",
    "err.min": "No puede ser negativo.",
    "err.max": "Valor demasiado grande.",
    "r.hours": "Horas liberadas al mes",
    "r.gross": "Ahorro bruto mensual",
    "r.net": "Ahorro neto mensual",
    "r.roi": "ROI a 12 meses",
    "r.payback": "Recuperación (payback)",
    "r.na": "N/D",
    "r.never": "Sin recuperación",
    "r.months": "{n} meses",
    "r.hoursValue": "{n} h",
    "r.notProfitable":
      "Escenario no rentable: el ahorro neto mensual es 0 o negativo, la inversión no se recupera.",
    "r.negativeRoi": "Atención: el ROI a 12 meses es negativo.",
    "r.roiNa":
      "ROI N/D: sin inversión inicial no se puede calcular un porcentaje de retorno.",
    "r.capacity":
      "Las horas liberadas son capacidad potencial, no dinero recuperado: no equivalen a una reducción real de plantilla ni a caja efectiva.",
    "r.formulas":
      "Fórmulas: H = volumen × minutos / 60 × automatización/100 × éxito/100 · Bruto = H × coste hora · Neto = bruto − coste mensual · Flujo acumulado mes m = −inversión + m × neto · ROI = (12 × neto − inversión) / inversión × 100 · Payback = inversión / neto si neto > 0. Sin redondeos intermedios; se muestran 2 decimales.",
    "r.disclaimer":
      "Estimación con supuestos editables. No es una recomendación financiera.",
    "s.compare": "Comparativa",
    "s.metric": "Indicador",
    "s.chart": "Flujo de caja acumulado, meses 0 a 12",
    "s.chartAlt":
      "Gráfico de líneas del flujo acumulado de los tres escenarios. Los valores exactos están en la tabla siguiente.",
    "s.table": "Tabla del flujo acumulado (€)",
    "s.month": "Mes",
    "s.editThis": "Editar",
  },
  en: {
    "app.title": "Automation ROI Lab",
    "nav.label": "Sections",
    "tab.inputs": "Inputs",
    "tab.results": "Results",
    "tab.scenarios": "Scenarios",
    "tab.settings": "Settings",
    "sc.base": "Base",
    "sc.conservative": "Conservative",
    "sc.optimistic": "Optimistic",
    "inputs.scenario": "Scenario you are editing",
    "inputs.hint":
      "Each scenario has its own copy of the inputs. Saving only changes the selected scenario.",
    "inputs.saved": "Inputs for «{name}» saved.",
    "f.volume": "Monthly volume",
    "f.minutes": "Manual minutes per case",
    "f.automation": "Automation",
    "f.success": "Success rate",
    "f.hourlyCost": "Cost per hour",
    "f.investment": "Upfront investment",
    "f.monthlyCost": "Recurring monthly cost",
    "unit.cases": "cases/month",
    "unit.min": "min",
    "unit.eurMonth": "€/month",
    "err.number": "Enter a number.",
    "err.integer": "Must be a whole number.",
    "err.range": "Value between {min} and {max}.",
    "err.min": "Cannot be negative.",
    "err.max": "Value too large.",
    "r.hours": "Hours freed per month",
    "r.gross": "Gross monthly saving",
    "r.net": "Net monthly saving",
    "r.roi": "12-month ROI",
    "r.payback": "Payback",
    "r.na": "N/A",
    "r.never": "No payback",
    "r.months": "{n} months",
    "r.hoursValue": "{n} h",
    "r.notProfitable":
      "Unprofitable scenario: net monthly saving is 0 or negative, the investment is not recovered.",
    "r.negativeRoi": "Warning: 12-month ROI is negative.",
    "r.roiNa":
      "ROI N/A: without upfront investment a return percentage cannot be computed.",
    "r.capacity":
      "Freed hours are potential capacity, not money recovered: they do not equal an actual headcount reduction or real cash.",
    "r.formulas":
      "Formulas: H = volume × minutes / 60 × automation/100 × success/100 · Gross = H × hourly cost · Net = gross − monthly cost · Cumulative flow month m = −investment + m × net · ROI = (12 × net − investment) / investment × 100 · Payback = investment / net if net > 0. No intermediate rounding; 2 decimals shown.",
    "r.disclaimer":
      "Estimate based on editable assumptions. Not financial advice.",
    "s.compare": "Comparison",
    "s.metric": "Metric",
    "s.chart": "Cumulative cash flow, months 0 to 12",
    "s.chartAlt":
      "Line chart of the cumulative flow of the three scenarios. Exact values are in the table below.",
    "s.table": "Cumulative flow table (€)",
    "s.month": "Month",
    "s.editThis": "Edit",
  },
};

// ---------- Estado ----------
let state = sampleState();
let dirty = false;
let current = "base";

function sampleState() {
  const base = {
    volume: 1000,
    minutes: 6,
    automation: 80,
    success: 90,
    hourlyCost: 30,
    investment: 6000,
    monthlyCost: 400,
  };
  return {
    scenarios: {
      base: { ...base },
      conservative: { ...base, automation: 60, success: 80 },
      optimistic: { ...base, automation: 90, success: 100 },
    },
  };
}

function emptyState() {
  const zero = {
    volume: 0,
    minutes: 0,
    automation: 0,
    success: 0,
    hourlyCost: 0,
    investment: 0,
    monthlyCost: 0,
  };
  return {
    scenarios: {
      base: { ...zero },
      conservative: { ...zero },
      optimistic: { ...zero },
    },
  };
}

// ---------- Cálculo (sin redondeos intermedios) ----------
function compute(s) {
  const hours =
    ((((s.volume * s.minutes) / 60) * s.automation) / 100) * (s.success / 100);
  const gross = hours * s.hourlyCost;
  const net = gross - s.monthlyCost;
  const roi =
    s.investment > 0 ? ((12 * net - s.investment) / s.investment) * 100 : null;
  const payback =
    net > 0 ? (s.investment === 0 ? 0 : s.investment / net) : null;
  const cumulative = Array.from(
    { length: 13 },
    (_, m) => -s.investment + m * net,
  );
  return { hours, gross, net, roi, payback, cumulative };
}

// ---------- Validación ----------
function validateInputs(raw, { fromImport = false } = {}) {
  const errors = {};
  const value = {};
  for (const f of FIELDS) {
    const n = fromImport
      ? typeof raw[f.key] === "number"
        ? raw[f.key]
        : null
      : Core.parseNumber(raw[f.key]);
    if (n === null || !Number.isFinite(n)) errors[f.key] = t("err.number");
    else if (f.integer && !Number.isInteger(n))
      errors[f.key] = t("err.integer");
    else if (f.max !== undefined && (n < f.min || n > f.max))
      errors[f.key] = t("err.range", {
        min: Core.int(f.min),
        max: Core.int(f.max),
      });
    else if (n < f.min) errors[f.key] = t("err.min");
    else if (n > MAX_MONEY) errors[f.key] = t("err.max");
    value[f.key] = n;
  }
  return { errors, value };
}

function validateState(data) {
  if (!Core.isObj(data) || !Core.isObj(data.scenarios))
    throw Core.dataError("scenarios");
  const scenarios = {};
  for (const sc of SCENARIOS) {
    const raw = data.scenarios[sc];
    if (!Core.isObj(raw)) throw Core.dataError(`scenarios.${sc}`);
    const { errors, value } = validateInputs(raw, { fromImport: true });
    const bad = Object.keys(errors);
    if (bad.length) throw Core.dataError(`scenarios.${sc}.${bad[0]}`);
    scenarios[sc] = value;
  }
  return { scenarios };
}

// ---------- Formatos ----------
const fmtRoi = (r) => (r === null ? t("r.na") : Core.pct(r, 2));
const fmtPayback = (r) =>
  r.payback === null
    ? t("r.never")
    : t("r.months", { n: Core.num(r.payback, 2) });
const fmtHours = (h) => t("r.hoursValue", { n: Core.num(h, 2) });

// ---------- Pintado ----------
function scenarioPicker(id, onChange) {
  return el(
    "div",
    { class: "field", style: "max-width:320px" },
    el("label", { for: id, text: t("inputs.scenario") }),
    el(
      "select",
      { id, onchange: (e) => onChange(e.target.value) },
      SCENARIOS.map((sc) =>
        el("option", {
          value: sc,
          selected: sc === current,
          text: t(`sc.${sc}`),
        }),
      ),
    ),
  );
}

function renderInputs() {
  const body = clear($("inputs-body"));
  const s = state.scenarios[current];
  const form = el("form", {
    id: "inputs-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const { errors, value } = validateInputs(Core.formValues(form));
      if (!Core.showErrors(form, errors)) return; // estado intacto
      state = { scenarios: { ...state.scenarios, [current]: value } };
      dirty = true;
      render();
      Core.toast(t("inputs.saved", { name: t(`sc.${current}`) }));
    },
  });
  append(
    form,
    el(
      "div",
      { class: "form-grid" },
      FIELDS.map((f) =>
        el(
          "div",
          { class: "field" },
          el("label", {
            for: `in-${f.key}`,
            text: `${t(f.key === "volume" ? "f.volume" : `f.${f.key}`)} (${f.unit.startsWith("unit.") ? t(f.unit) : f.unit})`,
          }),
          el("input", {
            id: `in-${f.key}`,
            name: f.key,
            inputmode: "decimal",
            value: String(s[f.key]).replace(
              ".",
              Core.getLang() === "es" ? "," : ".",
            ),
          }),
        ),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "in-save",
        text: t("common.save"),
      }),
    ),
  );
  append(body, [
    scenarioPicker("input-scenario", (v) => {
      current = v;
      render();
    }),
    el("p", { class: "muted", text: t("inputs.hint") }),
    form,
    el("p", { class: "muted", text: t("r.capacity") }),
  ]);
}

function kpi(id, label, value, kind) {
  return el(
    "div",
    { class: `kpi ${kind || ""}`, "data-kpi": id },
    el("div", { class: "label", text: label }),
    el("div", { class: "value", text: value }),
  );
}

function renderResults() {
  const body = clear($("results-body"));
  const r = compute(state.scenarios[current]);
  const warnings = [];
  if (r.net <= 0)
    warnings.push(
      el("p", {
        class: "notice bad",
        role: "alert",
        text: t("r.notProfitable"),
      }),
    );
  if (r.roi !== null && r.roi < 0)
    warnings.push(el("p", { class: "notice warn", text: t("r.negativeRoi") }));
  if (r.roi === null)
    warnings.push(el("p", { class: "notice", text: t("r.roiNa") }));
  append(body, [
    scenarioPicker("result-scenario", (v) => {
      current = v;
      render();
    }),
    el(
      "div",
      { class: "kpis" },
      kpi("hours", t("r.hours"), fmtHours(r.hours)),
      kpi("gross", t("r.gross"), Core.eur(r.gross)),
      kpi("net", t("r.net"), Core.eur(r.net), r.net > 0 ? "ok" : "bad"),
      kpi(
        "roi",
        t("r.roi"),
        fmtRoi(r.roi),
        r.roi !== null && r.roi < 0 ? "bad" : "",
      ),
      kpi("payback", t("r.payback"), fmtPayback(r)),
    ),
    warnings,
    el("p", { class: "notice", text: t("r.capacity") }),
    el("p", { class: "muted", text: t("r.formulas") }),
    el("p", { class: "muted", text: t("r.disclaimer") }),
  ]);
}

function chart(results) {
  const W = 640;
  const H = 300;
  const pad = { l: 72, r: 16, t: 16, b: 36 };
  const all = SCENARIOS.flatMap((sc) => results[sc].cumulative);
  let lo = Math.min(0, ...all);
  let hi = Math.max(0, ...all);
  if (hi === lo) hi = lo + 1;
  const x = (m) => pad.l + (m / 12) * (W - pad.l - pad.r);
  const y = (v) => pad.t + ((hi - v) / (hi - lo)) * (H - pad.t - pad.b);
  const ns = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs, ...kids) => {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs || {}))
      n.setAttribute(k, String(v));
    for (const k of kids)
      n.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return n;
  };
  const root = svg("svg", {
    viewBox: `0 0 ${W} ${H}`,
    class: "chart",
    role: "img",
    "aria-label": t("s.chartAlt"),
    id: "flow-chart",
  });
  const ticks = 5;
  for (let i = 0; i <= ticks; i++) {
    const v = lo + ((hi - lo) * i) / ticks;
    root.append(
      svg("line", {
        x1: pad.l,
        x2: W - pad.r,
        y1: y(v),
        y2: y(v),
        stroke: "#e3e6eb",
      }),
    );
    root.append(
      svg(
        "text",
        {
          x: pad.l - 6,
          y: y(v) + 4,
          "text-anchor": "end",
          "font-size": 11,
          fill: "#555b66",
        },
        Core.eur(v).replace(/,00(?=\s|$)/, ""),
      ),
    );
  }
  root.append(
    svg("line", {
      x1: pad.l,
      x2: W - pad.r,
      y1: y(0),
      y2: y(0),
      stroke: "#16181d",
      "stroke-width": 1.2,
    }),
  );
  for (let m = 0; m <= 12; m += 2)
    root.append(
      svg(
        "text",
        {
          x: x(m),
          y: H - 12,
          "text-anchor": "middle",
          "font-size": 11,
          fill: "#555b66",
        },
        String(m),
      ),
    );
  for (const sc of SCENARIOS) {
    const pts = results[sc].cumulative
      .map((v, m) => `${x(m).toFixed(1)},${y(v).toFixed(1)}`)
      .join(" ");
    root.append(
      svg("polyline", {
        points: pts,
        fill: "none",
        stroke: COLORS[sc],
        "stroke-width": 2.5,
        "data-scenario": sc,
      }),
    );
  }
  return root;
}

function renderScenarios() {
  const body = clear($("scenarios-body"));
  const results = Object.fromEntries(
    SCENARIOS.map((sc) => [sc, compute(state.scenarios[sc])]),
  );
  const rows = [
    ["f.volume", (sc) => Core.int(state.scenarios[sc].volume)],
    ["f.minutes", (sc) => Core.num(state.scenarios[sc].minutes, 2)],
    ["f.automation", (sc) => Core.pct(state.scenarios[sc].automation, 2)],
    ["f.success", (sc) => Core.pct(state.scenarios[sc].success, 2)],
    ["f.hourlyCost", (sc) => Core.eur(state.scenarios[sc].hourlyCost)],
    ["f.investment", (sc) => Core.eur(state.scenarios[sc].investment)],
    ["f.monthlyCost", (sc) => Core.eur(state.scenarios[sc].monthlyCost)],
    ["r.hours", (sc) => fmtHours(results[sc].hours)],
    ["r.gross", (sc) => Core.eur(results[sc].gross)],
    ["r.net", (sc) => Core.eur(results[sc].net)],
    ["r.roi", (sc) => fmtRoi(results[sc].roi)],
    ["r.payback", (sc) => fmtPayback(results[sc])],
  ];
  append(body, [
    el(
      "div",
      { class: "card" },
      el("h3", { text: t("s.compare") }),
      el(
        "div",
        { class: "table-wrap" },
        el(
          "table",
          { id: "compare-table" },
          el(
            "thead",
            null,
            el(
              "tr",
              null,
              el("th", { scope: "col", text: t("s.metric") }),
              SCENARIOS.map((sc) =>
                el(
                  "th",
                  { scope: "col", class: "num" },
                  t(`sc.${sc}`),
                  " ",
                  el("button", {
                    type: "button",
                    class: "small",
                    "aria-label": `${t("s.editThis")} ${t(`sc.${sc}`)}`,
                    text: t("s.editThis"),
                    onclick: () => {
                      current = sc;
                      render();
                      Core.showTab("inputs");
                    },
                  }),
                ),
              ),
            ),
          ),
          el(
            "tbody",
            null,
            rows.map(([key, fn]) =>
              el(
                "tr",
                { "data-row": key },
                el("th", { scope: "row", text: t(key) }),
                SCENARIOS.map((sc) =>
                  el("td", { class: "num", "data-sc": sc, text: fn(sc) }),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
    el(
      "div",
      { class: "card" },
      el("h3", { text: t("s.chart") }),
      el(
        "div",
        { class: "toolbar", "aria-hidden": "true" },
        SCENARIOS.map((sc) =>
          el(
            "span",
            {
              class: "badge",
              style: `color:${COLORS[sc]};border:2px solid ${COLORS[sc]};background:#fff`,
            },
            `— ${t(`sc.${sc}`)}`,
          ),
        ),
      ),
      chart(results),
      el("h3", { text: t("s.table") }),
      el(
        "div",
        { class: "table-wrap" },
        el(
          "table",
          { id: "flow-table" },
          el(
            "thead",
            null,
            el(
              "tr",
              null,
              el("th", { scope: "col", text: t("s.month") }),
              SCENARIOS.map((sc) =>
                el("th", { scope: "col", class: "num", text: t(`sc.${sc}`) }),
              ),
            ),
          ),
          el(
            "tbody",
            null,
            Array.from({ length: 13 }, (_, m) =>
              el(
                "tr",
                { "data-month": m },
                el("th", { scope: "row", text: String(m) }),
                SCENARIOS.map((sc) =>
                  el("td", {
                    class: "num",
                    "data-sc": sc,
                    text: Core.eur(results[sc].cumulative[m]),
                  }),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
    el("p", { class: "notice", text: t("r.capacity") }),
  ]);
}

const settingsApp = {
  id: APP_ID,
  version: APP_VERSION,
  isDirty: () => dirty,
  exportData: () => {
    dirty = false;
    return JSON.parse(JSON.stringify(state));
  },
  importData: (data, { dryRun }) => {
    const next = validateState(data);
    if (dryRun) return;
    state = next;
    dirty = false;
    render();
  },
  loadSample: () => {
    state = sampleState();
    dirty = false;
    current = "base";
    render();
  },
  reset: () => {
    state = emptyState();
    dirty = false;
    current = "base";
    render();
  },
};

function render() {
  renderInputs();
  renderResults();
  renderScenarios();
  Core.settingsBlock($("settings-body"), settingsApp);
}

Core.init({ strings: STRINGS, render });
Core.setupTabs();
