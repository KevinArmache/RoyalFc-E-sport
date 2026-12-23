"use client";

import { useId, useState } from "react";
import dynamic from "next/dynamic";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useAdminForm } from "@/components/admin/form-context";
import { MediaPicker } from "@/components/admin/media-picker";
import { MediaThumb } from "@/components/admin/media-thumb";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { maxLength } from "@/cms/fields";

// L'éditeur de texte n'est chargé que sur les formulaires qui en ont besoin.
const RichTextEditor = dynamic(() => import("@/components/admin/rich-text-editor"), {
  ssr: false,
  loading: () => <div className="fx-skeleton h-60 rounded-md" />,
});

const INPUTS = {
  text: {},
  slug: { autoCapitalize: "none", spellCheck: false },
  number: { inputMode: "numeric" },
  datetime: { type: "datetime-local" },
  date: { type: "date" },
  url: { type: "url", placeholder: "https://", autoCapitalize: "none", spellCheck: false },
  link: { autoCapitalize: "none", spellCheck: false },
  email: { type: "email", autoComplete: "off" },
};

// Champ d'un formulaire du dashboard, d'après sa description (cms/fields.js).
export function FieldInput({ spec, value, error, onChange }) {
  const { type, label, hint, required } = spec;
  if (type === "boolean") return <SwitchField spec={spec} value={value} onChange={onChange} />;
  if (type === "media") return <MediaField spec={spec} value={value} error={error} onChange={onChange} />;
  if (type === "list") return <ListField spec={spec} value={value} error={error} onChange={onChange} />;

  return (
    <Field
      label={label}
      aside={required ? null : <span className="text-xs text-muted-foreground">Facultatif</span>}
      error={error}
      hint={hint}
    >
      {(field) => {
        const common = { ...field, name: spec.name, required };
        const change = (event) => onChange(event.target.value);

        if (type === "richText") return <RichTextEditor {...field} label={label} value={value} onChange={onChange} />;
        if (type === "textarea") return <Textarea {...common} value={value} onChange={change} maxLength={maxLength(spec)} />;
        if (type === "select") return <OptionSelect {...common} options={spec.options} emptyLabel={spec.emptyLabel} value={value} onChange={change} />;
        if (type === "relation") return <RelationSelect {...common} to={spec.to} value={value} onChange={change} />;
        return <Input {...common} {...INPUTS[type]} value={value} onChange={change} maxLength={maxLength(spec)} />;
      }}
    </Field>
  );
}

function OptionSelect({ options, emptyLabel, required, ...props }) {
  return (
    <Select required={required} {...props}>
      {!required && <option value="">{emptyLabel ?? "Aucun"}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}

function RelationSelect({ to, required, ...props }) {
  const options = useAdminForm().relations[to] ?? [];

  return (
    <Select required={required} {...props}>
      <option value="">{options.length === 0 ? "Aucun choix pour l'instant" : required ? "Choisir" : "Aucun"}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}

function SwitchField({ spec, value, onChange }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border border-border bg-background px-3.5 py-2.5">
      <div className="min-w-0">
        <Label htmlFor={id}>{spec.label}</Label>
        {spec.hint && (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {spec.hint}
          </p>
        )}
      </div>
      <Switch id={id} name={spec.name} checked={value} onCheckedChange={onChange} aria-describedby={spec.hint ? `${id}-hint` : undefined} />
    </div>
  );
}

function MediaField({ spec, value, error, onChange }) {
  const { medias } = useAdminForm();
  const [picked, setPicked] = useState(null);
  const media = picked?.id === value ? picked : medias[value];

  return (
    <Field label={spec.label} aside={spec.required ? null : <span className="text-xs text-muted-foreground">Facultatif</span>} error={error} hint={spec.hint}>
      {(field) => (
        <div className="flex items-center gap-3">
          <MediaThumb media={value ? media : null} fit={/logo/i.test(spec.name) ? "contain" : "cover"} className="size-20 shrink-0" />
          <div className="flex min-w-0 flex-wrap gap-2">
            <MediaPicker
              kind={spec.kind}
              onPick={(next) => {
                setPicked(next);
                onChange(next.id);
              }}
            >
              <Button {...field} variant="outline" size="sm" data-field={spec.name}>
                {value ? "Remplacer" : "Choisir"}
              </Button>
            </MediaPicker>
            {value && (
              <Button variant="ghost" size="sm" onClick={() => onChange("")}>
                Retirer
              </Button>
            )}
          </div>
        </div>
      )}
    </Field>
  );
}

function ListField({ spec, value, error, onChange }) {
  const id = useId();
  const { columns } = spec;
  const update = (index, name, cell) =>
    onChange(value.map((row, position) => (position === index ? { ...row, [name]: cell } : row)));
  const add = () =>
    onChange([...value, Object.fromEntries(columns.map((column) => [column.name, column.options?.[0].value ?? ""]))]);

  return (
    <fieldset className="flex min-w-0 flex-col gap-2" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-2 text-sm font-semibold tracking-tight">{spec.label}</legend>
      {value.map((row, index) => (
        // Une ligne n'a pas d'identifiant : son rang suffit, les champs sont contrôlés.
        <div key={index} className="flex items-start gap-2">
          <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            {columns.map((column) => {
              const props = {
                "aria-label": `${column.label}, ligne ${index + 1}`,
                value: row[column.name] ?? "",
                onChange: (event) => update(index, column.name, event.target.value),
              };
              return column.type === "select" ? (
                <OptionSelect key={column.name} {...props} options={column.options} required />
              ) : (
                <Input
                  key={column.name}
                  {...props}
                  aria-invalid={error ? true : undefined}
                  placeholder={column.type === "url" ? "https://" : column.label}
                  maxLength={column.max}
                  type={column.type === "url" ? "url" : "text"}
                />
              );
            })}
          </div>
          <Button variant="ghost" size="icon" aria-label={`Retirer la ligne ${index + 1}`} onClick={() => onChange(value.filter((_, position) => position !== index))}>
            <Trash2Icon aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" className="self-start" onClick={add}>
        <PlusIcon aria-hidden="true" />
        {spec.addLabel}
      </Button>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      {spec.hint && <p className="text-xs text-muted-foreground">{spec.hint}</p>}
    </fieldset>
  );
}
