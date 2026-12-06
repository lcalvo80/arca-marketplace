"use client";

import {
  BookOpenIcon,
  HomeIcon,
  MonitorIcon,
  MoonIcon,
  NewspaperIcon,
  SearchIcon,
  SunIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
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

const pages = [
  { href: "/", label: "Inicio", icon: HomeIcon },
  { href: "/brand", label: "Manual de marca", icon: BookOpenIcon },
  { href: "/press", label: "Kit de prensa", icon: NewspaperIcon },
];

/** Paleta de comandos: ⌘K / Ctrl+K. Más adelante buscará artefactos y creadores. */
export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { setTheme } = useTheme();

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
        <span className="sr-only flex-1 text-left sm:not-sr-only">Buscar…</span>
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
        title="Paleta de comandos"
        description="Busca páginas y acciones"
      >
        <Command>
          <CommandInput placeholder="Escribe un comando o busca…" />
          <CommandList>
            <CommandEmpty>
              Sin resultados. Prueba con otra palabra.
            </CommandEmpty>
            <CommandGroup heading="Páginas">
              {pages.map(({ href, label, icon: Icon }) => (
                <CommandItem
                  key={href}
                  onSelect={() => run(() => router.push(href))}
                >
                  <Icon strokeWidth={1.5} /> {label}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Tema">
              <CommandItem onSelect={() => run(() => setTheme("dark"))}>
                <MoonIcon strokeWidth={1.5} /> Oscuro
              </CommandItem>
              <CommandItem onSelect={() => run(() => setTheme("light"))}>
                <SunIcon strokeWidth={1.5} /> Claro
              </CommandItem>
              <CommandItem onSelect={() => run(() => setTheme("system"))}>
                <MonitorIcon strokeWidth={1.5} /> Sistema
                <CommandShortcut>Auto</CommandShortcut>
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
