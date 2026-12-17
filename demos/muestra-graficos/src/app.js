/* M07 · Gráfico de barras. Muestra de la prueba de portabilidad POR-01: una
 * tabla de valores que se dibuja como barras, con totales y orden. */

const APP_ID = "muestra-graficos";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const MAX_ROWS = 20;
const MAX_VALUE = 1e9;
const SORTS = ["none", "desc", "asc"];

const STRINGS = {
  es: {
    "app.title": "Gráfico de barras",
    "nav.label": "Secciones",
    "tab.data": "Datos",
    "tab.chart": "Gráfico",
    "tab.settings": "Ajustes",
    "f.title": "Título del gráfico",
    "f.unit": "Unidad (opcional)",
    "f.label": "Etiqueta",
    "f.value": "Valor",
    "btn.saveMeta": "Guardar título",
    "btn.add": "Añadir fila",
    "d.empty": "Todavía no hay datos. Añade la primera fila.",
    "d.max": "Máximo {n} filas.",
    "d.full": "Ya hay {n} filas: borra alguna para añadir otra.",
    "d.added": "Fila «{label}» añadida.",
    "d.deleted": "Fila «{label}» borrada.",
    "d.confirmDelete": "¿Borrar la fila «{label}»?",
    "err.label": "Escribe una etiqueta (máximo 40 caracteres).",
    "err.title": "Máximo 60 caracteres.",
    "err.unit": "Máximo 10 caracteres.",
    "err.number": "Escribe un número.",
    "err.range": "Valor entre 0 y 1.000.000.000.",
    "c.total": "Total",
    "c.max": "Máximo",
    "c.avg": "Media",
    "c.count": "Filas",
    "c.sort": "Orden",
    "sort.none": "Como en la tabla",
    "sort.desc": "De mayor a menor",
    "sort.asc": "De menor a mayor",
    "c.empty": "Sin datos que dibujar.",
    "c.untitled": "Sin título",
  },
  en: {
    "app.title": "Bar chart",
    "nav.label": "Sections",
    "tab.data": "Data",
    "tab.chart": "Chart",
    "tab.settings": "Settings",
    "f.title": "Chart title",
    "f.unit": "Unit (optional)",
    "f.label": "Label",
    "f.value": "Value",
    "btn.saveMeta": "Save title",
    "btn.add": "Add row",
    "d.empty": "No data yet. Add the first row.",
    "d.max": "Up to {n} rows.",
    "d.full": "There are already {n} rows: delete one to add another.",
    "d.added": "Row “{label}” added.",
    "d.deleted": "Row “{label}” deleted.",
    "d.confirmDelete": "Delete the row “{label}”?",
    "err.label": "Enter a label (up to 40 characters).",
    "err.title": "Up to 60 characters.",
    "err.unit": "Up to 10 characters.",
    "err.number": "Enter a number.",
    "err.range": "Value between 0 and 1,000,000,000.",
    "c.total": "Total",
    "c.max": "Maximum",
    "c.avg": "Average",
    "c.count": "Rows",
    "c.sort": "Order",
    "sort.none": "As in the table",
    "sort.desc": "Largest first",
    "sort.asc": "Smallest first",
    "c.empty": "No data to draw.",
    "c.untitled": "Untitled",
  },
};

function emptyState() {
  return { title: "", unit: "", sort: "none", rows: [] };
}

function sampleState() {
  return {
    title: "Ventas por mes",
    unit: "€",
    sort: "none",
    rows: [
      { label: "Enero", value: 1200 },
      { label: "Febrero", value: 950 },
      { label: "Marzo", value: 1430 },
      { label: "Abril", value: 800 },
    ],
  };
}

let state = sampleState();
let dirty = false;

function validValue(n) {
  return typeof n === "number" && isFinite(n) && n >= 0 && n <= MAX_VALUE;
}

function validateState(data) {
  if (!Core.isObj(data)) throw Core.dataError("data");
  const { title, unit, sort, rows } = data;
  if (!Core.isStr(title, 0, 60)) throw Core.dataError("title");
  if (!Core.isStr(unit, 0, 10)) throw Core.dataError("unit");
  if (!SORTS.includes(sort)) throw Core.dataError("sort");
  if (!Array.isArray(rows) || rows.length > MAX_ROWS)
    throw Core.dataError("rows");
  const clean = rows.map((r, i) => {
    if (!Core.isObj(r) || !Core.isStr(r.label, 1, 40) || !validValue(r.value))
      throw Core.dataError(`rows[${i}]`);
    return { label: r.label, value: r.value };
  });
  return { title, unit, sort, rows: clean };
}

const fmt = (n) =>
  new Intl.NumberFormat(Core.locale(), {
    maximumFractionDigits: 2,
    useGrouping: true,
  }).format(n);
const withUnit = (n) => (state.unit ? `${fmt(n)} ${state.unit}` : fmt(n));

function stats(rows) {
  if (rows.length === 0) return null;
  const total = rows.reduce((s, r) => s + r.value, 0);
  const max = rows.reduce((m, r) => (r.value > m.value ? r : m), rows[0]);
  return { total, max, avg: total / rows.length, count: rows.length };
}

function sorted(rows) {
  if (state.sort === "none") return rows;
  const dir = state.sort === "desc" ? -1 : 1;
  // Orden estable: a igual valor, se respeta el de la tabla.
  return rows
    .map((r, i) => [r, i])
    .sort((a, b) => dir * (a[0].value - b[0].value) || a[1] - b[1])
    .map(([r]) => r);
}

function renderData() {
  const body = clear($("data-body"));
  const meta = el("form", {
    id: "meta-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const v = Core.formValues(meta);
      const errors = {};
      if (v.title.trim().length > 60) errors.title = t("err.title");
      if (v.unit.trim().length > 10) errors.unit = t("err.unit");
      if (!Core.showErrors(meta, errors)) return;
      state = { ...state, title: v.title.trim(), unit: v.unit.trim() };
      dirty = true;
      render();
    },
  });
  append(
    meta,
    el(
      "div",
      { class: "form-grid" },
      el(
        "div",
        { class: "field" },
        el("label", { for: "in-title", text: t("f.title") }),
        el("input", { id: "in-title", name: "title", value: state.title }),
      ),
      el(
        "div",
        { class: "field" },
        el("label", { for: "in-unit", text: t("f.unit") }),
        el("input", { id: "in-unit", name: "unit", value: state.unit }),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        id: "btn-save-meta",
        text: t("btn.saveMeta"),
      }),
    ),
  );

  const add = el("form", {
    id: "row-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const v = Core.formValues(add);
      const label = v.label.trim();
      const value = Core.parseNumber(v.value);
      const errors = {};
      if (state.rows.length >= MAX_ROWS)
        errors._ = t("d.full", { n: MAX_ROWS });
      if (!label || label.length > 40) errors.label = t("err.label");
      if (value === null) errors.value = t("err.number");
      else if (!validValue(value)) errors.value = t("err.range");
      if (!Core.showErrors(add, errors)) return; // estado intacto
      state = { ...state, rows: [...state.rows, { label, value }] };
      dirty = true;
      render();
      Core.toast(t("d.added", { label }));
    },
  });
  append(
    add,
    el(
      "div",
      { class: "form-grid" },
      el(
        "div",
        { class: "field" },
        el("label", { for: "in-label", text: t("f.label") }),
        el("input", { id: "in-label", name: "label", maxlength: 40 }),
      ),
      el(
        "div",
        { class: "field" },
        el("label", { for: "in-value", text: t("f.value") }),
        el("input", { id: "in-value", name: "value", inputmode: "decimal" }),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "btn-add-row",
        text: t("btn.add"),
      }),
    ),
    el("p", { class: "muted", text: t("d.max", { n: MAX_ROWS }) }),
  );

  const table =
    state.rows.length === 0
      ? el("p", { class: "empty", text: t("d.empty") })
      : el(
          "div",
          { class: "table-wrap" },
          el(
            "table",
            { id: "rows-table" },
            el(
              "thead",
              null,
              el(
                "tr",
                null,
                el("th", { scope: "col", text: t("f.label") }),
                el("th", { scope: "col", class: "num", text: t("f.value") }),
                el("th", { scope: "col", text: t("common.actions") }),
              ),
            ),
            el(
              "tbody",
              null,
              state.rows.map((r, i) =>
                el(
                  "tr",
                  { "data-index": i },
                  el("td", { text: r.label }),
                  el("td", { class: "num", text: withUnit(r.value) }),
                  el(
                    "td",
                    null,
                    el("button", {
                      type: "button",
                      class: "danger",
                      "data-action": "delete",
                      "aria-label": `${t("common.delete")} ${r.label}`,
                      text: t("common.delete"),
                      onclick: async () => {
                        const ok = await Core.confirmDialog(
                          t("d.confirmDelete", { label: r.label }),
                          { danger: true },
                        );
                        if (!ok) return;
                        state = {
                          ...state,
                          rows: state.rows.filter((_, j) => j !== i),
                        };
                        dirty = true;
                        render();
                        Core.toast(t("d.deleted", { label: r.label }));
                      },
                    }),
                  ),
                ),
              ),
            ),
          ),
        );
  append(body, [meta, add, table]);
}

function kpi(id, label, value) {
  return el(
    "div",
    { class: "kpi", "data-kpi": id },
    el("div", { class: "label", text: label }),
    el("div", { class: "value", text: value }),
  );
}

function renderChart() {
  const body = clear($("chart-body"));
  const s = stats(state.rows);
  append(
    body,
    el("h3", { id: "chart-title", text: state.title || t("c.untitled") }),
  );
  if (!s) {
    append(body, el("p", { class: "empty", text: t("c.empty") }));
    return;
  }
  const sortPicker = el(
    "div",
    { class: "field", style: "max-width:280px" },
    el("label", { for: "in-sort", text: t("c.sort") }),
    el(
      "select",
      {
        id: "in-sort",
        onchange: (e) => {
          state = { ...state, sort: e.target.value };
          dirty = true;
          render();
        },
      },
      SORTS.map((v) =>
        el("option", {
          value: v,
          selected: v === state.sort,
          text: t(`sort.${v}`),
        }),
      ),
    ),
  );
  append(body, [
    el(
      "div",
      { class: "kpis" },
      kpi("total", t("c.total"), withUnit(s.total)),
      kpi("max", t("c.max"), `${s.max.label} · ${withUnit(s.max.value)}`),
      kpi("avg", t("c.avg"), withUnit(s.avg)),
      kpi("count", t("c.count"), String(s.count)),
    ),
    sortPicker,
    el(
      "div",
      {
        class: "bars",
        id: "bars",
        role: "list",
        "aria-labelledby": "chart-title",
      },
      sorted(state.rows).map((r) => {
        const pct = s.max.value > 0 ? (r.value / s.max.value) * 100 : 0;
        return el(
          "div",
          { class: "bar-row", role: "listitem", "data-label": r.label },
          el("span", { text: r.label }),
          el(
            "div",
            { class: "bar-track", "aria-hidden": "true" },
            el("div", {
              class: "bar-fill",
              "data-pct": String(Math.round(pct)),
              style: `width:${pct.toFixed(2)}%`,
            }),
          ),
          el("span", { class: "num", text: withUnit(r.value) }),
        );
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
  renderData();
  renderChart();
  Core.settingsBlock($("settings-body"), settingsApp);
}

Core.init({ strings: STRINGS, render });
Core.setupTabs();
