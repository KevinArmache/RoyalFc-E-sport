"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { sendApplicationAction, sendContactAction } from "@/actions/public-forms";
import { Mark } from "@/components/site/logo";
import { ActionForm } from "@/components/ui/action-form";
import { CheckboxField } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";

// Formulaires publics : contact et candidature. Ils s'envoient même avant la fin du chargement de
// la page, grâce aux Server Actions.

const OPTIONAL = <span className="text-xs text-muted-foreground">Facultatif</span>;

// Champ piège pour les robots, hors de l'écran et ignoré des lecteurs d'écran.
const Trap = () => (
  <div aria-hidden="true" className="absolute -left-[200vw]">
    <input type="text" name="website" tabIndex={-1} autoComplete="off" />
  </div>
);

function Sent({ mark, children }) {
  const ref = useRef(null);
  // Le message remplace le formulaire : il reçoit le curseur, pour être lu et rester à l'écran.
  useEffect(() => ref.current.focus(), []);
  return (
    <div ref={ref} role="status" tabIndex={-1} className="flex scroll-mt-28 animate-rise-in flex-col items-start gap-6 rounded-lg border border-border bg-card p-6 outline-none sm:p-10">
      <Mark name={mark} className="size-16 animate-pop text-primary-text" />
      <p className="text-3xl leading-none font-extrabold tracking-tighter sm:text-5xl">Merci&nbsp;!</p>
      <p className="max-w-prose text-pretty text-muted-foreground">{children}</p>
    </div>
  );
}

// team : équipe choisie d'avance (« FOOTBALL », « ESPORT » ou vide).
export function ContactForm({ team = "" }) {
  const [state, action] = useActionState(sendContactAction, null);
  if (state?.success) return <Sent mark="crown">{state.success}</Sent>;
  const { errors, values = { team } } = state ?? {};

  return (
    <ActionForm state={state} action={action}>
      <Trap />
      <Field label="Votre message concerne" error={errors?.team}>
        {(field) => (
          // La clé refait la liste après une erreur : React ne réapplique pas defaultValue.
          <Select key={values.team} {...field} name="team" defaultValue={values.team}>
            <option value="">Le club</option>
            <option value="FOOTBALL">L&apos;équipe de football</option>
            <option value="ESPORT">L&apos;équipe d&apos;e-sport</option>
          </Select>
        )}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nom" error={errors?.name}>
          {(field) => <Input {...field} name="name" autoComplete="name" maxLength={80} defaultValue={values.name} required />}
        </Field>
        <Field label="Adresse e-mail" error={errors?.email}>
          {(field) => <Input {...field} name="email" type="email" autoComplete="email" maxLength={254} defaultValue={values.email} required />}
        </Field>
      </div>
      <Field label="Sujet" error={errors?.subject}>
        {(field) => <Input {...field} name="subject" maxLength={120} defaultValue={values.subject} required />}
      </Field>
      <Field label="Message" error={errors?.message}>
        {(field) => <Textarea {...field} name="message" className="min-h-40" maxLength={4000} defaultValue={values.message} required />}
      </Field>
      <p className="text-sm text-muted-foreground">
        Votre nom et votre adresse servent seulement à vous répondre.{" "}
        <Link href="/privacy" className="font-semibold text-foreground underline underline-offset-4">Vos données</Link>
      </p>
      <SubmitButton size="lg" className="w-full rounded-full sm:w-auto sm:self-start" pendingLabel="Envoi...">Envoyer le message</SubmitButton>
    </ActionForm>
  );
}

// offers : postes ouverts, [{ id, title }]. Celui choisi plus haut dans la page arrive par
// l'adresse (?offer=...) et change la liste sans recharger. À placer dans un <Suspense>.
export function ApplicationForm({ team, offers }) {
  const id = useId();
  const wanted = useSearchParams().get("offer");
  const offer = offers.some((item) => item.id === wanted) ? wanted : "";
  const [state, action] = useActionState(sendApplicationAction, null);
  if (state?.success) return <Sent mark={team.toLowerCase()}>{state.success}</Sent>;
  const { errors, values = { offer } } = state ?? {};

  return (
    <ActionForm state={state} action={action} className="group/form">
      <Trap />
      <input type="hidden" name="team" value={team} />
      <Field label="Poste visé" error={errors?.offer}>
        {(field) => (
          <Select key={values.offer} {...field} name="offer" defaultValue={values.offer}>
            <option value="">Candidature spontanée</option>
            {offers.map(({ id: value, title }) => <option key={value} value={value}>{title}</option>)}
          </Select>
        )}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nom et prénom" error={errors?.name}>
          {(field) => <Input {...field} name="name" autoComplete="name" maxLength={80} defaultValue={values.name} required />}
        </Field>
        <Field label="Adresse e-mail" error={errors?.email}>
          {(field) => <Input {...field} name="email" type="email" autoComplete="email" maxLength={254} defaultValue={values.email} required />}
        </Field>
        <Field label="Téléphone" aside={OPTIONAL} error={errors?.phone}>
          {(field) => <Input {...field} name="phone" type="tel" autoComplete="tel" maxLength={30} defaultValue={values.phone} />}
        </Field>
        <Field label="Votre poste ou votre rôle" aside={OPTIONAL} error={errors?.role}>
          {(field) => <Input {...field} name="role" maxLength={80} defaultValue={values.role} />}
        </Field>
      </div>
      <Field label="Lien vers une vidéo ou un profil" aside={OPTIONAL} error={errors?.link}>
        {(field) => (
          <Input {...field} name="link" type="url" inputMode="url" placeholder="https://" autoCapitalize="none" maxLength={500} defaultValue={values.link} />
        )}
      </Field>
      <Field label="Présentez-vous" error={errors?.message} hint="Votre parcours, votre niveau, vos disponibilités.">
        {(field) => <Textarea {...field} name="message" className="min-h-40" maxLength={4000} defaultValue={values.message} required />}
      </Field>

      <CheckboxField id={`${id}-minor`} name="minor" data-minor="" defaultChecked={values.minor === "on"}>
        J&apos;ai moins de 18 ans
      </CheckboxField>
      {/* Affiché par le CSS dès que la case est cochée. */}
      <fieldset className="hidden gap-5 rounded-lg border border-border bg-card p-4 group-has-[[data-minor]:checked]/form:grid sm:grid-cols-2 sm:p-5">
        <legend className="sr-only">Représentant légal</legend>
        <p className="text-sm text-pretty text-muted-foreground sm:col-span-2">
          Nous écrivons d&apos;abord à votre père, votre mère ou votre tuteur. Il doit être d&apos;accord avec cette candidature.
        </p>
        <Field label="Nom du représentant légal" error={errors?.guardianName}>
          {(field) => <Input {...field} name="guardianName" maxLength={80} defaultValue={values.guardianName} />}
        </Field>
        <Field label="Son téléphone ou son e-mail" error={errors?.guardianContact}>
          {(field) => <Input {...field} name="guardianContact" maxLength={120} defaultValue={values.guardianContact} />}
        </Field>
      </fieldset>

      <CheckboxField id={`${id}-consent`} name="consent" error={errors?.consent} defaultChecked={values.consent === "on"} required>
        J&apos;accepte que Royal FC garde ces informations pour étudier ma candidature.{" "}
        <Link href="/privacy" className="font-semibold underline underline-offset-4">Vos données</Link>
      </CheckboxField>
      <SubmitButton size="lg" className="w-full rounded-full sm:w-auto sm:self-start" pendingLabel="Envoi...">Envoyer ma candidature</SubmitButton>
    </ActionForm>
  );
}
