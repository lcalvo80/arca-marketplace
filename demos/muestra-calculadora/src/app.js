/* M06 · Calculadora. Muestra de la prueba de portabilidad POR-01: dos números,
 * cuatro operaciones, errores claros e historial. */

const APP_ID = "muestra-calculadora";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const OPS = ["add", "sub", "mul", "div"];
const SYMBOL = { add: "+", sub: "−", mul: "×", div: "÷" };
const MAX_ABS = 1e15;
const MAX_HISTORY = 50;

const STRINGS = {
  es: {
    "app.title": "Calculadora",
    "nav.label": "Secciones",
    "tab.calc": "Calcular",
    "tab.history": "Historial",
    "tab.settings": "Ajustes",
    "f.a": "Primer número",
    "f.b": "Segundo número",
    "f.op": "Operación",
    "op.add": "Sumar (+)",
    "op.sub": "Restar (−)",
    "op.mul": "Multiplicar (×)",
    "op.div": "Dividir (÷)",
    "btn.calc": "Calcular",
    "btn.clear": "Limpiar",
    "r.result": "Resultado",
    "r.none": "—",
    "r.hint":
      "Admite decimales con coma o punto. El resultado se redondea a 10 decimales.",
    "err.number": "Escribe un número.",
    "err.zero": "No se puede dividir entre cero.",
    "err.big": "El resultado es demasiado grande.",
    "h.empty": "Todavía no hay operaciones.",
    "h.operation": "Operación",
    "h.result": "Resultado",
    "h.clear": "Borrar historial",
    "h.confirmClear": "¿Borrar todo el historial?",
    "h.cleared": "Historial borrado.",
    "h.limit": "Se guardan las {n} últimas operaciones.",
  },
  en: {
    "app.title": "Calculator",
    "nav.label": "Sections",
    "tab.calc": "Calculate",
    "tab.history": "History",
    "tab.settings": "Settings",
    "f.a": "First number",
    "f.b": "Second number",
    "f.op": "Operation",
    "op.add": "Add (+)",
    "op.sub": "Subtract (−)",
    "op.mul": "Multiply (×)",
    "op.div": "Divide (÷)",
    "btn.calc": "Calculate",
    "btn.clear": "Clear",
    "r.result": "Result",
    "r.none": "—",
    "r.hint":
      "Decimals with comma or point. The result is rounded to 10 decimals.",
    "err.number": "Enter a number.",
    "err.zero": "You cannot divide by zero.",
    "err.big": "The result is too large.",
    "h.empty": "No operations yet.",
    "h.operation": "Operation",
    "h.result": "Result",
    "h.clear": "Clear history",
    "h.confirmClear": "Clear the whole history?",
    "h.cleared": "History cleared.",
    "h.limit": "The last {n} operations are kept.",
  },
};

/** Redondea a 10 decimales para que 0,1 + 0,2 dé 0,3. */
const round = (n) => Math.round(n * 1e10) / 1e10 + 0;

function compute(a, b, op) {
  if (op === "div" && b === 0) return { error: "err.zero" };
  const raw =
    op === "add" ? a + b : op === "sub" ? a - b : op === "mul" ? a * b : a / b;
  if (!Number.isFinite(raw) || Math.abs(raw) > MAX_ABS)
    return { error: "err.big" };
  return { value: round(raw) };
}

function fmt(n) {
  return new Intl.NumberFormat(Core.locale(), {
    maximumFractionDigits: 10,
    useGrouping: true,
  }).format(n);
}

function emptyState() {
  return { a: "", b: "", op: "add", result: null, history: [] };
}

function sampleState() {
  return {
    a: "12",
    b: "5",
    op: "add",
    result: 17,
    history: [
      { a: 12, b: 5, op: "add", result: 17 },
      { a: 7, b: 3, op: "mul", result: 21 },
    ],
  };
}

let state = sampleState();
let dirty = false;

function validateState(data) {
  if (!Core.isObj(data)) throw Core.dataError("data");
  const { a, b, op, result, history } = data;
  if (!Core.isStr(a, 0, 30) || !Core.isStr(b, 0, 30))
    throw Core.dataError("a/b");
  if (!OPS.includes(op)) throw Core.dataError("op");
  if (result !== null && !(typeof result === "number" && isFinite(result)))
    throw Core.dataError("result");
  if (!Array.isArray(history) || history.length > MAX_HISTORY)
    throw Core.dataError("history");
  const rows = history.map((h, i) => {
    const ok =
      Core.isObj(h) &&
      OPS.includes(h.op) &&
      [h.a, h.b, h.result].every((n) => typeof n === "number" && isFinite(n));
    if (!ok) throw Core.dataError(`history[${i}]`);
    const check = compute(h.a, h.b, h.op);
    if (check.error || check.value !== h.result)
      throw Core.dataError(`history[${i}].result`);
    return { a: h.a, b: h.b, op: h.op, result: h.result };
  });
  return { a, b, op, result, history: rows };
}

function renderCalc() {
  const body = clear($("calc-body"));
  const form = el("form", {
    id: "calc-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const v = Core.formValues(form);
      const a = Core.parseNumber(v.a);
      const b = Core.parseNumber(v.b);
      const errors = {};
      if (a === null) errors.a = t("err.number");
      if (b === null) errors.b = t("err.number");
      let out = null;
      if (!errors.a && !errors.b) {
        out = compute(a, b, v.op);
        if (out.error)
          errors[out.error === "err.zero" ? "b" : "a"] = t(out.error);
      }
      if (!Core.showErrors(form, errors)) return; // estado intacto
      state = {
        a: v.a.trim(),
        b: v.b.trim(),
        op: v.op,
        result: out.value,
        history: [
          { a, b, op: v.op, result: out.value },
          ...state.history,
        ].slice(0, MAX_HISTORY),
      };
      dirty = true;
      render();
    },
  });
  const field = (name) =>
    el(
      "div",
      { class: "field" },
      el("label", { for: `in-${name}`, text: t(`f.${name}`) }),
      el("input", {
        id: `in-${name}`,
        name,
        inputmode: "decimal",
        autocomplete: "off",
        value: state[name],
      }),
    );
  append(
    form,
    el(
      "div",
      { class: "form-grid" },
      field("a"),
      el(
        "div",
        { class: "field" },
        el("label", { for: "in-op", text: t("f.op") }),
        el(
          "select",
          { id: "in-op", name: "op" },
          OPS.map((op) =>
            el("option", {
              value: op,
              selected: op === state.op,
              text: t(`op.${op}`),
            }),
          ),
        ),
      ),
      field("b"),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "btn-calc",
        text: t("btn.calc"),
      }),
      el("button", {
        type: "button",
        id: "btn-clear",
        text: t("btn.clear"),
        onclick: () => {
          state = { ...state, a: "", b: "", op: "add", result: null };
          dirty = true;
          render();
        },
      }),
    ),
  );
  append(body, [
    form,
    el(
      "div",
      { class: "kpis" },
      el(
        "div",
        { class: "kpi", "data-kpi": "result", "aria-live": "polite" },
        el("div", { class: "label", text: t("r.result") }),
        el("div", {
          class: "value",
          text: state.result === null ? t("r.none") : fmt(state.result),
        }),
      ),
    ),
    el("p", { class: "muted", text: t("r.hint") }),
  ]);
}

function renderHistory() {
  const body = clear($("history-body"));
  if (state.history.length === 0) {
    append(body, el("p", { class: "empty", text: t("h.empty") }));
    return;
  }
  append(body, [
    el(
      "div",
      { class: "table-wrap" },
      el(
        "table",
        { id: "history-table" },
        el(
          "thead",
          null,
          el(
            "tr",
            null,
            el("th", { scope: "col", text: t("h.operation") }),
            el("th", { scope: "col", class: "num", text: t("h.result") }),
          ),
        ),
        el(
          "tbody",
          null,
          state.history.map((h) =>
            el(
              "tr",
              null,
              el("td", {
                text: `${fmt(h.a)} ${SYMBOL[h.op]} ${fmt(h.b)}`,
              }),
              el("td", { class: "num", text: fmt(h.result) }),
            ),
          ),
        ),
      ),
    ),
    el("p", { class: "muted", text: t("h.limit", { n: MAX_HISTORY }) }),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "button",
        id: "btn-clear-history",
        class: "danger",
        text: t("h.clear"),
        onclick: async () => {
          const ok = await Core.confirmDialog(t("h.confirmClear"), {
            danger: true,
          });
          if (!ok) return;
          state = { ...state, history: [] };
          dirty = true;
          render();
          Core.toast(t("h.cleared"));
        },
      }),
    ),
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
    render();
  },
  reset: () => {
    state = emptyState();
    dirty = false;
    render();
  },
};

function render() {
  renderCalc();
  renderHistory();
  Core.settingsBlock($("settings-body"), settingsApp);
}

Core.init({ strings: STRINGS, render });
Core.setupTabs();
