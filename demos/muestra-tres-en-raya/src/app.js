/* M08 · Tres en raya. Muestra de la prueba de portabilidad POR-01: juego para
 * dos personas en el mismo dispositivo, con victoria, empate y marcador. */

const APP_ID = "muestra-tres-en-raya";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
const MARKS = ["X", "O"];

const STRINGS = {
  es: {
    "app.title": "Tres en raya",
    "nav.label": "Secciones",
    "tab.game": "Partida",
    "tab.scores": "Marcador",
    "tab.settings": "Ajustes",
    "g.turn": "Turno de {name} ({mark})",
    "g.win": "¡Gana {name} ({mark})!",
    "g.draw": "Empate.",
    "g.cell": "Casilla {n}",
    "g.empty": "vacía",
    "g.new": "Nueva partida",
    "g.hint":
      "Toca una casilla vacía. Cada partida nueva la empieza el otro jugador.",
    "s.player": "Jugador",
    "s.wins": "Victorias",
    "s.draws": "Empates",
    "s.games": "Partidas terminadas",
    "s.names": "Nombres",
    "s.nameX": "Nombre de X",
    "s.nameO": "Nombre de O",
    "s.save": "Guardar nombres",
    "s.saved": "Nombres guardados.",
    "s.resetScores": "Poner el marcador a cero",
    "s.confirmReset": "¿Poner el marcador a cero?",
    "err.name": "Escribe un nombre (máximo 20 caracteres).",
  },
  en: {
    "app.title": "Tic-tac-toe",
    "nav.label": "Sections",
    "tab.game": "Game",
    "tab.scores": "Scoreboard",
    "tab.settings": "Settings",
    "g.turn": "{name}'s turn ({mark})",
    "g.win": "{name} ({mark}) wins!",
    "g.draw": "It's a draw.",
    "g.cell": "Cell {n}",
    "g.empty": "empty",
    "g.new": "New game",
    "g.hint":
      "Tap an empty cell. Each new game is started by the other player.",
    "s.player": "Player",
    "s.wins": "Wins",
    "s.draws": "Draws",
    "s.games": "Finished games",
    "s.names": "Names",
    "s.nameX": "Name for X",
    "s.nameO": "Name for O",
    "s.save": "Save names",
    "s.saved": "Names saved.",
    "s.resetScores": "Reset the scoreboard",
    "s.confirmReset": "Reset the scoreboard?",
    "err.name": "Enter a name (up to 20 characters).",
  },
};

const other = (m) => (m === "X" ? "O" : "X");

/** Resultado del tablero: ganador y su línea, empate o en juego. */
function outcome(board) {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c])
      return { winner: board[a], line };
  }
  if (board.every(Boolean)) return { draw: true };
  return null;
}

/** A quién le toca: el que empezó si hay las mismas fichas; si no, el otro. */
function nextMark(board, starter) {
  const mine = board.filter((c) => c === starter).length;
  const theirs = board.filter((c) => c === other(starter)).length;
  return mine === theirs ? starter : other(starter);
}

function emptyState() {
  return {
    board: Array(9).fill(""),
    starter: "X",
    names: { X: "X", O: "O" },
    scores: { X: 0, O: 0, draw: 0 },
  };
}

function sampleState() {
  return {
    board: ["X", "O", "", "", "X", "", "", "", "O"],
    starter: "X",
    names: { X: "Ana", O: "Bruno" },
    scores: { X: 2, O: 1, draw: 1 },
  };
}

let state = sampleState();
let dirty = false;

function validateState(data) {
  if (!Core.isObj(data)) throw Core.dataError("data");
  const { board, starter, names, scores } = data;
  if (
    !Array.isArray(board) ||
    board.length !== 9 ||
    !board.every((c) => c === "" || MARKS.includes(c))
  )
    throw Core.dataError("board");
  if (!MARKS.includes(starter)) throw Core.dataError("starter");
  const mine = board.filter((c) => c === starter).length;
  const theirs = board.filter((c) => c === other(starter)).length;
  if (mine - theirs !== 0 && mine - theirs !== 1)
    throw Core.dataError("board (turnos)");
  if (
    !Core.isObj(names) ||
    !Core.isStr(names.X, 1, 20) ||
    !Core.isStr(names.O, 1, 20)
  )
    throw Core.dataError("names");
  if (
    !Core.isObj(scores) ||
    !["X", "O", "draw"].every((k) => Core.isInt(scores[k], 0, 1e6))
  )
    throw Core.dataError("scores");
  return {
    board: [...board],
    starter,
    names: { X: names.X, O: names.O },
    scores: { X: scores.X, O: scores.O, draw: scores.draw },
  };
}

function play(i) {
  if (state.board[i] || outcome(state.board)) return;
  const mark = nextMark(state.board, state.starter);
  const board = state.board.map((c, j) => (j === i ? mark : c));
  const result = outcome(board);
  const scores = { ...state.scores };
  if (result?.winner) scores[result.winner] += 1;
  if (result?.draw) scores.draw += 1;
  state = { ...state, board, scores };
  dirty = true;
  render();
  $(`cell-${i}`)?.focus();
}

function renderGame() {
  const body = clear($("game-body"));
  const result = outcome(state.board);
  const mark = nextMark(state.board, state.starter);
  const status = result?.winner
    ? t("g.win", { name: state.names[result.winner], mark: result.winner })
    : result?.draw
      ? t("g.draw")
      : t("g.turn", { name: state.names[mark], mark });
  append(body, [
    el("p", {
      id: "game-status",
      class: "notice",
      role: "status",
      "aria-live": "polite",
      text: status,
    }),
    el(
      "div",
      {
        class: "board",
        id: "board",
        role: "group",
        "aria-label": t("tab.game"),
      },
      state.board.map((value, i) =>
        el("button", {
          type: "button",
          id: `cell-${i}`,
          "data-cell": i,
          class: result?.line?.includes(i) ? "win" : null,
          disabled: !!value || !!result,
          "aria-label": `${t("g.cell", { n: i + 1 })}: ${value || t("g.empty")}`,
          text: value,
          onclick: () => play(i),
        }),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "button",
        class: "primary",
        id: "btn-new-game",
        text: t("g.new"),
        onclick: () => {
          // Si la partida empezó, la siguiente la abre el otro jugador.
          const started = state.board.some(Boolean);
          state = {
            ...state,
            board: Array(9).fill(""),
            starter: started ? other(state.starter) : state.starter,
          };
          dirty = true;
          render();
        },
      }),
    ),
    el("p", { class: "muted", text: t("g.hint") }),
  ]);
}

function renderScores() {
  const body = clear($("scores-body"));
  const s = state.scores;
  const form = el("form", {
    id: "names-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      const v = Core.formValues(form);
      const X = v.nameX.trim();
      const O = v.nameO.trim();
      const errors = {};
      if (!X || X.length > 20) errors.nameX = t("err.name");
      if (!O || O.length > 20) errors.nameO = t("err.name");
      if (!Core.showErrors(form, errors)) return;
      state = { ...state, names: { X, O } };
      dirty = true;
      render();
      Core.toast(t("s.saved"));
    },
  });
  append(
    form,
    el("h3", { text: t("s.names") }),
    el(
      "div",
      { class: "form-grid" },
      MARKS.map((m) =>
        el(
          "div",
          { class: "field" },
          el("label", { for: `in-name${m}`, text: t(`s.name${m}`) }),
          el("input", {
            id: `in-name${m}`,
            name: `name${m}`,
            maxlength: 20,
            value: state.names[m],
          }),
        ),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", { type: "submit", id: "btn-save-names", text: t("s.save") }),
    ),
  );
  append(body, [
    el(
      "div",
      { class: "kpis" },
      MARKS.map((m) =>
        el(
          "div",
          { class: "kpi", "data-kpi": `wins${m}` },
          el("div", {
            class: "label",
            text: `${t("s.wins")} · ${state.names[m]} (${m})`,
          }),
          el("div", { class: "value", text: String(s[m]) }),
        ),
      ),
      el(
        "div",
        { class: "kpi", "data-kpi": "draws" },
        el("div", { class: "label", text: t("s.draws") }),
        el("div", { class: "value", text: String(s.draw) }),
      ),
      el(
        "div",
        { class: "kpi", "data-kpi": "games" },
        el("div", { class: "label", text: t("s.games") }),
        el("div", { class: "value", text: String(s.X + s.O + s.draw) }),
      ),
    ),
    form,
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "button",
        class: "danger",
        id: "btn-reset-scores",
        text: t("s.resetScores"),
        onclick: async () => {
          const ok = await Core.confirmDialog(t("s.confirmReset"), {
            danger: true,
          });
          if (!ok) return;
          state = { ...state, scores: { X: 0, O: 0, draw: 0 } };
          dirty = true;
          render();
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
  renderGame();
  renderScores();
  Core.settingsBlock($("settings-body"), settingsApp);
}

Core.init({ strings: STRINGS, render });
Core.setupTabs();
