"use client";

import {
  BookOpenIcon,
  CompassIcon,
  HomeIcon,
  LoaderCircleIcon,
  MonitorIcon,
  MoonIcon,
  NewspaperIcon,
  PackageIcon,
  SearchIcon,
  SunIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";

type Suggestion = {
  slug: string;
  title: string;
  creatorName: string;
  categoryName: string | null;
};

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * Las páginas y acciones se filtran por texto. Los artefactos ya vienen filtrados
 * del servidor, así que siempre se muestran, por debajo de las páginas que coinciden.
 */
function commandFilter(value: string, search: string, keywords?: string[]) {
  if (value.startsWith("artefacto-") || value === "buscar-en-catalogo") {
    return 0.5;
  }
  const haystack = normalize([value, ...(keywords ?? [])].join(" "));
  return haystack.includes(normalize(search.trim())) ? 1 : 0;
}

const pages = [
  { href: "/", label: "home", icon: HomeIcon },
  { href: "/explore", label: "explore", icon: CompassIcon },
  { href: "/brand", label: "brand", icon: BookOpenIcon },
  { href: "/press", label: "press", icon: NewspaperIcon },
] as const;

/** Paleta de comandos: ⌘K / Ctrl+K. Busca artefactos del catálogo y páginas. */
export function CommandMenu() {
  const t = useTranslations("command");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  /** Última búsqueda respondida: si no es la escrita, aún se está buscando. */
  const [answered, setAnswered] = useState("");
  const router = useRouter();
  const { setTheme } = useTheme();
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (res.ok) setResults((await res.json()).results as Suggestion[]);
      } catch {
        // Búsqueda cancelada o sin red: se mantienen los resultados anteriores.
      }
      if (!controller.signal.aborted) setAnswered(q);
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((value) => !value);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  function run(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <>
      <Button
        variant="outline"
        className="text-muted-foreground w-11 justify-center gap-2 px-0 sm:w-64 sm:justify-start sm:px-5"
        onClick={() => setOpen(true)}
      >
        <SearchIcon strokeWidth={1.5} />
        <span className="sr-only flex-1 text-left sm:not-sr-only">
          {t("search")}
        </span>
        <kbd
          aria-hidden="true"
          className="bg-muted text-muted-foreground hidden rounded-md px-1.5 font-mono text-[0.7rem] sm:inline"
        >
          ⌘K
        </kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t("title")}
        description={t("description")}
      >
        <Command filter={commandFilter}>
          <CommandInput
            placeholder={t("placeholder")}
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>{t("empty")}</CommandEmpty>
            <CommandGroup heading={t("pages")}>
              {pages.map(({ href, label, icon: Icon }) => (
                <CommandItem
                  key={href}
                  onSelect={() => run(() => router.push(href))}
                >
                  <Icon strokeWidth={1.5} /> {t(label)}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading={t("theme")}>
              <CommandItem onSelect={() => run(() => setTheme("dark"))}>
                <MoonIcon strokeWidth={1.5} /> {t("dark")}
              </CommandItem>
              <CommandItem onSelect={() => run(() => setTheme("light"))}>
                <SunIcon strokeWidth={1.5} /> {t("light")}
              </CommandItem>
              <CommandItem onSelect={() => run(() => setTheme("system"))}>
                <MonitorIcon strokeWidth={1.5} /> {t("system")}
                <CommandShortcut>{t("auto")}</CommandShortcut>
              </CommandItem>
            </CommandGroup>
            {q.length >= 2 ? (
              <CommandGroup heading={t("artifacts")}>
                <p
                  role="status"
                  className={cn(
                    "text-muted-foreground flex items-center gap-2 px-2 text-sm",
                    answered !== q && "py-1.5",
                  )}
                >
                  {answered !== q ? (
                    <>
                      <LoaderCircleIcon
                        aria-hidden
                        className="size-4 animate-spin"
                      />
                      {t("searching")}
                    </>
                  ) : null}
                </p>
                {results.map((r) => (
                  <CommandItem
                    key={r.slug}
                    value={`artefacto-${r.slug}`}
                    onSelect={() => run(() => router.push(`/a/${r.slug}`))}
                  >
                    <PackageIcon strokeWidth={1.5} />
                    <span className="flex-1 truncate">{r.title}</span>
                    <span className="text-muted-foreground truncate text-xs">
                      {r.creatorName}
                    </span>
                  </CommandItem>
                ))}
                <CommandItem
                  value="buscar-en-catalogo"
                  onSelect={() =>
                    run(() =>
                      router.push(`/explore?q=${encodeURIComponent(q)}`),
                    )
                  }
                >
                  <SearchIcon strokeWidth={1.5} /> {t("searchCatalog", { q })}
                </CommandItem>
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
