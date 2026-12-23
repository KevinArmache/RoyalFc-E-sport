"use client";

import { useId, useState, useTransition } from "react";
import { CheckIcon, TriangleAlertIcon } from "lucide-react";
import { discardAction } from "@/actions/content";
import { savePaletteAction } from "@/actions/site";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { notify } from "@/components/admin/notify";
import { PreviewButton } from "@/components/admin/preview-button";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { checkContrast, COLOR_TOKENS, getPalette, isColor, paletteVariables } from "@/cms/palettes";
import { cn } from "@/lib/utils";

export function PalettesEditor({ palettes }) {
  const [currentId, setCurrentId] = useState(palettes[0].id);

  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Palette" className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {palettes.map(({ id, label, colors, hasChanges }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === currentId}
            onClick={() => setCurrentId(id)}
            className={cn(
              "flex min-h-14 items-center gap-3 rounded-md border px-3 text-left text-sm font-semibold transition-all active:scale-[0.98]",
              id === currentId ? "border-primary shadow-glow" : "border-border hover:bg-surface",
            )}
          >
            <span aria-hidden="true" className="flex shrink-0 overflow-hidden rounded-full border border-border">
              <span className="size-5" style={{ background: colors.background }} />
              <span className="size-5" style={{ background: colors.primary }} />
            </span>
            <span className="min-w-0">{label}</span>
            {hasChanges && <span role="img" aria-label="à publier" className="ml-auto size-2 shrink-0 rounded-full bg-primary" />}
          </button>
        ))}
      </div>
      {palettes.map((palette) => (
        <div key={palette.id} hidden={palette.id !== currentId}>
          <PaletteForm key={palette.updatedAt} palette={palette} />
        </div>
      ))}
    </div>
  );
}

function PaletteForm({ palette }) {
  const [colors, setColors] = useState(palette.colors);
  const [pending, startTransition] = useTransition();
  const valid = Object.values(colors).every(isColor);
  // Pendant la frappe d'un code couleur, l'aperçu garde la dernière couleur valable.
  const shown = Object.fromEntries(Object.entries(colors).map(([name, value]) => [name, isColor(value) ? value : palette.colors[name]]));
  const checks = checkContrast(shown);
  const readable = checks.every(({ ok }) => ok);
  const defaults = getPalette(palette.id).colors;

  const save = (publish) =>
    startTransition(async () => notify(await savePaletteAction(palette.id, { updatedAt: palette.updatedAt, publish }, colors)));

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Card spotlight={false}>
        <CardHeader className="flex-row flex-wrap items-center justify-between">
          <CardTitle>{palette.label}</CardTitle>
          <StatusBadge row={palette} />
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {COLOR_TOKENS.map(({ name, label }) => (
              <ColorField key={name} label={label} value={colors[name]} onChange={(value) => setColors({ ...colors, [name]: value })} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={pending || !valid || !readable} aria-busy={pending} onClick={() => save(true)}>
              Publier
            </Button>
            <Button variant="outline" disabled={pending || !valid || !readable} onClick={() => save(false)}>
              Enregistrer en brouillon
            </Button>
            <Button variant="ghost" disabled={pending} onClick={() => setColors(defaults)}>
              Couleurs d&apos;origine
            </Button>
            {palette.hasChanges && (
              <ConfirmButton
                action={() => discardAction("appearance", palette.id)}
                title="Abandonner les modifications ?"
                description="La palette redevient celle affichée sur le site."
                confirmLabel="Abandonner"
                variant="ghost"
              >
                Abandonner
              </ConfirmButton>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        <div
          style={{ ...paletteVariables(shown), colorScheme: palette.id.endsWith("dark") ? "dark" : "light" }}
          className="flex flex-col gap-4 rounded-lg border border-border bg-background p-5 text-foreground sm:p-6"
        >
          <p className="text-xs font-bold tracking-[0.2em] text-primary-text uppercase">Aperçu</p>
          <p className="text-3xl leading-none font-extrabold tracking-tighter">
            Royal FC <span className="text-primary-text">{palette.label.split(" ")[0]}</span>
          </p>
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
            <p className="font-semibold">Une carte du site</p>
            <p className="text-sm text-muted-foreground">Un texte discret, comme une date ou une légende.</p>
            <span className="inline-flex h-11 items-center self-start rounded-md bg-primary px-5 font-semibold text-primary-foreground">Bouton</span>
          </div>
        </div>
        <ul aria-label="Contrôle du contraste" className="flex flex-col gap-1.5 text-sm">
          {checks.map(({ label, ratio, ok }) => (
            <li key={label} className={cn("flex items-center gap-2", ok ? "text-muted-foreground" : "font-semibold text-destructive")}>
              {ok ? <CheckIcon aria-hidden="true" className="size-4 text-success" /> : <TriangleAlertIcon aria-hidden="true" className="size-4" />}
              {label}
              <span className="ml-auto font-mono text-xs">
                {ratio.toFixed(1)} {ok ? "" : "(4,5 minimum)"}
              </span>
            </li>
          ))}
        </ul>
        <PreviewButton path={palette.id.startsWith("esport") ? "/esport" : "/football"}>Aperçu du site avec les brouillons</PreviewButton>
      </div>
    </div>
  );
}

function ColorField({ label, value, onChange }) {
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <input
        type="color"
        aria-label={`${label}, choisir`}
        value={isColor(value) ? value : "#000000"}
        onChange={(event) => onChange(event.target.value)}
        className="size-11 shrink-0 cursor-pointer rounded-md border border-border bg-transparent p-1"
      />
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="text-xs font-semibold text-muted-foreground">
          {label}
        </label>
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value.trim())}
          maxLength={7}
          spellCheck={false}
          autoCapitalize="none"
          aria-invalid={!isColor(value) || undefined}
          className="h-9 font-mono text-sm"
        />
      </div>
    </div>
  );
}
