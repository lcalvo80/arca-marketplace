/* M10 · Editor de notas. Muestra de la prueba de portabilidad POR-01: lista de
 * notas, edición con recuento de palabras y vista previa de un Markdown
 * reducido que se construye solo con nodos del DOM, sin interpretar HTML. */

const APP_ID = "muestra-editor";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const MAX_NOTES = 50;
const MAX_TITLE = 80;
const MAX_BODY = 5000;

const STRINGS = {
  es: {
    "app.title": "Editor de notas",
    "nav.label": "Secciones",
    "tab.notes": "Notas",
    "tab.edit": "Editar",
    "tab.preview": "Vista previa",
    "tab.settings": "Ajustes",
    "n.new": "Nueva nota",
    "n.untitled": "Nota sin título",
    "n.empty": "Todavía no hay notas.",
    "n.open": "Abrir",
    "n.current": "Abierta",
    "n.count": "Notas",
    "n.words": "Palabras en total",
    "n.wordsCol": "Palabras",
    "n.full": "Has llegado al máximo de {n} notas.",
    "n.created": "Nota creada.",
    "n.confirmDelete": "¿Borrar la nota «{title}»?",
    "n.deleted": "Nota borrada.",
    "e.none": "Elige o crea una nota en la pestaña Notas.",
    "e.title": "Título",
    "e.body": "Texto",
    "e.save": "Guardar",
    "e.saved": "Nota guardada.",
    "e.stats": "{words} palabras · {chars} de {max} caracteres",
    "e.help":
      "Formato: # Título, ## Subtítulo, - elemento de lista, **negrita** y *cursiva*. El HTML se muestra como texto.",
    "err.title": "El título tiene que tener entre 1 y 80 caracteres.",
    "err.body": "El texto no puede pasar de 5000 caracteres.",
    "p.none": "No hay ninguna nota abierta.",
  },
  en: {
    "app.title": "Notes editor",
    "nav.label": "Sections",
    "tab.notes": "Notes",
    "tab.edit": "Edit",
    "tab.preview": "Preview",
    "tab.settings": "Settings",
    "n.new": "New note",
    "n.untitled": "Untitled note",
    "n.empty": "No notes yet.",
    "n.open": "Open",
    "n.current": "Open now",
    "n.count": "Notes",
    "n.words": "Total words",
    "n.wordsCol": "Words",
    "n.full": "You reached the maximum of {n} notes.",
    "n.created": "Note created.",
    "n.confirmDelete": "Delete the note “{title}”?",
    "n.deleted": "Note deleted.",
    "e.none": "Choose or create a note in the Notes tab.",
    "e.title": "Title",
    "e.body": "Text",
    "e.save": "Save",
    "e.saved": "Note saved.",
    "e.stats": "{words} words · {chars} of {max} characters",
    "e.help":
      "Format: # Title, ## Subtitle, - list item, **bold** and *italic*. HTML is shown as text.",
    "err.title": "The title must have 1 to 80 characters.",
    "err.body": "The text cannot exceed 5000 characters.",
    "p.none": "No note is open.",
  },
};

function emptyState() {
  return { nextId: 1, currentId: null, notes: [] };
}

function sampleState() {
  return {
    nextId: 3,
    currentId: 1,
    notes: [
      {
        id: 1,
        title: "Lista de la compra",
        body: "# Compra del sábado\n\n- **Pan** integral\n- Tomates\n- *Café* molido\n\nPagar con tarjeta.",
      },
      {
        id: 2,
        title: "Ideas para el taller",
        body: "## Temas\n\nEmpezar con un ejemplo corto y dejar *tiempo* para preguntas.",
      },
    ],
  };
}

let state = sampleState();
let dirty = false;

const words = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);
const current = () => state.notes.find((n) => n.id === state.currentId) ?? null;

function validateNote(v) {
  const errors = {};
  const title = String(v.title ?? "").trim();
  const body = String(v.body ?? "");
  if (!title || title.length > MAX_TITLE) errors.title = t("err.title");
  if (body.length > MAX_BODY) errors.body = t("err.body");
  return { errors, value: { title, body } };
}

function validateState(data) {
  if (!Core.isObj(data)) throw Core.dataError("data");
  const { nextId, currentId, notes } = data;
  if (!Array.isArray(notes) || notes.length > MAX_NOTES)
    throw Core.dataError("notes");
  const clean = [];
  for (const [i, n] of notes.entries()) {
    if (
      !Core.isObj(n) ||
      !Core.isInt(n.id, 1, 1e9) ||
      typeof n.body !== "string"
    )
      throw Core.dataError(`notes[${i}]`);
    const { errors, value } = validateNote(n);
    const first = Object.values(errors)[0];
    if (first) throw Core.dataError(`notes[${i}]: ${first}`);
    if (clean.some((c) => c.id === n.id))
      throw Core.dataError(`notes[${i}].id`);
    clean.push({ id: n.id, ...value });
  }
  const maxId = clean.reduce((m, n) => Math.max(m, n.id), 0);
  if (!Core.isInt(nextId, maxId + 1, 1e9)) throw Core.dataError("nextId");
  if (currentId !== null && !clean.some((n) => n.id === currentId))
    throw Core.dataError("currentId");
  return { nextId, currentId, notes: clean };
}

/** Negrita y cursiva dentro de una línea, como nodos de texto. */
function inline(text) {
  const out = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      m[1] !== undefined
        ? el("strong", { text: m[1] })
        : el("em", { text: m[2] }),
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Markdown reducido → nodos del DOM. Nada se interpreta como HTML. */
function renderMarkdown(source) {
  const nodes = [];
  let list = null;
  for (const raw of source.split("\n")) {
    const line = raw.trimEnd();
    if (line.startsWith("- ")) {
      if (!list) nodes.push((list = el("ul")));
      append(list, el("li", null, inline(line.slice(2))));
      continue;
    }
    list = null;
    if (!line.trim()) continue;
    if (line.startsWith("## "))
      nodes.push(el("h4", null, inline(line.slice(3))));
    else if (line.startsWith("# "))
      nodes.push(el("h3", null, inline(line.slice(2))));
    else nodes.push(el("p", null, inline(line)));
  }
  return nodes;
}

function renderNotes() {
  const body = clear($("notes-body"));
  const total = state.notes.reduce((s, n) => s + words(n.body), 0);
  append(body, [
    el(
      "div",
      { class: "kpis" },
      el(
        "div",
        { class: "kpi", "data-kpi": "count" },
        el("div", { class: "label", text: t("n.count") }),
        el("div", { class: "value", text: String(state.notes.length) }),
      ),
      el(
        "div",
        { class: "kpi", "data-kpi": "words" },
        el("div", { class: "label", text: t("n.words") }),
        el("div", { class: "value", text: String(total) }),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "button",
        class: "primary",
        id: "btn-new",
        text: t("n.new"),
        onclick: () => {
          if (state.notes.length >= MAX_NOTES) {
            Core.toast(t("n.full", { n: MAX_NOTES }));
            return;
          }
          const id = state.nextId;
          state = {
            nextId: id + 1,
            currentId: id,
            notes: [...state.notes, { id, title: t("n.untitled"), body: "" }],
          };
          dirty = true;
          render();
          Core.toast(t("n.created"));
        },
      }),
    ),
  ]);
  if (state.notes.length === 0) {
    append(body, el("p", { class: "empty", text: t("n.empty") }));
    return;
  }
  append(
    body,
    el(
      "div",
      { class: "table-wrap" },
      el(
        "table",
        { id: "notes-table" },
        el(
          "thead",
          null,
          el(
            "tr",
            null,
            el("th", { scope: "col", text: t("e.title") }),
            el("th", { scope: "col", class: "num", text: t("n.wordsCol") }),
            el("th", { scope: "col", text: t("common.actions") }),
          ),
        ),
        el(
          "tbody",
          null,
          state.notes.map((n) =>
            el(
              "tr",
              { "data-id": n.id },
              el("td", { text: n.title }),
              el("td", { class: "num", text: String(words(n.body)) }),
              el(
                "td",
                null,
                n.id === state.currentId
                  ? el("span", { class: "muted", text: t("n.current") })
                  : el("button", {
                      type: "button",
                      "data-action": "open",
                      "aria-label": `${t("n.open")} ${n.title}`,
                      text: t("n.open"),
                      onclick: () => {
                        state = { ...state, currentId: n.id };
                        render();
                      },
                    }),
                " ",
                el("button", {
                  type: "button",
                  class: "danger",
                  "data-action": "delete",
                  "aria-label": `${t("common.delete")} ${n.title}`,
                  text: t("common.delete"),
                  onclick: async () => {
                    const ok = await Core.confirmDialog(
                      t("n.confirmDelete", { title: n.title }),
                      { danger: true },
                    );
                    if (!ok) return;
                    state = {
                      ...state,
                      currentId:
                        state.currentId === n.id ? null : state.currentId,
                      notes: state.notes.filter((x) => x.id !== n.id),
                    };
                    dirty = true;
                    render();
                    Core.toast(t("n.deleted"));
                  },
                }),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

function renderEdit() {
  const body = clear($("edit-body"));
  const note = current();
  if (!note) {
    append(body, el("p", { class: "empty", text: t("e.none") }));
    return;
  }
  const stats = el("p", {
    class: "muted",
    id: "edit-stats",
    "aria-live": "polite",
  });
  const updateStats = (text) => {
    stats.textContent = t("e.stats", {
      words: words(text),
      chars: text.length,
      max: MAX_BODY,
    });
  };
  const textarea = el("textarea", {
    id: "in-body",
    name: "body",
    rows: 12,
    value: note.body,
    oninput: (e) => updateStats(e.target.value),
  });
  const form = el("form", {
    id: "edit-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const { errors, value } = validateNote(Core.formValues(form));
      if (!Core.showErrors(form, errors)) return; // estado intacto
      state = {
        ...state,
        notes: state.notes.map((n) =>
          n.id === note.id ? { ...n, ...value } : n,
        ),
      };
      dirty = true;
      render();
      Core.toast(t("e.saved"));
    },
  });
  append(
    form,
    el(
      "div",
      { class: "field" },
      el("label", { for: "in-title", text: t("e.title") }),
      el("input", {
        id: "in-title",
        name: "title",
        value: note.title,
        maxlength: MAX_TITLE,
      }),
    ),
    el(
      "div",
      { class: "field" },
      el("label", { for: "in-body", text: t("e.body") }),
      textarea,
    ),
    stats,
    el("p", { class: "muted", text: t("e.help") }),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "btn-save",
        text: t("e.save"),
      }),
    ),
  );
  updateStats(note.body);
  append(body, form);
}

function renderPreview() {
  const body = clear($("preview-body"));
  const note = current();
  if (!note) {
    append(body, el("p", { class: "empty", text: t("p.none") }));
    return;
  }
  append(
    body,
    el(
      "article",
      { class: "doc", id: "preview" },
      el("h3", { text: note.title }),
      renderMarkdown(note.body),
    ),
  );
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
  renderNotes();
  renderEdit();
  renderPreview();
  Core.settingsBlock($("settings-body"), settingsApp);
}

Core.init({ strings: STRINGS, render });
Core.setupTabs();
