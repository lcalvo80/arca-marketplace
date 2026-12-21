import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Catálogo piloto D01–D05 (docs/producto/artefactos-demo-v1.md) y muestras
 * M06–M10 de POR-01 (docs/producto/portabilidad/protocolo-por-01.md).
 * Casos específicos D0x/M-01…05 y comunes C01, C03, C04 y C05.
 * C02 (reconstrucción en Claude) y C06 completo son manuales.
 */

type Demo = { slug: string; tabs: string[]; settingsTab: string };

const DEMOS: Demo[] = [
  {
    slug: "project-control-studio",
    tabs: ["overview", "projects", "risks", "settings"],
    settingsTab: "settings",
  },
  {
    slug: "automation-roi-lab",
    tabs: ["inputs", "results", "scenarios", "settings"],
    settingsTab: "settings",
  },
  {
    slug: "csv-insight-studio",
    tabs: ["import", "quality", "explore", "export"],
    settingsTab: "export",
  },
  {
    slug: "trip-planner-studio",
    tabs: ["overview", "itinerary", "budget", "settings"],
    settingsTab: "settings",
  },
  {
    slug: "quiz-studio",
    tabs: ["library", "editor", "practice", "results", "settings"],
    settingsTab: "settings",
  },
  // Muestras M06–M10 de la prueba de portabilidad POR-01 (no se venden).
  {
    slug: "muestra-calculadora",
    tabs: ["calc", "history", "settings"],
    settingsTab: "settings",
  },
  {
    slug: "muestra-graficos",
    tabs: ["data", "chart", "settings"],
    settingsTab: "settings",
  },
  {
    slug: "muestra-tres-en-raya",
    tabs: ["game", "scores", "settings"],
    settingsTab: "settings",
  },
  {
    slug: "muestra-formulario",
    tabs: ["form", "entries", "settings"],
    settingsTab: "settings",
  },
  {
    slug: "muestra-editor",
    tabs: ["notes", "edit", "preview", "settings"],
    settingsTab: "settings",
  },
];

const url = (slug: string) =>
  pathToFileURL(resolve("demos", slug, "paquete", "artifact.html")).href;

/** Abre la demo y registra peticiones de red y errores de la página. */
async function open(page: Page, slug: string) {
  const problems: string[] = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith("file:") &&
      !r.url().startsWith("blob:") &&
      !r.url().startsWith("data:")
    )
      problems.push(`red: ${r.url()}`);
  });
  page.on("pageerror", (e) => problems.push(`error: ${e.message}`));
  page.on("dialog", (d) => {
    problems.push(`diálogo nativo: ${d.message()}`);
    void d.dismiss();
  });
  await page.goto(url(slug));
  await expect(page.locator("nav.tabs button").first()).toHaveAttribute(
    "aria-current",
    "page",
  );
  return problems;
}

const tab = (page: Page, name: string) =>
  page.click(`nav.tabs [data-tab="${name}"]`);
const kpi = (page: Page, scope: string, id: string) =>
  page.locator(`${scope} [data-kpi="${id}"] .value`);
/** Texto con los espacios normalizados (Intl separa «€» con un espacio duro). */
const text = async (page: Page, scope: string, id: string) =>
  ((await kpi(page, scope, id).textContent()) ?? "").replace(/\s/g, " ");

async function exportJson(page: Page, settingsTab: string) {
  await tab(page, settingsTab);
  await page.click("#btn-export");
  return page.inputValue("#export-text");
}

async function importJson(page: Page, settingsTab: string, text: string) {
  await tab(page, settingsTab);
  await page.fill("#import-text", text);
  await page.click("#btn-import");
  if (await page.locator("#confirm-dialog[open]").count())
    await page.click("#confirm-ok");
}

// ---------------------------------------------------------------- Comunes
for (const demo of DEMOS) {
  test.describe(`${demo.slug} · comunes`, () => {
    test("C01 · abre sin red, sin errores y recorre todas las pantallas", async ({
      page,
    }) => {
      const problems = await open(page, demo.slug);
      for (const name of demo.tabs) {
        await tab(page, name);
        await expect(page.locator(`#panel-${name}`)).toBeVisible();
      }
      expect(problems).toEqual([]);
    });

    test("C03 · exportar, reiniciar e importar conserva los datos; versión desconocida se rechaza", async ({
      page,
    }) => {
      const problems = await open(page, demo.slug);
      const before = await exportJson(page, demo.settingsTab);
      expect(JSON.parse(before)).toMatchObject({
        schemaVersion: 1,
        app: demo.slug,
      });
      await page.click("#btn-reset");
      await page.click("#confirm-ok");
      const empty = await exportJson(page, demo.settingsTab);
      expect(empty).not.toEqual(before);
      await importJson(page, demo.settingsTab, before);
      expect(await exportJson(page, demo.settingsTab)).toEqual(before);
      const v2 = JSON.stringify({ ...JSON.parse(before), schemaVersion: 2 });
      await importJson(page, demo.settingsTab, v2);
      await expect(page.locator("#import-error")).toContainText("2");
      await importJson(page, demo.settingsTab, "{no es json");
      await expect(page.locator("#import-error")).not.toBeEmpty();
      expect(await exportJson(page, demo.settingsTab)).toEqual(before);
      expect(problems).toEqual([]);
    });

    test("C04 · cambiar ES/EN no altera los datos y no hay scroll horizontal", async ({
      page,
    }) => {
      const problems = await open(page, demo.slug);
      const before = await exportJson(page, demo.settingsTab);
      const label = await page
        .locator(`nav.tabs [data-tab="${demo.tabs[0]}"]`)
        .textContent();
      await page.selectOption("#lang-select", "en");
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(
        page.locator(`nav.tabs [data-tab="${demo.tabs[0]}"]`),
      ).not.toHaveText(label ?? "");
      expect(await exportJson(page, demo.settingsTab)).toEqual(before);
      await page.selectOption("#lang-select", "es");
      for (const name of demo.tabs) {
        await tab(page, name);
        const width = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(width, `scroll horizontal en ${name}`).toBeLessThanOrEqual(0);
      }
      expect(problems).toEqual([]);
    });

    test("accesibilidad · sin fallos graves de axe en ninguna pantalla", async ({
      page,
    }) => {
      await open(page, demo.slug);
      for (const name of demo.tabs) {
        await tab(page, name);
        const results = await new AxeBuilder({ page })
          .include(`#panel-${name}`)
          .analyze();
        const serious = results.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        );
        expect(
          serious.map((v) => `${name}: ${v.id} (${v.nodes.length})`),
        ).toEqual([]);
      }
    });
  });
}

// ---------------------------------------------------------------- D01
test.describe("D01 · Project Control Studio", () => {
  const S = "#overview-body";

  test("D01-01 y D01-02 · ejemplo y cierre de R1", async ({ page }) => {
    const problems = await open(page, "project-control-studio");
    await expect(kpi(page, S, "total")).toHaveText("3");
    await expect(kpi(page, S, "active")).toHaveText("2");
    await expect(kpi(page, S, "atRisk")).toHaveText("2");
    await expect(kpi(page, S, "avg")).toHaveText("66,7 %");
    await expect(kpi(page, S, "budget")).toHaveText("17.000,00 €");
    await expect(kpi(page, S, "spent")).toHaveText("15.800,00 €");
    await expect(kpi(page, S, "deviation")).toHaveText(/^[-−]1\.200,00\s€$/);
    await tab(page, "risks");
    await page.click('#risks-table tr[data-id="R1"] [data-action="toggle"]');
    await expect(page.locator('#risks-table tr[data-id="R1"]')).toContainText(
      "Cerrado",
    );
    await tab(page, "overview");
    await expect(kpi(page, S, "atRisk")).toHaveText("1");
    expect(problems).toEqual([]);
  });

  test("D01-03 · avance 110 % o fin anterior se rechaza", async ({ page }) => {
    await open(page, "project-control-studio");
    await tab(page, "projects");
    await page.click("#btn-new-project");
    await page.fill("#pf-name", "Test");
    await page.fill("#pf-owner", "Z");
    await page.selectOption("#pf-status", "active");
    await page.fill("#pf-progress", "110");
    await page.fill("#pf-budget", "100");
    await page.fill("#pf-spent", "0");
    await page.fill("#pf-start", "2027-02-01");
    await page.fill("#pf-end", "2027-01-01");
    await page.click("#pf-save");
    await expect(page.locator("#project-form .error")).toHaveCount(2);
    await expect(page.locator("#pf-progress")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#pf-end")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await tab(page, "overview");
    await expect(kpi(page, S, "total")).toHaveText("3");
  });

  test("D01-04 · borrar P1: cancelar conserva, confirmar elimina P1 y R1", async ({
    page,
  }) => {
    await open(page, "project-control-studio");
    await tab(page, "projects");
    const del = page.locator('#projects-table tr[data-id="P1"] button.danger');
    await del.click();
    await expect(page.locator("#confirm-message")).toContainText("R1");
    await page.click("#confirm-cancel");
    await expect(page.locator('#projects-table tr[data-id="P1"]')).toHaveCount(
      1,
    );
    await del.click();
    await page.click("#confirm-ok");
    await expect(page.locator('#projects-table tr[data-id="P1"]')).toHaveCount(
      0,
    );
    await tab(page, "risks");
    await expect(page.locator('#risks-table tr[data-id="R1"]')).toHaveCount(0);
    await tab(page, "overview");
    await expect(kpi(page, S, "total")).toHaveText("2");
  });

  test("D01-05 · filtrar completados muestra solo Iris; KPIs globales iguales", async ({
    page,
  }) => {
    await open(page, "project-control-studio");
    await tab(page, "projects");
    await page.selectOption("#project-filter", "completed");
    await expect(page.locator("#projects-table tbody tr")).toHaveCount(1);
    await expect(page.locator("#projects-table tbody tr")).toContainText(
      "Iris",
    );
    await tab(page, "overview");
    await expect(kpi(page, S, "total")).toHaveText("3");
    await expect(kpi(page, S, "atRisk")).toHaveText("2");
  });

  test("C05 · un nombre con HTML se muestra como texto", async ({ page }) => {
    await open(page, "project-control-studio");
    await tab(page, "projects");
    await page.click("#btn-new-project");
    const payload = '<img src=x onerror="window.__xss=1">';
    await page.fill("#pf-name", payload);
    await page.fill("#pf-owner", "Z");
    await page.fill("#pf-start", "2027-01-01");
    await page.fill("#pf-end", "2027-01-02");
    await page.click("#pf-save");
    await expect(page.locator("#projects-table")).toContainText(payload);
    expect(
      await page.evaluate(
        () => (window as unknown as { __xss?: number }).__xss,
      ),
    ).toBeUndefined();
  });
});

// ---------------------------------------------------------------- D02
test.describe("D02 · Automation ROI Lab", () => {
  const R = "#results-body";
  const results = async (page: Page) =>
    Promise.all(
      ["hours", "gross", "net", "roi", "payback"].map((id) =>
        text(page, R, id),
      ),
    );

  test("D02-01 y D02-02 · base y conservador", async ({ page }) => {
    const problems = await open(page, "automation-roi-lab");
    await tab(page, "results");
    expect(await results(page)).toEqual([
      "72,00 h",
      "2.160,00 €",
      "1.760,00 €",
      "252,00 %",
      "3,41 meses",
    ]);
    await page.selectOption("#result-scenario", "conservative");
    expect(await results(page)).toEqual([
      "48,00 h",
      "1.440,00 €",
      "1.040,00 €",
      "108,00 %",
      "5,77 meses",
    ]);
    expect(problems).toEqual([]);
  });

  test("D02-03 · éxito 0 %", async ({ page }) => {
    await open(page, "automation-roi-lab");
    await page.fill("#in-success", "0");
    await page.click("#in-save");
    await tab(page, "results");
    const [h, , net, roi, payback] = await results(page);
    expect([h, roi, payback]).toEqual([
      "0,00 h",
      "-180,00 %",
      "Sin recuperación",
    ]);
    expect(net).toMatch(/^[-−]400,00\s€$/);
  });

  test("D02-04 · inversión 0 da N/D; minutos negativos se rechazan", async ({
    page,
  }) => {
    await open(page, "automation-roi-lab");
    await page.fill("#in-minutes", "-5");
    await page.click("#in-save");
    await expect(page.locator("#in-minutes")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await page.fill("#in-minutes", "6");
    await page.fill("#in-investment", "0");
    await page.click("#in-save");
    await tab(page, "results");
    await expect(kpi(page, R, "roi")).toHaveText("N/D");
    await expect(kpi(page, R, "payback")).toHaveText("0,00 meses");
    await expect(page.locator("body")).not.toContainText(/NaN|Infinity|∞/);
  });

  test("D02-05 · editar optimista no toca el base; mes 0 = −6.000 €", async ({
    page,
  }) => {
    await open(page, "automation-roi-lab");
    await page.selectOption("#input-scenario", "optimistic");
    await page.fill("#in-volume", "2000");
    await page.click("#in-save");
    await tab(page, "scenarios");
    await expect(
      page.locator('#compare-table tr[data-row="f.volume"] td[data-sc="base"]'),
    ).toHaveText("1.000");
    await expect(
      page.locator(
        '#compare-table tr[data-row="f.volume"] td[data-sc="optimistic"]',
      ),
    ).toHaveText("2.000");
    await expect(
      page.locator('#flow-table tr[data-month="0"] td[data-sc="base"]'),
    ).toHaveText(/^[-−]6\.000,00\s€$/);
    await expect(page.locator("#flow-chart polyline")).toHaveCount(3);
  });
});

// ---------------------------------------------------------------- D03
test.describe("D03 · CSV Insight Studio", () => {
  const FIXTURE =
    'id,team,amount\n1,A,10\n2,B,20\n2,B,20\n3,A,\n4,"C, East",30\n';

  async function importCsv(page: Page, text: string) {
    await tab(page, "import");
    await page.fill("#csv-text", text);
    await page.click("#btn-preview");
  }

  test("D03-01 · importar fixture", async ({ page }) => {
    const problems = await open(page, "csv-insight-studio");
    await importCsv(page, FIXTURE);
    await page.click("#btn-confirm-import");
    await tab(page, "quality");
    const Q = "#quality-body";
    await expect(kpi(page, Q, "rows")).toHaveText("5");
    await expect(kpi(page, Q, "cols")).toHaveText("3");
    await expect(kpi(page, Q, "empty")).toHaveText("1");
    await expect(kpi(page, Q, "dups")).toHaveText("1");
    await tab(page, "explore");
    await expect(page.locator("#numeric-column")).toHaveValue("amount");
    await expect(kpi(page, "#explore-body", "mean")).toHaveText("20,00");
    await expect(kpi(page, "#explore-body", "min")).toHaveText("10,00");
    await expect(kpi(page, "#explore-body", "max")).toHaveText("30,00");
    await page.fill("#row-filter", "East");
    await expect(page.locator("#rows-table tbody tr")).toHaveCount(1);
    await expect(kpi(page, "#explore-body", "mean")).toHaveText("20,00");
    expect(problems).toEqual([]);
  });

  test("D03-02 · CSV limpio con 4 filas que se vuelve a importar", async ({
    page,
  }) => {
    await open(page, "csv-insight-studio");
    await tab(page, "export");
    await page.click("#btn-clean");
    const clean = await page.inputValue("#clean-text");
    const lines = clean.trim().split(/\r?\n/);
    expect(lines).toEqual([
      "id,team,amount",
      "1,A,10",
      "2,B,20",
      "3,A,",
      '4,"C, East",30',
    ]);
    await importCsv(page, clean);
    await page.click("#btn-confirm-import");
    await tab(page, "quality");
    await expect(kpi(page, "#quality-body", "rows")).toHaveText("4");
    await expect(kpi(page, "#quality-body", "empty")).toHaveText("1");
    await expect(kpi(page, "#quality-body", "dups")).toHaveText("0");
  });

  test("D03-03 · fila corta o comillas abiertas: error y dataset intacto", async ({
    page,
  }) => {
    await open(page, "csv-insight-studio");
    await importCsv(page, "a,b\n1,2\n3\n");
    await expect(page.locator("#csv-error")).toContainText("2");
    await importCsv(page, 'a,b\n1,"2\n');
    await expect(page.locator("#csv-error")).toContainText(
      "Comillas sin cerrar",
    );
    await expect(page.locator("#dataset-status")).toContainText(
      "fixture.csv · 5 filas · 3 columnas",
    );
  });

  test("D03-04 · =1+1 y <script> no se ejecutan y se neutralizan al exportar", async ({
    page,
  }) => {
    await open(page, "csv-insight-studio");
    await importCsv(
      page,
      'id,note,amount\n1,=1+1,10\n2,"Dijo ""hola""",20\n3,<script>window.__xss=1</script>,30\n',
    );
    await page.click("#btn-confirm-import");
    await tab(page, "explore");
    await expect(page.locator("#rows-table")).toContainText(
      "<script>window.__xss=1</script>",
    );
    await expect(page.locator("#rows-table")).toContainText('Dijo "hola"');
    expect(
      await page.evaluate(
        () => (window as unknown as { __xss?: number }).__xss,
      ),
    ).toBeUndefined();
    await tab(page, "export");
    await page.click("#btn-clean");
    await expect(page.locator("#neutralized-notice")).toContainText("1");
    expect(await page.inputValue("#clean-text")).toContain("1,'=1+1,10");
    expect(await page.inputValue("#clean-text")).toContain('"Dijo ""hola"""');
  });

  test("D03-05 · límites y cabeceras repetidas se rechazan antes de sustituir", async ({
    page,
  }) => {
    await open(page, "csv-insight-studio");
    await importCsv(page, "a,a\n1,2\n");
    await expect(page.locator("#csv-error")).toContainText("Cabecera repetida");
    const wide = `${Array.from({ length: 51 }, (_, i) => `c${i}`).join(",")}\n`;
    await importCsv(page, wide);
    await expect(page.locator("#csv-error")).toContainText("50 columnas");
    // Escribir 5.000 líneas tecla a tecla es lentísimo: se pone el valor directamente.
    await page
      .locator("#csv-text")
      .evaluate(
        (n, v) => ((n as HTMLTextAreaElement).value = v),
        `a\n${"1\n".repeat(5001)}`,
      );
    await page.click("#btn-preview");
    await expect(page.locator("#csv-error")).toContainText("5.000");
    await expect(page.locator("#preview-card")).toHaveCount(0);
    await expect(page.locator("#dataset-status")).toContainText(
      "fixture.csv · 5 filas",
    );
  });
});

// ---------------------------------------------------------------- D04
test.describe("D04 · Trip Planner Studio", () => {
  const O = "#overview-body";
  const totals = async (page: Page) => {
    await tab(page, "overview");
    return Promise.all(
      ["days", "activities", "total", "remaining", "perPerson"].map((id) =>
        text(page, O, id),
      ),
    );
  };
  async function add(
    page: Page,
    a: {
      date: string;
      time: string;
      duration: string;
      title: string;
      cost: string;
    },
  ) {
    await tab(page, "itinerary");
    await page.click("#btn-add-activity");
    await page.fill("#af-date", a.date);
    await page.fill("#af-time", a.time);
    await page.fill("#af-duration", a.duration);
    await page.fill("#af-title", a.title);
    await page.fill("#af-cost", a.cost);
    await page.click("#af-save");
  }

  test("D04-01 · ejemplo", async ({ page }) => {
    const problems = await open(page, "trip-planner-studio");
    expect(await totals(page)).toEqual([
      "3",
      "4",
      "420,00 €",
      "180,00 €",
      "210,00 €",
    ]);
    await tab(page, "itinerary");
    await expect(page.locator('[data-day="2027-04-12"]')).toContainText(
      "Sin actividades",
    );
    expect(problems).toEqual([]);
  });

  test("D04-02 · solape con el museo", async ({ page }) => {
    await open(page, "trip-planner-studio");
    await add(page, {
      date: "2027-04-11",
      time: "10:30",
      duration: "30",
      title: "Café",
      cost: "20",
    });
    await expect(page.locator('[data-overlap="A3"]')).toContainText("Café");
    expect(await totals(page)).toEqual([
      "3",
      "5",
      "440,00 €",
      "160,00 €",
      "220,00 €",
    ]);
  });

  test("D04-03 · fecha fuera del viaje o 0 viajeros se rechaza", async ({
    page,
  }) => {
    await open(page, "trip-planner-studio");
    await add(page, {
      date: "2027-04-13",
      time: "10:00",
      duration: "30",
      title: "X",
      cost: "5",
    });
    await expect(page.locator("#af-date")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await tab(page, "overview");
    await page.fill("#tf-travelers", "0");
    await page.click("#tf-save");
    await expect(page.locator("#tf-travelers")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await page.fill("#tf-travelers", "2");
    expect(await totals(page)).toEqual([
      "3",
      "4",
      "420,00 €",
      "180,00 €",
      "210,00 €",
    ]);
  });

  test("D04-04 · 200 € más deja −20 € y avisa", async ({ page }) => {
    await open(page, "trip-planner-studio");
    await add(page, {
      date: "2027-04-12",
      time: "12:00",
      duration: "60",
      title: "Extra",
      cost: "200",
    });
    const [, , total, remaining] = await totals(page);
    expect(total).toBe("620,00 €");
    expect(remaining).toMatch(/^[-−]20,00\s€$/);
    await expect(page.locator(`${O} #over-budget`)).toBeVisible();
  });

  test("D04-05 · acortar el fin: cancelar mantiene, confirmar elimina el 11/04", async ({
    page,
  }) => {
    await open(page, "trip-planner-studio");
    await tab(page, "overview");
    await page.fill("#tf-end", "2027-04-10");
    await page.click("#tf-save");
    await expect(page.locator("#confirm-message")).toContainText("2");
    await page.click("#confirm-cancel");
    expect(await totals(page)).toEqual([
      "3",
      "4",
      "420,00 €",
      "180,00 €",
      "210,00 €",
    ]);
    await page.fill("#tf-end", "2027-04-10");
    await page.click("#tf-save");
    await page.click("#confirm-ok");
    expect(await totals(page)).toEqual([
      "1",
      "2",
      "320,00 €",
      "280,00 €",
      "160,00 €",
    ]);
  });

  test("C05 · un título con HTML se muestra como texto", async ({ page }) => {
    await open(page, "trip-planner-studio");
    const payload = '<img src=x onerror="window.__xss=1">';
    await add(page, {
      date: "2027-04-12",
      time: "08:00",
      duration: "30",
      title: payload,
      cost: "1",
    });
    await expect(page.locator('[data-day="2027-04-12"]')).toContainText(
      payload,
    );
    expect(
      await page.evaluate(
        () => (window as unknown as { __xss?: number }).__xss,
      ),
    ).toBeUndefined();
  });
});

// ---------------------------------------------------------------- D05
test.describe("D05 · Quiz Studio", () => {
  async function answer(page: Page, index: number) {
    await page.check(`#pa-${index}`);
    await page.click("#btn-confirm-answer");
    await page.click("#btn-next");
  }

  test("D05-01, D05-02 y D05-04 · responder 1,0,0, no avanzar sin respuesta y reintentar", async ({
    page,
  }) => {
    const problems = await open(page, "quiz-studio");
    await tab(page, "practice");
    await page.click("#btn-start");
    await expect(page.locator("#btn-next")).toBeDisabled();
    await page.click("#btn-confirm-answer");
    await expect(page.locator("#practice-error")).not.toBeEmpty();
    await page.check("#pa-1");
    await page.click("#btn-confirm-answer");
    await expect(page.locator("#btn-confirm-answer")).toBeDisabled();
    await expect(page.locator("#pa-0")).toBeDisabled();
    await expect(page.locator("#practice-progress")).toContainText(
      "confirmadas 1/3",
    );
    await page.click("#btn-next");
    await answer(page, 0);
    await answer(page, 0);
    const R = "#results-body";
    await expect(kpi(page, R, "correct")).toHaveText("2");
    await expect(kpi(page, R, "wrong")).toHaveText("1");
    await expect(kpi(page, R, "score")).toHaveText("66,7 %");
    await expect(page.locator("#review-table tbody tr")).toHaveCount(3);
    await expect(page.locator('#review-table tr[data-qid="Q2"]')).toContainText(
      "Error",
    );
    await page.click("#btn-retry");
    await expect(page.locator("#practice-progress")).toHaveText(
      "Pregunta 1 de 3 · confirmadas 0/3",
    );
    await expect(page.locator("#practice-prompt")).toHaveText(
      "¿Qué ayuda a proteger una cuenta?",
    );
    await tab(page, "results");
    await page.click("#confirm-cancel");
    await expect(page.locator("#panel-practice")).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("D05-03 · opciones repetidas: error y no se puede practicar", async ({
    page,
  }) => {
    await open(page, "quiz-studio");
    await page.fill("#nq-title", "Borrador");
    await page.click("#nq-save");
    await expect(page.locator("#panel-editor")).toBeVisible();
    await page.click("#btn-add-question");
    await page.fill("#qf-prompt", "¿Pregunta?");
    await page.fill("#qf-option0", "Igual");
    await page.fill("#qf-option1", "igual");
    await page.fill("#qf-option2", "Otra");
    await page.fill("#qf-option3", "Más");
    await page.check("#qf-correct0");
    await page.fill("#qf-explanation", "Porque sí.");
    await page.click("#qf-save");
    await expect(page.locator("#question-form .error").first()).toContainText(
      "distintas",
    );
    await expect(page.locator("#question-list li[data-qid]")).toHaveCount(0);
    await tab(page, "library");
    await expect(
      page.locator('[data-quiz="QZ2"] button.primary'),
    ).toBeDisabled();
  });

  test("D05-05 · salir durante un intento pide confirmación", async ({
    page,
  }) => {
    await open(page, "quiz-studio");
    await tab(page, "practice");
    await page.click("#btn-start");
    await page.check("#pa-1");
    await page.click("#btn-confirm-answer");
    await tab(page, "editor");
    await expect(page.locator("#confirm-dialog")).toBeVisible();
    await page.click("#confirm-cancel");
    await expect(page.locator("#practice-progress")).toContainText(
      "confirmadas 1/3",
    );
    await tab(page, "editor");
    await page.click("#confirm-ok");
    await expect(page.locator("#qm-title")).toBeVisible();
    await page.fill("#qm-title", "Seguridad digital editado");
  });

  test("C05 · un enunciado con HTML se muestra como texto", async ({
    page,
  }) => {
    await open(page, "quiz-studio");
    await tab(page, "editor");
    await page.click("#btn-add-question");
    const payload = '<img src=x onerror="window.__xss=1">';
    await page.fill("#qf-prompt", payload);
    for (const i of [0, 1, 2, 3]) await page.fill(`#qf-option${i}`, `op${i}`);
    await page.check("#qf-correct2");
    await page.fill("#qf-explanation", "x");
    await page.click("#qf-save");
    await expect(page.locator("#question-list")).toContainText(payload);
    expect(
      await page.evaluate(
        () => (window as unknown as { __xss?: number }).__xss,
      ),
    ).toBeUndefined();
  });
});

// ---------------------------------------------------------------- M06
test.describe("M06 · Calculadora", () => {
  test("M06-01 a M06-04 · ejemplo, división entre cero, decimales y HTML", async ({
    page,
  }) => {
    const problems = await open(page, "muestra-calculadora");
    await expect(kpi(page, "#panel-calc", "result")).toHaveText("17");
    await expect(page.locator("#history-table tbody tr")).toHaveCount(2);
    await page.fill("#in-a", "7");
    await page.fill("#in-b", "0");
    await page.selectOption("#in-op", "div");
    await page.click("#btn-calc");
    await expect(page.locator("#calc-form")).toContainText(
      "No se puede dividir entre cero.",
    );
    await expect(kpi(page, "#panel-calc", "result")).toHaveText("17");
    await page.fill("#in-a", "0,1");
    await page.fill("#in-b", "0,2");
    await page.selectOption("#in-op", "add");
    await page.click("#btn-calc");
    await expect(kpi(page, "#panel-calc", "result")).toHaveText("0,3");
    await expect(page.locator("#history-table tbody tr")).toHaveCount(3);
    await page.fill("#in-a", "<b>1</b>");
    await page.click("#btn-calc");
    await expect(page.locator("#calc-form")).toContainText(
      "Escribe un número.",
    );
    await expect(page.locator("#history-table tbody tr")).toHaveCount(3);
    expect(problems).toEqual([]);
  });
});

// ---------------------------------------------------------------- M07
test.describe("M07 · Gráfico de barras", () => {
  test("M07-01 a M07-04 · totales, orden, valor negativo y etiqueta con HTML", async ({
    page,
  }) => {
    const problems = await open(page, "muestra-graficos");
    await tab(page, "chart");
    expect(await text(page, "#panel-chart", "total")).toBe("4.380 €");
    expect(await text(page, "#panel-chart", "avg")).toBe("1.095 €");
    await expect(kpi(page, "#panel-chart", "max")).toContainText("Marzo");
    await page.selectOption("#in-sort", "desc");
    await expect(page.locator("#bars .bar-row")).toHaveCount(4);
    expect(
      await page
        .locator("#bars .bar-row")
        .evaluateAll((rows) => rows.map((r) => r.getAttribute("data-label"))),
    ).toEqual(["Marzo", "Enero", "Febrero", "Abril"]);
    await tab(page, "data");
    await page.fill("#in-label", "Mayo");
    await page.fill("#in-value", "-5");
    await page.click("#btn-add-row");
    await expect(page.locator("#row-form")).toContainText("Valor entre 0");
    await expect(page.locator("#rows-table tbody tr")).toHaveCount(4);
    await page.fill("#in-label", "<b>Mayo</b>");
    await page.fill("#in-value", "10");
    await page.click("#btn-add-row");
    await expect(page.locator("#rows-table")).toContainText("<b>Mayo</b>");
    await expect(page.locator("#rows-table b")).toHaveCount(0);
    expect(problems).toEqual([]);
  });
});

// ---------------------------------------------------------------- M08
test.describe("M08 · Tres en raya", () => {
  test("M08-01 a M08-03 · turno, victoria y casilla ocupada", async ({
    page,
  }) => {
    const problems = await open(page, "muestra-tres-en-raya");
    await expect(page.locator("#game-status")).toContainText("Ana (X)");
    await expect(page.locator("#cell-0")).toBeDisabled();
    for (const i of [2, 3, 6]) await page.click(`#cell-${i}`);
    await expect(page.locator("#board .win")).toHaveCount(3);
    await expect(page.locator("#cell-5")).toBeDisabled();
    await tab(page, "scores");
    await expect(kpi(page, "#panel-scores", "winsX")).toHaveText("3");
    expect(problems).toEqual([]);
  });

  test("M08-04 y M08-05 · la nueva partida la empieza O y acaba en empate", async ({
    page,
  }) => {
    const problems = await open(page, "muestra-tres-en-raya");
    await page.click("#btn-new-game");
    await expect(page.locator("#game-status")).toContainText("Bruno (O)");
    for (const i of [0, 1, 2, 4, 3, 5, 7, 6, 8]) await page.click(`#cell-${i}`);
    await expect(page.locator("#board .win")).toHaveCount(0);
    await tab(page, "scores");
    await expect(kpi(page, "#panel-scores", "draws")).toHaveText("2");
    expect(problems).toEqual([]);
  });
});

// ---------------------------------------------------------------- M09
test.describe("M09 · Inscripciones", () => {
  test("M09-01 a M09-04 · errores, alta, correo repetido y CSV seguro", async ({
    page,
  }) => {
    const problems = await open(page, "muestra-formulario");
    await page.click("#btn-submit");
    await expect(page.locator("#signup-form .error")).not.toHaveCount(0);
    await tab(page, "entries");
    await expect(kpi(page, "#panel-entries", "total")).toHaveText("3");
    await tab(page, "form");
    await page.fill("#in-name", "=HYPERLINK(1)");
    await page.fill("#in-email", "nuevo@example.com");
    await page.fill("#in-age", "30");
    await page.selectOption("#in-session", "morning");
    await page.check("#in-accept");
    await page.click("#btn-submit");
    await tab(page, "entries");
    await expect(kpi(page, "#panel-entries", "total")).toHaveText("4");
    await expect(kpi(page, "#panel-entries", "morning")).toHaveText("3 / 5");
    await page.click("#btn-csv");
    expect(await page.inputValue("#csv-text")).toContain("'=HYPERLINK(1)");
    await tab(page, "form");
    await page.fill("#in-name", "Otra");
    await page.fill("#in-email", "nuevo@example.com");
    await page.fill("#in-age", "30");
    await page.selectOption("#in-session", "afternoon");
    await page.check("#in-accept");
    await page.click("#btn-submit");
    await expect(page.locator("#signup-form")).toContainText(
      "Ese correo ya está inscrito.",
    );
    expect(problems).toEqual([]);
  });
});

// ---------------------------------------------------------------- M10
test.describe("M10 · Editor de notas", () => {
  test("M10-01 a M10-04 · vista previa, recuento, título vacío y HTML como texto", async ({
    page,
  }) => {
    const problems = await open(page, "muestra-editor");
    await tab(page, "preview");
    await expect(page.locator("#preview li")).toHaveCount(3);
    await expect(page.locator("#preview li strong")).toHaveText("Pan");
    await tab(page, "edit");
    await expect(page.locator("#edit-stats")).toContainText("15 palabras");
    const payload = '<img src=x onerror="window.__xss=1">';
    await page.fill("#in-body", `# Hola\n\n${payload} **ok**`);
    await expect(page.locator("#edit-stats")).toContainText("6 palabras");
    await page.fill("#in-title", "");
    await page.click("#btn-save");
    await expect(page.locator("#edit-form")).toContainText(
      "El título tiene que tener entre 1 y 80 caracteres.",
    );
    await page.fill("#in-title", "Prueba");
    await page.click("#btn-save");
    await tab(page, "preview");
    await expect(page.locator("#preview p")).toContainText(payload);
    await expect(page.locator("#preview img")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => (window as unknown as { __xss?: number }).__xss,
      ),
    ).toBeUndefined();
    expect(problems).toEqual([]);
  });

  test("M10-05 · crear una nota la deja abierta; borrar pide confirmación", async ({
    page,
  }) => {
    const problems = await open(page, "muestra-editor");
    await page.click("#btn-new");
    await expect(kpi(page, "#panel-notes", "count")).toHaveText("3");
    await tab(page, "edit");
    await expect(page.locator("#in-title")).toHaveValue("Nota sin título");
    await tab(page, "notes");
    await page.locator('[data-action="delete"]').first().click();
    await page.click("#confirm-cancel");
    await expect(kpi(page, "#panel-notes", "count")).toHaveText("3");
    await page.locator('[data-action="delete"]').first().click();
    await page.click("#confirm-ok");
    await expect(kpi(page, "#panel-notes", "count")).toHaveText("2");
    expect(problems).toEqual([]);
  });
});
