/* D05 · Quiz Studio. Cuestionarios de opción múltiple con práctica determinista. */
"use strict";

const APP_ID = "quiz-studio";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const MAX_QUESTIONS = 50;
const LETTERS = ["A", "B", "C", "D"];

const STRINGS = {
  es: {
    "app.title": "Quiz Studio",
    "nav.label": "Secciones",
    "tab.library": "Biblioteca",
    "tab.editor": "Editor",
    "tab.practice": "Práctica",
    "tab.results": "Resultados",
    "tab.settings": "Ajustes",
    "lib.new": "Nuevo cuestionario",
    "lib.empty":
      "No hay cuestionarios. Crea uno o carga el ejemplo en Ajustes.",
    "lib.questions": "{n} preguntas",
    "lib.ready": "Listo para practicar",
    "lib.draft": "Borrador",
    "lib.practice": "Practicar",
    "lib.confirmDelete":
      "Se eliminará el cuestionario «{title}» con sus {n} preguntas.",
    "lib.deleteBlocked":
      "No se puede eliminar mientras hay un intento en curso de este cuestionario.",
    "lib.note":
      "Herramienta de práctica: no es una plataforma LMS, no registra notas escolares ni recoge datos personales.",
    "q.title": "Título",
    "q.description": "Descripción (opcional)",
    "q.created": "Cuestionario creado.",
    "q.saved": "Cuestionario guardado.",
    "ed.choose": "Cuestionario que editas",
    "ed.none": "Elige o crea un cuestionario en la Biblioteca.",
    "ed.meta": "Datos del cuestionario",
    "ed.questions": "Preguntas ({n})",
    "ed.noQuestions":
      "Este borrador no tiene preguntas todavía. No se puede practicar hasta añadir al menos una válida.",
    "ed.add": "Añadir pregunta",
    "ed.max": "Máximo 50 preguntas.",
    "ed.formNew": "Nueva pregunta",
    "ed.formEdit": "Editar pregunta {n}",
    "ed.prompt": "Enunciado",
    "ed.option": "Opción {l}",
    "ed.correct": "Respuesta correcta",
    "ed.correctOf": "Marcar la opción {l} como correcta",
    "ed.explanation": "Explicación de la respuesta correcta",
    "ed.up": "Subir",
    "ed.down": "Bajar",
    "ed.saved": "Pregunta guardada.",
    "ed.confirmDelete": "Se eliminará la pregunta {n}.",
    "ed.correctLabel": "Correcta: {l}",
    "err.title": "Escribe un título de 1 a 100 caracteres.",
    "err.description": "Máximo 300 caracteres.",
    "err.prompt": "Escribe un enunciado de 1 a 300 caracteres.",
    "err.option": "La opción no puede estar vacía (máx. 150 caracteres).",
    "err.optionDup": "Las cuatro opciones tienen que ser distintas.",
    "err.correct": "Marca una respuesta correcta.",
    "err.explanation": "Escribe una explicación (1 a 500 caracteres).",
    "pr.choose": "Cuestionario",
    "pr.start": "Empezar",
    "pr.notReady":
      "Este cuestionario no se puede practicar: necesita entre 1 y 50 preguntas válidas.",
    "pr.none": "No hay cuestionarios listos para practicar.",
    "pr.progress": "Pregunta {i} de {n} · confirmadas {c}/{n}",
    "pr.pick": "Elige una respuesta antes de confirmar.",
    "pr.confirm": "Confirmar respuesta",
    "pr.next": "Siguiente",
    "pr.finish": "Ver resultados",
    "pr.correct": "Correcto.",
    "pr.incorrect": "Incorrecto. La respuesta correcta es {l}: {text}.",
    "pr.leave": "Hay un intento en curso. Si sales, se descartará. ¿Salir?",
    "pr.leaveOk": "Salir y descartar",
    "pr.stay": "Seguir practicando",
    "pr.discarded": "Intento descartado.",
    "pr.rules":
      "Una respuesta por pregunta, confirmada una sola vez. Sin cronómetro ni orden aleatorio. El intento usa una copia de las preguntas tomada al empezar.",
    "rs.none": "Todavía no hay resultados. Completa un intento en Práctica.",
    "rs.correct": "Aciertos",
    "rs.wrong": "Errores",
    "rs.score": "Puntuación",
    "rs.review": "Revisión",
    "rs.question": "Pregunta",
    "rs.yours": "Tu respuesta",
    "rs.right": "Correcta",
    "rs.result": "Resultado",
    "rs.ok": "Acierto",
    "rs.ko": "Error",
    "rs.retry": "Reintentar desde cero",
    "rs.formula": "Puntuación = aciertos / total × 100.",
    "rs.retried": "Nuevo intento con las mismas preguntas.",
  },
  en: {
    "app.title": "Quiz Studio",
    "nav.label": "Sections",
    "tab.library": "Library",
    "tab.editor": "Editor",
    "tab.practice": "Practice",
    "tab.results": "Results",
    "tab.settings": "Settings",
    "lib.new": "New quiz",
    "lib.empty": "No quizzes yet. Create one or load the sample in Settings.",
    "lib.questions": "{n} questions",
    "lib.ready": "Ready to practise",
    "lib.draft": "Draft",
    "lib.practice": "Practise",
    "lib.confirmDelete":
      "The quiz «{title}» and its {n} questions will be deleted.",
    "lib.deleteBlocked":
      "It cannot be deleted while an attempt of this quiz is in progress.",
    "lib.note":
      "Practice tool: it is not an LMS, does not record school grades and collects no personal data.",
    "q.title": "Title",
    "q.description": "Description (optional)",
    "q.created": "Quiz created.",
    "q.saved": "Quiz saved.",
    "ed.choose": "Quiz you are editing",
    "ed.none": "Choose or create a quiz in the Library.",
    "ed.meta": "Quiz details",
    "ed.questions": "Questions ({n})",
    "ed.noQuestions":
      "This draft has no questions yet. It cannot be practised until at least one valid question is added.",
    "ed.add": "Add question",
    "ed.max": "Maximum 50 questions.",
    "ed.formNew": "New question",
    "ed.formEdit": "Edit question {n}",
    "ed.prompt": "Question",
    "ed.option": "Option {l}",
    "ed.correct": "Correct answer",
    "ed.correctOf": "Mark option {l} as correct",
    "ed.explanation": "Explanation of the correct answer",
    "ed.up": "Up",
    "ed.down": "Down",
    "ed.saved": "Question saved.",
    "ed.confirmDelete": "Question {n} will be deleted.",
    "ed.correctLabel": "Correct: {l}",
    "err.title": "Enter a title of 1 to 100 characters.",
    "err.description": "Maximum 300 characters.",
    "err.prompt": "Enter a question of 1 to 300 characters.",
    "err.option": "The option cannot be empty (max 150 characters).",
    "err.optionDup": "The four options must be different.",
    "err.correct": "Mark a correct answer.",
    "err.explanation": "Enter an explanation (1 to 500 characters).",
    "pr.choose": "Quiz",
    "pr.start": "Start",
    "pr.notReady":
      "This quiz cannot be practised: it needs between 1 and 50 valid questions.",
    "pr.none": "No quizzes ready to practise.",
    "pr.progress": "Question {i} of {n} · confirmed {c}/{n}",
    "pr.pick": "Choose an answer before confirming.",
    "pr.confirm": "Confirm answer",
    "pr.next": "Next",
    "pr.finish": "See results",
    "pr.correct": "Correct.",
    "pr.incorrect": "Incorrect. The correct answer is {l}: {text}.",
    "pr.leave":
      "An attempt is in progress. If you leave, it will be discarded. Leave?",
    "pr.leaveOk": "Leave and discard",
    "pr.stay": "Keep practising",
    "pr.discarded": "Attempt discarded.",
    "pr.rules":
      "One answer per question, confirmed only once. No timer, no random order. The attempt uses a copy of the questions taken when it starts.",
    "rs.none": "No results yet. Complete an attempt in Practice.",
    "rs.correct": "Correct",
    "rs.wrong": "Wrong",
    "rs.score": "Score",
    "rs.review": "Review",
    "rs.question": "Question",
    "rs.yours": "Your answer",
    "rs.right": "Correct answer",
    "rs.result": "Result",
    "rs.ok": "Correct",
    "rs.ko": "Wrong",
    "rs.retry": "Retry from scratch",
    "rs.formula": "Score = correct / total × 100.",
    "rs.retried": "New attempt with the same questions.",
  },
};

// ---------- Estado ----------
let state = sampleState();
let dirty = false;
const ui = {
  selectedQuiz: "QZ1",
  editQuestion: null,
  pending: null,
  practiceQuiz: "QZ1",
};

function sampleState() {
  return {
    quizzes: [
      {
        id: "QZ1",
        title: "Seguridad digital",
        description: "Tres preguntas básicas de ejemplo.",
        questions: [
          {
            id: "Q1",
            prompt: "¿Qué ayuda a proteger una cuenta?",
            options: [
              "Reutilizar clave",
              "MFA",
              "Compartir clave",
              "Desactivar alertas",
            ],
            correctIndex: 1,
            explanation:
              "La verificación en dos pasos (MFA) añade una barrera aunque la contraseña se filtre.",
          },
          {
            id: "Q2",
            prompt: "¿Qué hacer ante un enlace sospechoso?",
            options: ["Abrirlo", "Reenviarlo", "Verificar origen", "Dar datos"],
            correctIndex: 2,
            explanation:
              "Comprobar quién lo envía y adónde lleva antes de abrirlo evita caer en suplantaciones.",
          },
          {
            id: "Q3",
            prompt: "¿Qué debe hacerse con una copia de seguridad?",
            options: [
              "Probar restauración",
              "Borrarla",
              "Publicarla",
              "Ignorarla",
            ],
            correctIndex: 0,
            explanation:
              "Una copia solo sirve si se puede restaurar: probarla lo confirma.",
          },
        ],
      },
    ],
    attempt: null,
  };
}

function emptyState() {
  return { quizzes: [], attempt: null };
}

const quizById = (id) => state.quizzes.find((q) => q.id === id) || null;
const inProgress = () => !!state.attempt && !state.attempt.finished;

// ---------- Validación ----------
function validateQuizMeta(v) {
  const errors = {};
  const title = String(v.title ?? "").trim();
  if (title.length < 1 || title.length > 100) errors.title = t("err.title");
  const description = String(v.description ?? "").trim();
  if (description.length > 300) errors.description = t("err.description");
  return { errors, value: { title, description } };
}

function validateQuestion(v) {
  const errors = {};
  const prompt = String(v.prompt ?? "").trim();
  if (prompt.length < 1 || prompt.length > 300) errors.prompt = t("err.prompt");
  const options = [0, 1, 2, 3].map((i) =>
    String(
      (Array.isArray(v.options) ? v.options[i] : v[`option${i}`]) ?? "",
    ).trim(),
  );
  options.forEach((o, i) => {
    if (o.length < 1 || o.length > 150) errors[`option${i}`] = t("err.option");
  });
  if (!Object.keys(errors).some((k) => k.startsWith("option"))) {
    const norm = options.map((o) => o.toLowerCase());
    norm.forEach((o, i) => {
      if (norm.indexOf(o) !== i) errors[`option${i}`] = t("err.optionDup");
    });
  }
  const correctIndex =
    typeof v.correctIndex === "number"
      ? v.correctIndex
      : /^[0-3]$/.test(String(v.correctIndex ?? ""))
        ? Number(v.correctIndex)
        : NaN;
  if (!Core.isInt(correctIndex, 0, 3)) errors.correctIndex = t("err.correct");
  const explanation = String(v.explanation ?? "").trim();
  if (explanation.length < 1 || explanation.length > 500)
    errors.explanation = t("err.explanation");
  return { errors, value: { prompt, options, correctIndex, explanation } };
}

const quizReady = (quiz) =>
  !!quiz &&
  quiz.questions.length >= 1 &&
  quiz.questions.length <= MAX_QUESTIONS &&
  quiz.questions.every((q) => !Object.keys(validateQuestion(q).errors).length);

const idOk = (id) => typeof id === "string" && /^[A-Za-z0-9_-]{1,20}$/.test(id);

function validateQuestionList(list, where) {
  if (!Array.isArray(list) || list.length > MAX_QUESTIONS)
    throw Core.dataError(`${where}.questions`);
  const ids = new Set();
  return list.map((q, i) => {
    if (!Core.isObj(q) || !idOk(q.id) || ids.has(q.id))
      throw Core.dataError(`${where}.questions[${i}].id`);
    ids.add(q.id);
    if (!Array.isArray(q.options) || q.options.length !== 4)
      throw Core.dataError(`${where}.questions[${i}].options`);
    const r = validateQuestion(q);
    const bad = Object.keys(r.errors);
    if (bad.length) throw Core.dataError(`${where}.questions[${i}].${bad[0]}`);
    return { id: q.id, ...r.value };
  });
}

function validateState(data) {
  if (
    !Core.isObj(data) ||
    !Array.isArray(data.quizzes) ||
    data.quizzes.length > 200
  )
    throw Core.dataError("quizzes");
  const ids = new Set();
  const quizzes = data.quizzes.map((z, i) => {
    if (!Core.isObj(z) || !idOk(z.id) || ids.has(z.id))
      throw Core.dataError(`quizzes[${i}].id`);
    ids.add(z.id);
    const meta = validateQuizMeta(z);
    const bad = Object.keys(meta.errors);
    if (bad.length) throw Core.dataError(`quizzes[${i}].${bad[0]}`);
    return {
      id: z.id,
      ...meta.value,
      questions: validateQuestionList(z.questions, `quizzes[${i}]`),
    };
  });
  let attempt = null;
  if (data.attempt !== null && data.attempt !== undefined) {
    const a = data.attempt;
    if (!Core.isObj(a) || !idOk(a.quizId) || !Core.isStr(a.title, 1, 100))
      throw Core.dataError("attempt");
    const questions = validateQuestionList(a.questions, "attempt");
    if (!questions.length) throw Core.dataError("attempt.questions");
    if (
      !Array.isArray(a.answers) ||
      a.answers.length !== questions.length ||
      a.answers.some((x) => x !== null && !Core.isInt(x, 0, 3))
    )
      throw Core.dataError("attempt.answers");
    if (!Core.isInt(a.current, 0, questions.length - 1))
      throw Core.dataError("attempt.current");
    if (
      typeof a.finished !== "boolean" ||
      (a.finished && a.answers.some((x) => x === null))
    )
      throw Core.dataError("attempt.finished");
    // Las respuestas confirmadas son consecutivas desde la primera.
    const firstOpen = a.answers.indexOf(null);
    if (firstOpen !== -1 && a.answers.slice(firstOpen).some((x) => x !== null))
      throw Core.dataError("attempt.answers");
    attempt = {
      quizId: a.quizId,
      title: a.title,
      questions,
      answers: [...a.answers],
      current: a.current,
      finished: a.finished,
    };
  }
  return { quizzes, attempt };
}

function commit(next) {
  state = next;
  dirty = true;
  render();
}

function nextId(prefix, list) {
  const max = list.reduce(
    (m, x) => Math.max(m, Number(String(x.id).slice(prefix.length)) || 0),
    0,
  );
  return `${prefix}${max + 1}`;
}

function updateQuiz(id, fn) {
  return {
    ...state,
    quizzes: state.quizzes.map((z) => (z.id === id ? fn(z) : z)),
  };
}

// ---------- Práctica ----------
function startAttempt(quiz) {
  if (!quizReady(quiz)) return false;
  const snapshot = JSON.parse(JSON.stringify(quiz.questions));
  ui.pending = null;
  commit({
    ...state,
    attempt: {
      quizId: quiz.id,
      title: quiz.title,
      questions: snapshot,
      answers: snapshot.map(() => null),
      current: 0,
      finished: false,
    },
  });
  return true;
}

function confirmAnswer() {
  const a = state.attempt;
  if (!a || a.finished || a.answers[a.current] !== null) return; // no se cambia ni se duplica
  if (ui.pending === null) {
    const box = $("practice-error");
    if (box) box.textContent = t("pr.pick");
    return;
  }
  const answers = [...a.answers];
  answers[a.current] = ui.pending;
  ui.pending = null;
  commit({ ...state, attempt: { ...a, answers } });
  const next = $("btn-next");
  if (next) next.focus();
}

function advance() {
  const a = state.attempt;
  if (!a || a.finished || a.answers[a.current] === null) return; // no avanza sin respuesta confirmada
  if (a.current === a.questions.length - 1) {
    commit({ ...state, attempt: { ...a, finished: true } });
    Core.showTab("results");
  } else {
    commit({ ...state, attempt: { ...a, current: a.current + 1 } });
  }
}

function retry() {
  const a = state.attempt;
  if (!a) return;
  ui.pending = null;
  commit({
    ...state,
    attempt: {
      ...a,
      answers: a.questions.map(() => null),
      current: 0,
      finished: false,
    },
  });
  Core.toast(t("rs.retried"));
  Core.showTab("practice", { force: true });
}

Core.setBeforeTabChange(async (from) => {
  if (from !== "practice" || !inProgress()) return true;
  const ok = await Core.confirmDialog(t("pr.leave"), {
    danger: true,
    okText: t("pr.leaveOk"),
    cancelText: t("pr.stay"),
  });
  if (!ok) return false;
  ui.pending = null;
  commit({ ...state, attempt: null });
  Core.toast(t("pr.discarded"));
  return true;
});

// ---------- Pintado ----------
function kpi(id, label, value, kind) {
  return el(
    "div",
    { class: `kpi ${kind || ""}`, "data-kpi": id },
    el("div", { class: "label", text: label }),
    el("div", { class: "value", text: value }),
  );
}

function renderLibrary() {
  const body = clear($("library-body"));
  const form = el("form", {
    id: "new-quiz-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const { errors, value } = validateQuizMeta(Core.formValues(form));
      if (!Core.showErrors(form, errors)) return;
      const id = nextId("QZ", state.quizzes);
      ui.selectedQuiz = id;
      ui.editQuestion = null;
      commit({
        ...state,
        quizzes: [...state.quizzes, { id, ...value, questions: [] }],
      });
      Core.toast(t("q.created"));
      Core.showTab("editor");
    },
  });
  append(form, [
    el("h3", { text: t("lib.new") }),
    el(
      "div",
      { class: "form-grid" },
      el(
        "div",
        { class: "field" },
        el("label", { for: "nq-title", text: t("q.title") }),
        el("input", { id: "nq-title", name: "title", maxlength: 100 }),
      ),
      el(
        "div",
        { class: "field" },
        el("label", { for: "nq-description", text: t("q.description") }),
        el("input", {
          id: "nq-description",
          name: "description",
          maxlength: 300,
        }),
      ),
    ),
    el("button", {
      type: "submit",
      class: "primary",
      id: "nq-save",
      text: t("lib.new"),
    }),
  ]);
  append(body, el("p", { class: "notice", text: t("lib.note") }));
  if (!state.quizzes.length)
    append(body, el("div", { class: "card empty", text: t("lib.empty") }));
  append(
    body,
    el(
      "div",
      {
        class: "grid",
        style: "grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))",
      },
      state.quizzes.map((z) => {
        const ready = quizReady(z);
        return el(
          "article",
          { class: "card", "data-quiz": z.id },
          el("h3", { text: z.title }),
          z.description
            ? el("p", { class: "muted", text: z.description })
            : null,
          el(
            "p",
            null,
            el("span", {
              class: "badge",
              text: t("lib.questions", { n: z.questions.length }),
            }),
            " ",
            el("span", {
              class: `badge ${ready ? "ok" : "warn"}`,
              text: t(ready ? "lib.ready" : "lib.draft"),
            }),
          ),
          el(
            "div",
            { class: "row-actions" },
            el("button", {
              type: "button",
              class: "small",
              text: t("common.edit"),
              "aria-label": `${t("common.edit")} ${z.title}`,
              onclick: () => (
                (ui.selectedQuiz = z.id),
                (ui.editQuestion = null),
                render(),
                Core.showTab("editor")
              ),
            }),
            el("button", {
              type: "button",
              class: "small primary",
              disabled: !ready,
              text: t("lib.practice"),
              "aria-label": `${t("lib.practice")} ${z.title}`,
              onclick: () => (
                (ui.practiceQuiz = z.id),
                startAttempt(z),
                Core.showTab("practice")
              ),
            }),
            el("button", {
              type: "button",
              class: "small danger",
              text: t("common.delete"),
              "aria-label": `${t("common.delete")} ${z.title}`,
              onclick: async () => {
                if (inProgress() && state.attempt.quizId === z.id)
                  return Core.toast(t("lib.deleteBlocked"));
                const ok = await Core.confirmDialog(
                  t("lib.confirmDelete", {
                    title: z.title,
                    n: z.questions.length,
                  }),
                  { danger: true, okText: t("common.delete") },
                );
                if (!ok) return;
                commit({
                  ...state,
                  quizzes: state.quizzes.filter((x) => x.id !== z.id),
                });
              },
            }),
          ),
        );
      }),
    ),
    form,
  );
}

function questionForm(quiz) {
  const editing =
    ui.editQuestion !== "new"
      ? quiz.questions.find((q) => q.id === ui.editQuestion)
      : null;
  const idx = editing ? quiz.questions.indexOf(editing) + 1 : null;
  const v = editing || {
    prompt: "",
    options: ["", "", "", ""],
    correctIndex: null,
    explanation: "",
  };
  const form = el("form", {
    id: "question-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const raw = Core.formValues(form);
      const { errors, value } = validateQuestion(raw);
      if (!Core.showErrors(form, errors)) return; // estado intacto
      const id = editing ? editing.id : nextId("Q", quiz.questions);
      ui.editQuestion = null;
      commit(
        updateQuiz(quiz.id, (z) => ({
          ...z,
          questions: editing
            ? z.questions.map((q) => (q.id === id ? { id, ...value } : q))
            : [...z.questions, { id, ...value }],
        })),
      );
      Core.toast(t("ed.saved"));
    },
  });
  append(form, [
    el("h3", {
      text: editing ? t("ed.formEdit", { n: idx }) : t("ed.formNew"),
    }),
    el(
      "div",
      { class: "field" },
      el("label", { for: "qf-prompt", text: t("ed.prompt") }),
      el("input", {
        id: "qf-prompt",
        name: "prompt",
        value: v.prompt,
        maxlength: 300,
      }),
    ),
    el(
      "fieldset",
      { class: "field", style: "border:0;padding:0;margin:0 0 12px" },
      el("legend", {
        style: "font-weight:600;font-size:.9rem;margin-bottom:4px",
        text: t("ed.correct"),
      }),
      el(
        "div",
        { class: "form-grid" },
        [0, 1, 2, 3].map((i) =>
          el(
            "div",
            { class: "field" },
            el("label", {
              for: `qf-option${i}`,
              text: t("ed.option", { l: LETTERS[i] }),
            }),
            el(
              "div",
              { style: "display:flex;gap:8px;align-items:center" },
              el("input", {
                type: "radio",
                name: "correctIndex",
                value: String(i),
                id: `qf-correct${i}`,
                checked: v.correctIndex === i,
                "aria-label": t("ed.correctOf", { l: LETTERS[i] }),
              }),
              el("input", {
                id: `qf-option${i}`,
                name: `option${i}`,
                value: v.options[i],
                maxlength: 150,
              }),
            ),
          ),
        ),
      ),
    ),
    el(
      "div",
      { class: "field" },
      el("label", { for: "qf-explanation", text: t("ed.explanation") }),
      el("input", {
        id: "qf-explanation",
        name: "explanation",
        value: v.explanation,
        maxlength: 500,
      }),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "qf-save",
        text: t("common.save"),
      }),
      el("button", {
        type: "button",
        text: t("common.cancel"),
        onclick: () => ((ui.editQuestion = null), renderEditor()),
      }),
    ),
  ]);
  return form;
}

function moveQuestion(quiz, i, delta) {
  const j = i + delta;
  if (j < 0 || j >= quiz.questions.length) return;
  commit(
    updateQuiz(quiz.id, (z) => {
      const qs = [...z.questions];
      [qs[i], qs[j]] = [qs[j], qs[i]];
      return { ...z, questions: qs };
    }),
  );
}

function renderEditor() {
  const body = clear($("editor-body"));
  if (!quizById(ui.selectedQuiz))
    ui.selectedQuiz = state.quizzes[0]?.id ?? null;
  const quiz = quizById(ui.selectedQuiz);
  if (!quiz) {
    append(body, el("div", { class: "card empty", text: t("ed.none") }));
    return;
  }
  const meta = el("form", {
    id: "quiz-meta-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const { errors, value } = validateQuizMeta(Core.formValues(meta));
      if (!Core.showErrors(meta, errors)) return;
      commit(updateQuiz(quiz.id, (z) => ({ ...z, ...value })));
      Core.toast(t("q.saved"));
    },
  });
  append(meta, [
    el("h3", { text: t("ed.meta") }),
    el(
      "div",
      { class: "form-grid" },
      el(
        "div",
        { class: "field" },
        el("label", { for: "qm-title", text: t("q.title") }),
        el("input", {
          id: "qm-title",
          name: "title",
          value: quiz.title,
          maxlength: 100,
        }),
      ),
      el(
        "div",
        { class: "field" },
        el("label", { for: "qm-description", text: t("q.description") }),
        el("input", {
          id: "qm-description",
          name: "description",
          value: quiz.description,
          maxlength: 300,
        }),
      ),
    ),
    el("button", { type: "submit", class: "primary", text: t("common.save") }),
  ]);
  append(body, [
    el(
      "div",
      { class: "field", style: "max-width:360px" },
      el("label", { for: "editor-quiz", text: t("ed.choose") }),
      el(
        "select",
        {
          id: "editor-quiz",
          onchange: (e) => (
            (ui.selectedQuiz = e.target.value),
            (ui.editQuestion = null),
            renderEditor()
          ),
        },
        state.quizzes.map((z) =>
          el("option", {
            value: z.id,
            selected: z.id === quiz.id,
            text: z.title,
          }),
        ),
      ),
    ),
    meta,
    el("h3", { text: t("ed.questions", { n: quiz.questions.length }) }),
    !quiz.questions.length
      ? el("p", { class: "notice warn", text: t("ed.noQuestions") })
      : null,
    el(
      "ol",
      { id: "question-list", class: "stack", style: "padding-left:20px" },
      quiz.questions.map((q, i) =>
        el(
          "li",
          { "data-qid": q.id },
          el("strong", { text: q.prompt }),
          el(
            "ul",
            { class: "muted" },
            q.options.map((o, k) =>
              el("li", {
                text: `${LETTERS[k]}. ${o}${k === q.correctIndex ? " ✓" : ""}`,
              }),
            ),
          ),
          el(
            "div",
            { class: "row-actions" },
            el("button", {
              type: "button",
              class: "small",
              disabled: i === 0,
              text: t("ed.up"),
              "aria-label": `${t("ed.up")} ${i + 1}`,
              onclick: () => moveQuestion(quiz, i, -1),
            }),
            el("button", {
              type: "button",
              class: "small",
              disabled: i === quiz.questions.length - 1,
              text: t("ed.down"),
              "aria-label": `${t("ed.down")} ${i + 1}`,
              onclick: () => moveQuestion(quiz, i, 1),
            }),
            el("button", {
              type: "button",
              class: "small",
              text: t("common.edit"),
              "aria-label": `${t("common.edit")} ${i + 1}`,
              onclick: () => (
                (ui.editQuestion = q.id),
                renderEditor(),
                $("qf-prompt").focus()
              ),
            }),
            el("button", {
              type: "button",
              class: "small danger",
              text: t("common.delete"),
              "aria-label": `${t("common.delete")} ${i + 1}`,
              onclick: async () => {
                const ok = await Core.confirmDialog(
                  t("ed.confirmDelete", { n: i + 1 }),
                  { danger: true, okText: t("common.delete") },
                );
                if (!ok) return;
                if (ui.editQuestion === q.id) ui.editQuestion = null;
                commit(
                  updateQuiz(quiz.id, (z) => ({
                    ...z,
                    questions: z.questions.filter((x) => x.id !== q.id),
                  })),
                );
              },
            }),
          ),
        ),
      ),
    ),
    quiz.questions.length >= MAX_QUESTIONS
      ? el("p", { class: "notice", text: t("ed.max") })
      : el("button", {
          type: "button",
          class: "primary",
          id: "btn-add-question",
          text: t("ed.add"),
          onclick: () => (
            (ui.editQuestion = "new"),
            renderEditor(),
            $("qf-prompt").focus()
          ),
        }),
    ui.editQuestion ? questionForm(quiz) : null,
  ]);
}

function renderPractice() {
  const body = clear($("practice-body"));
  const a = state.attempt;
  if (!a || a.finished) {
    const ready = state.quizzes.filter(quizReady);
    if (!state.quizzes.length) {
      append(body, el("div", { class: "card empty", text: t("pr.none") }));
      return;
    }
    if (!quizById(ui.practiceQuiz))
      ui.practiceQuiz = (ready[0] || state.quizzes[0]).id;
    const chosen = quizById(ui.practiceQuiz);
    const err = el("div", { class: "error", id: "start-error", role: "alert" });
    append(body, [
      el("p", { class: "muted", text: t("pr.rules") }),
      el(
        "div",
        { class: "card" },
        el(
          "div",
          { class: "field", style: "max-width:360px" },
          el("label", { for: "practice-quiz", text: t("pr.choose") }),
          el(
            "select",
            {
              id: "practice-quiz",
              onchange: (e) => (
                (ui.practiceQuiz = e.target.value),
                renderPractice()
              ),
            },
            state.quizzes.map((z) =>
              el("option", {
                value: z.id,
                selected: z.id === ui.practiceQuiz,
                text: z.title,
              }),
            ),
          ),
        ),
        !quizReady(chosen)
          ? el("p", { class: "notice warn", text: t("pr.notReady") })
          : null,
        el("button", {
          type: "button",
          class: "primary",
          id: "btn-start",
          text: t("pr.start"),
          onclick: () => {
            if (!startAttempt(chosen)) err.textContent = t("pr.notReady");
          },
        }),
        err,
      ),
    ]);
    return;
  }
  const q = a.questions[a.current];
  const confirmed = a.answers[a.current];
  const done = a.answers.filter((x) => x !== null).length;
  const isLast = a.current === a.questions.length - 1;
  append(body, [
    el("p", {
      class: "muted",
      id: "practice-progress",
      text: t("pr.progress", {
        i: a.current + 1,
        n: a.questions.length,
        c: done,
      }),
    }),
    el(
      "div",
      { class: "bar-track", "aria-hidden": "true" },
      el("div", {
        class: "bar-fill",
        style: `width:${(done / a.questions.length) * 100}%`,
      }),
    ),
    el(
      "div",
      { class: "card", style: "margin-top:12px" },
      el(
        "fieldset",
        { style: "border:0;padding:0;margin:0" },
        el("legend", {
          style: "font-weight:700;font-size:1.1rem;margin-bottom:8px",
          id: "practice-prompt",
          text: q.prompt,
        }),
        q.options.map((o, i) =>
          el(
            "div",
            { style: "display:flex;gap:8px;align-items:center;padding:6px 0" },
            el("input", {
              type: "radio",
              name: "practice-answer",
              id: `pa-${i}`,
              value: String(i),
              disabled: confirmed !== null,
              checked: confirmed !== null ? confirmed === i : ui.pending === i,
              onchange: () => {
                ui.pending = i;
                $("practice-error").textContent = "";
              },
            }),
            el("label", {
              for: `pa-${i}`,
              style: "margin:0;font-weight:400",
              text: `${LETTERS[i]}. ${o}`,
            }),
          ),
        ),
      ),
      el("div", { class: "error", id: "practice-error", role: "alert" }),
      confirmed !== null
        ? el(
            "div",
            { id: "practice-feedback", role: "status" },
            el("p", {
              class: `notice ${confirmed === q.correctIndex ? "ok" : "bad"}`,
              text:
                confirmed === q.correctIndex
                  ? t("pr.correct")
                  : t("pr.incorrect", {
                      l: LETTERS[q.correctIndex],
                      text: q.options[q.correctIndex],
                    }),
            }),
            el("p", { text: q.explanation }),
          )
        : null,
      el(
        "div",
        { class: "toolbar" },
        el("button", {
          type: "button",
          class: "primary",
          id: "btn-confirm-answer",
          disabled: confirmed !== null,
          text: t("pr.confirm"),
          onclick: confirmAnswer,
        }),
        el("button", {
          type: "button",
          id: "btn-next",
          disabled: confirmed === null,
          text: t(isLast ? "pr.finish" : "pr.next"),
          onclick: advance,
        }),
      ),
    ),
  ]);
}

function renderResults() {
  const body = clear($("results-body"));
  const a = state.attempt;
  if (!a || !a.finished) {
    append(body, el("div", { class: "card empty", text: t("rs.none") }));
    return;
  }
  const correct = a.questions.filter(
    (q, i) => a.answers[i] === q.correctIndex,
  ).length;
  const total = a.questions.length;
  append(body, [
    el("h3", { text: a.title }),
    el(
      "div",
      { class: "kpis" },
      kpi("correct", t("rs.correct"), String(correct), "ok"),
      kpi(
        "wrong",
        t("rs.wrong"),
        String(total - correct),
        total - correct ? "bad" : "",
      ),
      kpi("score", t("rs.score"), Core.pct((correct / total) * 100, 1)),
    ),
    el("p", { class: "muted", text: t("rs.formula") }),
    el("h3", { text: t("rs.review") }),
    el(
      "div",
      { class: "table-wrap" },
      el(
        "table",
        { id: "review-table" },
        el(
          "thead",
          null,
          el(
            "tr",
            null,
            ["rs.question", "rs.yours", "rs.right", "rs.result"].map((k) =>
              el("th", { scope: "col", text: t(k) }),
            ),
          ),
        ),
        el(
          "tbody",
          null,
          a.questions.map((q, i) => {
            const ok = a.answers[i] === q.correctIndex;
            return el(
              "tr",
              { "data-qid": q.id },
              el(
                "th",
                { scope: "row" },
                `${i + 1}. ${q.prompt}`,
                el("div", {
                  class: "muted",
                  style: "font-weight:400",
                  text: q.explanation,
                }),
              ),
              el("td", {
                text: `${LETTERS[a.answers[i]]}. ${q.options[a.answers[i]]}`,
              }),
              el("td", {
                text: `${LETTERS[q.correctIndex]}. ${q.options[q.correctIndex]}`,
              }),
              el(
                "td",
                null,
                el("span", {
                  class: `badge ${ok ? "ok" : "bad"}`,
                  text: t(ok ? "rs.ok" : "rs.ko"),
                }),
              ),
            );
          }),
        ),
      ),
    ),
    el(
      "div",
      { class: "toolbar", style: "margin-top:12px" },
      el("button", {
        type: "button",
        class: "primary",
        id: "btn-retry",
        text: t("rs.retry"),
        onclick: retry,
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
    ui.editQuestion = null;
    ui.pending = null;
    render();
  },
  loadSample: () => {
    state = sampleState();
    dirty = false;
    Object.assign(ui, {
      selectedQuiz: "QZ1",
      editQuestion: null,
      pending: null,
      practiceQuiz: "QZ1",
    });
    render();
  },
  reset: () => {
    state = emptyState();
    dirty = false;
    Object.assign(ui, {
      selectedQuiz: null,
      editQuestion: null,
      pending: null,
      practiceQuiz: null,
    });
    render();
  },
};

function render() {
  renderLibrary();
  renderEditor();
  renderPractice();
  renderResults();
  Core.settingsBlock($("settings-body"), settingsApp);
}

Core.init({ strings: STRINGS, render });
Core.setupTabs();
