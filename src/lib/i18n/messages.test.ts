import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import es from "../../../messages/es.json";

type Tree = { [key: string]: string | Tree };

function keys(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string"
      ? [`${prefix}${key}`]
      : keys(value, `${prefix}${key}.`),
  );
}

function leaves(tree: Tree): [string, string][] {
  const out: [string, string][] = [];
  const walk = (t: Tree, prefix: string) => {
    for (const [k, v] of Object.entries(t)) {
      if (typeof v === "string") out.push([`${prefix}${k}`, v]);
      else walk(v, `${prefix}${k}.`);
    }
  };
  walk(tree, "");
  return out;
}

// Variables ICU ({name} o {n, plural, ...}) y etiquetas (<strong>) de un
// mensaje. El texto de las ramas de un plural ({persona}) no cuenta.
function placeholders(text: string): string[] {
  const vars = [
    ...text.matchAll(
      /(?<!(?:zero|one|two|few|many|other|=\d+)\s*)\{(\w+)\s*[,}]/g,
    ),
  ].map((m) => m[1]);
  const tags = [...text.matchAll(/<(\w+)>/g)].map((m) => `<${m[1]}>`);
  return [...new Set([...vars, ...tags])].sort();
}

describe("mensajes ES/EN", () => {
  it("tienen exactamente las mismas claves", () => {
    expect(keys(en as Tree).sort()).toEqual(keys(es as Tree).sort());
  });

  it("ningún texto está vacío", () => {
    for (const [key, value] of [...leaves(es as Tree), ...leaves(en as Tree)]) {
      expect(value.trim(), key).not.toBe("");
    }
  });

  it("usan las mismas variables y etiquetas en los dos idiomas", () => {
    const english = new Map(leaves(en as Tree));
    for (const [key, value] of leaves(es as Tree)) {
      expect(placeholders(english.get(key) ?? ""), key).toEqual(
        placeholders(value),
      );
    }
  });
});
