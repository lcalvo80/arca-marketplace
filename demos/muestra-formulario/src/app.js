/* M09 · Inscripciones. Muestra de la prueba de portabilidad POR-01: formulario
 * con validación, plazas por sesión, lista de inscritos y exportación CSV. */

const APP_ID = "muestra-formulario";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const SESSIONS = ["morning", "afternoon"];
const CAPACITY = 5;
const MAX_ENTRIES = SESSIONS.length * CAPACITY;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STRINGS = {
  es: {
    "app.title": "Inscripciones",
    "nav.label": "Secciones",
    "tab.form": "Inscribirse",
    "tab.entries": "Inscritos",
    "tab.settings": "Ajustes",
    "f.name": "Nombre y apellidos",
    "f.email": "Correo",
    "f.age": "Edad",
    "f.session": "Sesión",
    "f.notes": "Comentarios (opcional)",
    "f.accept": "Acepto las normas del taller",
    "session.morning": "Mañana",
    "session.afternoon": "Tarde",
    "session.left": "{name} · quedan {n}",
    "session.full": "{name} · completa",
    "btn.submit": "Inscribirme",
    "ok.saved": "Inscripción de {name} guardada.",
    "err.name": "Escribe el nombre (máximo 60 caracteres).",
    "err.email": "Escribe un correo válido.",
    "err.duplicate": "Ese correo ya está inscrito.",
    "err.age": "La edad tiene que ser un número entero entre 16 y 120.",
    "err.session": "Elige una sesión.",
    "err.full": "Esa sesión está completa.",
    "err.notes": "Máximo 200 caracteres.",
    "err.accept": "Tienes que aceptar las normas.",
    "e.empty": "Todavía no hay inscritos.",
    "e.total": "Inscritos",
    "e.csv": "Exportar CSV",
    "e.csvText": "CSV de inscritos",
    "e.csvHint":
      "Las celdas que empiezan por =, +, - o @ llevan un apóstrofo delante para que una hoja de cálculo no las ejecute.",
    "e.confirmDelete": "¿Borrar la inscripción de {name}?",
    "e.deleted": "Inscripción borrada.",
    "hint.sample":
      "Datos de ejemplo ficticios. No escribas datos reales de otras personas.",
  },
  en: {
    "app.title": "Sign-ups",
    "nav.label": "Sections",
    "tab.form": "Sign up",
    "tab.entries": "Attendees",
    "tab.settings": "Settings",
    "f.name": "Full name",
    "f.email": "Email",
    "f.age": "Age",
    "f.session": "Session",
    "f.notes": "Comments (optional)",
    "f.accept": "I accept the workshop rules",
    "session.morning": "Morning",
    "session.afternoon": "Afternoon",
    "session.left": "{name} · {n} left",
    "session.full": "{name} · full",
    "btn.submit": "Sign me up",
    "ok.saved": "Sign-up for {name} saved.",
    "err.name": "Enter the name (up to 60 characters).",
    "err.email": "Enter a valid email.",
    "err.duplicate": "That email is already signed up.",
    "err.age": "Age must be a whole number between 16 and 120.",
    "err.session": "Choose a session.",
    "err.full": "That session is full.",
    "err.notes": "Up to 200 characters.",
    "err.accept": "You must accept the rules.",
    "e.empty": "No attendees yet.",
    "e.total": "Attendees",
    "e.csv": "Export CSV",
    "e.csvText": "Attendees CSV",
    "e.csvHint":
      "Cells starting with =, +, - or @ get a leading apostrophe so a spreadsheet does not run them.",
    "e.confirmDelete": "Delete the sign-up for {name}?",
    "e.deleted": "Sign-up deleted.",
    "hint.sample":
      "Fictional sample data. Do not enter real data about other people.",
  },
};

function emptyState() {
  return { nextId: 1, entries: [] };
}

function sampleState() {
  return {
    nextId: 4,
    entries: [
      {
        id: 1,
        name: "Lucía Prieto",
        email: "lucia@example.com",
        age: 34,
        session: "morning",
        notes: "",
      },
      {
        id: 2,
        name: "Marcos Gil",
        email: "marcos@example.com",
        age: 27,
        session: "morning",
        notes: "Llego 10 minutos tarde",
      },
      {
        id: 3,
        name: "Nora Vidal",
        email: "nora@example.com",
        age: 45,
        session: "afternoon",
        notes: "",
      },
    ],
  };
}

let state = sampleState();
let dirty = false;
let csv = "";

const taken = (session, entries = state.entries) =>
  entries.filter((e) => e.session === session).length;

function validateEntry(v, entries, { forImport = false } = {}) {
  const errors = {};
  const name = String(v.name ?? "").trim();
  const email = String(v.email ?? "")
    .trim()
    .toLowerCase();
  const notes = String(v.notes ?? "").trim();
  const age = forImport
    ? v.age
    : /^\d+$/.test(String(v.age ?? "").trim())
      ? Number(v.age)
      : null;
  if (!name || name.length > 60) errors.name = t("err.name");
  if (!EMAIL.test(email) || email.length > 120) errors.email = t("err.email");
  else if (entries.some((e) => e.email === email))
    errors.email = t("err.duplicate");
  if (!Number.isInteger(age) || age < 16 || age > 120)
    errors.age = t("err.age");
  if (!SESSIONS.includes(v.session)) errors.session = t("err.session");
  else if (taken(v.session, entries) >= CAPACITY)
    errors.session = t("err.full");
  if (notes.length > 200) errors.notes = t("err.notes");
  if (!forImport && !v.accept) errors.accept = t("err.accept");
  return { errors, value: { name, email, age, session: v.session, notes } };
}

function validateState(data) {
  if (!Core.isObj(data)) throw Core.dataError("data");
  const { nextId, entries } = data;
  if (!Array.isArray(entries) || entries.length > MAX_ENTRIES)
    throw Core.dataError("entries");
  const clean = [];
  for (const [i, e] of entries.entries()) {
    if (!Core.isObj(e) || !Core.isInt(e.id, 1, 1e9))
      throw Core.dataError(`entries[${i}]`);
    const { errors, value } = validateEntry(e, clean, { forImport: true });
    const first = Object.values(errors)[0];
    if (first) throw Core.dataError(`entries[${i}]: ${first}`);
    if (clean.some((c) => c.id === e.id))
      throw Core.dataError(`entries[${i}].id`);
    clean.push({ id: e.id, ...value });
  }
  const maxId = clean.reduce((m, e) => Math.max(m, e.id), 0);
  if (!Core.isInt(nextId, maxId + 1, 1e9)) throw Core.dataError("nextId");
  return { nextId, entries: clean };
}

/** Celda CSV segura: comillas dobles y fórmulas neutralizadas. */
function cell(value) {
  let s = String(value);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(entries) {
  const head = ["id", "name", "email", "age", "session", "notes"];
  return [head, ...entries.map((e) => head.map((k) => e[k]))]
    .map((row) => row.map(cell).join(","))
    .join("\n");
}

function renderForm() {
  const body = clear($("form-body"));
  const form = el("form", {
    id: "signup-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const { errors, value } = validateEntry(
        Core.formValues(form),
        state.entries,
      );
      if (!Core.showErrors(form, errors)) return; // estado intacto
      state = {
        nextId: state.nextId + 1,
        entries: [...state.entries, { id: state.nextId, ...value }],
      };
      dirty = true;
      csv = "";
      render();
      Core.toast(t("ok.saved", { name: value.name }));
    },
  });
  const text = (name, attrs = {}) =>
    el(
      "div",
      { class: "field" },
      el("label", { for: `in-${name}`, text: t(`f.${name}`) }),
      el("input", { id: `in-${name}`, name, ...attrs }),
    );
  append(
    form,
    el(
      "div",
      { class: "form-grid" },
      text("name", { autocomplete: "name", maxlength: 60 }),
      text("email", { type: "email", autocomplete: "email" }),
      text("age", { inputmode: "numeric" }),
      el(
        "div",
        { class: "field" },
        el("label", { for: "in-session", text: t("f.session") }),
        el(
          "select",
          { id: "in-session", name: "session" },
          el("option", { value: "", text: "—" }),
          SESSIONS.map((s) => {
            const left = CAPACITY - taken(s);
            const label = t(`session.${s}`);
            return el("option", {
              value: s,
              text:
                left > 0
                  ? t("session.left", { name: label, n: left })
                  : t("session.full", { name: label }),
            });
          }),
        ),
      ),
    ),
    el(
      "div",
      { class: "field" },
      el("label", { for: "in-notes", text: t("f.notes") }),
      el("textarea", {
        id: "in-notes",
        name: "notes",
        rows: 3,
        maxlength: 200,
      }),
    ),
    el(
      "div",
      { class: "field" },
      el(
        "label",
        { for: "in-accept", style: "display:flex;gap:8px;align-items:center" },
        el("input", { type: "checkbox", id: "in-accept", name: "accept" }),
        t("f.accept"),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "btn-submit",
        text: t("btn.submit"),
      }),
    ),
  );
  append(body, [form, el("p", { class: "muted", text: t("hint.sample") })]);
}

function renderEntries() {
  const body = clear($("entries-body"));
  append(
    body,
    el(
      "div",
      { class: "kpis" },
      el(
        "div",
        { class: "kpi", "data-kpi": "total" },
        el("div", { class: "label", text: t("e.total") }),
        el("div", { class: "value", text: String(state.entries.length) }),
      ),
      SESSIONS.map((s) =>
        el(
          "div",
          { class: "kpi", "data-kpi": s },
          el("div", { class: "label", text: t(`session.${s}`) }),
          el("div", { class: "value", text: `${taken(s)} / ${CAPACITY}` }),
        ),
      ),
    ),
  );
  if (state.entries.length === 0) {
    append(body, el("p", { class: "empty", text: t("e.empty") }));
    return;
  }
  append(body, [
    el(
      "div",
      { class: "table-wrap" },
      el(
        "table",
        { id: "entries-table" },
        el(
          "thead",
          null,
          el(
            "tr",
            null,
            ["name", "email", "age", "session", "notes"].map((k) =>
              el("th", {
                scope: "col",
                class: k === "age" ? "num" : null,
                text: t(`f.${k}`),
              }),
            ),
            el("th", { scope: "col", text: t("common.actions") }),
          ),
        ),
        el(
          "tbody",
          null,
          state.entries.map((e) =>
            el(
              "tr",
              { "data-id": e.id },
              el("td", { text: e.name }),
              el("td", { text: e.email }),
              el("td", { class: "num", text: String(e.age) }),
              el("td", { text: t(`session.${e.session}`) }),
              el("td", { text: e.notes }),
              el(
                "td",
                null,
                el("button", {
                  type: "button",
                  class: "danger",
                  "data-action": "delete",
                  "aria-label": `${t("common.delete")} ${e.name}`,
                  text: t("common.delete"),
                  onclick: async () => {
                    const ok = await Core.confirmDialog(
                      t("e.confirmDelete", { name: e.name }),
                      { danger: true },
                    );
                    if (!ok) return;
                    state = {
                      ...state,
                      entries: state.entries.filter((x) => x.id !== e.id),
                    };
                    dirty = true;
                    csv = "";
                    render();
                    Core.toast(t("e.deleted"));
                  },
                }),
              ),
            ),
          ),
        ),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "button",
        id: "btn-csv",
        text: t("e.csv"),
        onclick: () => {
          csv = toCsv(state.entries);
          Core.download("inscritos.csv", csv, "text/csv");
          render();
        },
      }),
    ),
    csv
      ? el("textarea", {
          id: "csv-text",
          readonly: true,
          rows: 6,
          "aria-label": t("e.csvText"),
          value: csv,
        })
      : null,
    el("p", { class: "muted", text: t("e.csvHint") }),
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
    csv = "";
    render();
  },
  loadSample: () => {
    state = sampleState();
    dirty = false;
    csv = "";
    render();
  },
  reset: () => {
    state = emptyState();
    dirty = false;
    csv = "";
    render();
  },
};

function render() {
  renderForm();
  renderEntries();
  Core.settingsBlock($("settings-body"), settingsApp);
}

Core.init({ strings: STRINGS, render });
Core.setupTabs();
