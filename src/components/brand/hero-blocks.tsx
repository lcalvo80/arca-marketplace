import { cn } from "@/lib/utils";

// Ilustración decorativa del hero: las tres piezas del logo en grande, como
// bloques translúcidos. Solo en pantallas muy anchas (xl) y sin peso para lectores de pantalla.
const BLOCKS = [
  { className: "top-[8%] left-[38%] size-56", opacity: "opacity-55" },
  { className: "top-[56%] left-[34%] size-56", opacity: "opacity-70" },
  { className: "top-[30%] left-[4%] size-64", opacity: "opacity-95" },
] as const;

export function HeroBlocks({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] max-w-xl xl:block",
        className,
      )}
    >
      <div className="relative h-full [transform:perspective(1200px)_rotateY(-14deg)_rotateX(6deg)]">
        {BLOCKS.map(({ className: position, opacity }) => (
          <div
            key={position}
            className={cn(
              "absolute rounded-[2.75rem] border border-white/15 backdrop-blur-sm",
              "from-signal/90 to-signal/25 bg-linear-to-br shadow-[0_40px_80px_-40px_rgb(200_242_90/0.45)]",
              "light:from-lagoon/90 light:to-lagoon/30 light:border-white/60 light:shadow-[0_40px_80px_-40px_rgb(14_94_90/0.45)]",
              position,
              opacity,
            )}
          />
        ))}
      </div>
    </div>
  );
}
