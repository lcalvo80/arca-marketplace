"use client";

import { SlidersHorizontalIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FilterForm } from "./filter-form";

/** En móvil los filtros viven en un panel para que los resultados se vean primero. */
export function MobileFilters({
  activeCount,
  ...props
}: ComponentProps<typeof FilterForm> & { activeCount: number }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="lg:hidden">
          <SlidersHorizontalIcon strokeWidth={1.5} aria-hidden />
          Filtros{activeCount > 0 ? ` (${activeCount})` : ""}
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="overflow-y-auto p-6">
        <SheetHeader className="p-0">
          <SheetTitle>Filtros</SheetTitle>
          <SheetDescription>
            Afina el catálogo a lo que buscas.
          </SheetDescription>
        </SheetHeader>
        <FilterForm {...props} />
      </SheetContent>
    </Sheet>
  );
}
