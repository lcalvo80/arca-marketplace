"use client";

import { savePricing } from "@/app/[locale]/dashboard/actions";
import { AutosaveForm, FieldError } from "@/components/dashboard/autosave-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  artifactId: string;
  autosave: boolean;
  initial: {
    priceCents: number;
    currency: "EUR" | "USD";
    license: "personal" | "commercial";
  };
  feeLabel: string | null;
};

const selectClass =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3";

export function PricingForm({
  artifactId,
  autosave,
  initial,
  feeLabel,
}: Props) {
  return (
    <AutosaveForm
      save={(v) => savePricing(artifactId, v)}
      autosave={autosave}
      submitLabel={autosave ? "Guardar ahora" : "Guardar precio y licencia"}
      warning="El precio y la licencia se cambian sin pasar por revisión."
      className="space-y-6"
    >
      {(e) => (
        <>
          <div className="grid gap-6 sm:grid-cols-[1fr_10rem]">
            <div className="space-y-1.5">
              <Label htmlFor="price">Precio</Label>
              <Input
                id="price"
                name="price"
                inputMode="decimal"
                defaultValue={
                  initial.priceCents === 0
                    ? "0"
                    : (initial.priceCents / 100).toFixed(2).replace(".", ",")
                }
                aria-describedby="price-hint"
                aria-invalid={e.price ? true : undefined}
              />
              <p id="price-hint" className="text-muted-foreground text-xs">
                Escribe 0 para ofrecerlo gratis. El mínimo de pago es 1.
                {feeLabel ? ` Arca se queda el ${feeLabel} de cada venta.` : ""}
              </p>
              <FieldError id="price-error" message={e.price} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="currency">Moneda</Label>
              {/* D05: en el lanzamiento solo se vende en euros. */}
              <select
                id="currency"
                name="currency"
                defaultValue="EUR"
                className={selectClass}
                aria-describedby="currency-help"
              >
                <option value="EUR">Euro (€)</option>
              </select>
              <p id="currency-help" className="text-muted-foreground text-sm">
                De momento Arca solo vende en euros y en España.
              </p>
            </div>
          </div>
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Licencia</legend>
            {(
              [
                [
                  "personal",
                  "Uso personal",
                  "Quien lo compra puede usarlo para sí, no revenderlo ni usarlo con clientes.",
                ],
                [
                  "commercial",
                  "Uso comercial",
                  "Quien lo compra también puede usarlo en proyectos de pago o con clientes.",
                ],
              ] as const
            ).map(([value, title, text]) => (
              <label
                key={value}
                className="bg-card flex cursor-pointer gap-3 rounded-2xl border p-4"
              >
                <input
                  type="radio"
                  name="license"
                  value={value}
                  defaultChecked={initial.license === value}
                  className="accent-primary mt-1"
                />
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="text-muted-foreground text-sm">{text}</span>
                </span>
              </label>
            ))}
          </fieldset>
        </>
      )}
    </AutosaveForm>
  );
}
