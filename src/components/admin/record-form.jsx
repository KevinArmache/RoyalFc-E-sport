"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { FieldInput } from "@/components/admin/field-input";
import { AdminFormProvider } from "@/components/admin/form-context";
import { notify } from "@/components/admin/notify";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PendingDots } from "@/components/ui/pending-dots";
import { isVisible } from "@/cms/fields";
import { cn } from "@/lib/utils";

// Formulaire commun à tous les écrans d'édition.
//   groups      [{ title, description, fields }]
//   values      valeurs de départ ; updatedAt : date de cette version (null : jamais enregistrée)
//   onSave      ({ updatedAt, publish, isExample }, values) => résultat de la Server Action
//   onSaved     appelée après une réussite, avec ce résultat
//   children    boutons ajoutés à la barre d'actions
export function RecordForm({ groups, values: initial, updatedAt, isExample = false, context, onSave, onSaved, compact, children }) {
  const formRef = useRef(null);
  const [values, setValues] = useState(initial);
  const [example, setExample] = useState(isExample);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [version, setVersion] = useState(updatedAt);
  const [received, setReceived] = useState(updatedAt);
  // Bouton en cours : "draft", "publish" ou null.
  const [running, setRunning] = useState(null);
  const [pending, startTransition] = useTransition();

  // Une autre version arrive du serveur (modifications abandonnées, autre administrateur) : elle
  // remplace l'écran, sauf si une saisie est en cours. Notre propre enregistrement est ignoré.
  if (updatedAt !== received) {
    setReceived(updatedAt);
    if (updatedAt !== version && !dirty) {
      setValues(initial);
      setExample(isExample);
      setErrors({});
      setMessage(null);
      setVersion(updatedAt);
    }
  }

  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    // Premier champ en erreur ; pour une liste, son message.
    const target =
      formRef.current?.querySelector('[aria-invalid="true"]') ?? formRef.current?.querySelector('p[role="alert"]');
    target?.focus();
    target?.scrollIntoView({ block: "center" });
  }, [errors]);

  function change(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setDirty(true);
  }

  function save(publish) {
    const sent = values;
    setRunning(publish ? "publish" : "draft");
    startTransition(async () => {
      const result = await onSave({ updatedAt: version, publish, isExample: example }, sent);
      setErrors(result.errors ?? {});
      setMessage(result.success ? null : result.message);
      if (result.success) {
        notify(result);
        if (result.updatedAt) setVersion(result.updatedAt);
        // Ce qui a été tapé pendant l'enregistrement reste à enregistrer.
        setValues((current) => {
          if (current === sent) setDirty(false);
          return current;
        });
        onSaved?.(result);
      }
    });
  }

  return (
    <AdminFormProvider value={context}>
      <form
        ref={formRef}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          // Une fenêtre ouverte depuis le formulaire (choix d'image) ne doit pas l'envoyer.
          if (event.target === event.currentTarget && !pending) save(false);
        }}
        className="flex flex-col gap-6"
      >
        {message && <Notice tone="error">{message}</Notice>}
        {groups.map((group, index) => {
          const fields = group.fields.filter((spec) => isVisible(spec, values));
          return (
            <div
              key={group.title ?? index}
              className={cn("flex flex-col gap-5", !compact && "rounded-lg border border-border bg-card p-5 shadow-card sm:p-6")}
            >
              {group.title && (
                <div>
                  <h2 className="text-lg font-bold tracking-tight sm:text-xl">{group.title}</h2>
                  {group.description && <p className="mt-1 text-sm text-muted-foreground">{group.description}</p>}
                </div>
              )}
              <div className="grid items-start gap-5 md:grid-cols-2">
                {fields.map((spec) => (
                  <div key={spec.name} className={cn("min-w-0", ["textarea", "list", "richText"].includes(spec.type) && "md:col-span-2")}>
                    <FieldInput spec={spec} value={values[spec.name]} error={errors[spec.name]} onChange={(value) => change(spec.name, value)} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {isExample && (
          <Notice>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {example ? "C'est un contenu d'exemple : il porte la mention « Exemple » sur le site." : "Ce contenu ne sera plus marqué « Exemple »."}
              <Button variant="outline" size="sm" onClick={() => { setExample(!example); setDirty(true); }}>
                {example ? "C'est un vrai contenu" : "Remettre la mention"}
              </Button>
            </div>
          </Notice>
        )}

        <div
          className={cn(
            "flex flex-wrap items-center gap-2",
            !compact && "sticky bottom-0 z-20 -mx-5 border-t border-border bg-background/90 px-5 py-3 backdrop-blur-md sm:mx-0 sm:rounded-t-lg sm:border-x",
          )}
          style={compact ? undefined : { paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))" }}
        >
          <Button disabled={pending} aria-busy={pending && running === "publish"} onClick={() => save(true)}>
            {pending && running === "publish" && <PendingDots />}
            Publier
          </Button>
          <Button type="submit" variant="outline" disabled={pending} aria-busy={pending && running === "draft"}>
            {pending && running === "draft" && <PendingDots />}
            <span className="sm:hidden">Brouillon</span>
            <span className="hidden sm:inline">Enregistrer en brouillon</span>
          </Button>
          {children}
          <p role="status" className="w-full text-xs text-muted-foreground sm:ml-auto sm:w-auto">
            {dirty ? "Modifications non enregistrées" : ""}
          </p>
        </div>
      </form>
    </AdminFormProvider>
  );
}
