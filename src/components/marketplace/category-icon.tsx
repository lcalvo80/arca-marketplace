import {
  BriefcaseIcon,
  ChartColumnIcon,
  CodeIcon,
  Gamepad2Icon,
  GraduationCapIcon,
  HeartPulseIcon,
  ListChecksIcon,
  type LucideIcon,
  MegaphoneIcon,
  PaletteIcon,
  SparklesIcon,
  WorkflowIcon,
  WrenchIcon,
} from "lucide-react";

/** Los iconos de categoría se guardan por nombre en la base de datos. */
const ICONS: Record<string, LucideIcon> = {
  "list-checks": ListChecksIcon,
  "graduation-cap": GraduationCapIcon,
  briefcase: BriefcaseIcon,
  megaphone: MegaphoneIcon,
  "chart-column": ChartColumnIcon,
  palette: PaletteIcon,
  code: CodeIcon,
  "gamepad-2": Gamepad2Icon,
  "heart-pulse": HeartPulseIcon,
  wrench: WrenchIcon,
  workflow: WorkflowIcon,
};

/** Nombres de icono que acepta una categoría (el admin elige entre estos). */
export const CATEGORY_ICON_NAMES = Object.keys(ICONS);

export function CategoryIcon({
  name,
  className,
}: {
  name: string | null;
  className?: string;
}) {
  const Icon = (name && ICONS[name]) || SparklesIcon;
  return <Icon className={className} strokeWidth={1.5} aria-hidden />;
}
