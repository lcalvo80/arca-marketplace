"use client";

import { SlidersHorizontalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("explore");
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="lg:hidden">
          <SlidersHorizontalIcon strokeWidth={1.5} aria-hidden />
          {activeCount > 0
            ? t("filtersCount", { count: activeCount })
            : t("filters")}
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="overflow-y-auto p-6">
        <SheetHeader className="p-0">
          <SheetTitle>{t("filters")}</SheetTitle>
          <SheetDescription>{t("sheetText")}</SheetDescription>
        </SheetHeader>
        <FilterForm {...props} />
      </SheetContent>
    </Sheet>
  );
}
