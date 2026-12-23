"use client";

import { useEffect, useRef, useState } from "react";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/utils";

// Formulaire relié à une Server Action par useActionState. Affiche son message et place le
// curseur dans le premier champ en erreur.
function ActionForm({ state, action, className, children }) {
  const formRef = useRef(null);
  // Change à chaque réponse : le même message reçu deux fois de suite est réanimé et relu.
  const [answer, setAnswer] = useState({ state, id: 0 });
  if (answer.state !== state) setAnswer({ state, id: answer.id + 1 });

  useEffect(() => {
    if (state?.errors) formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [state]);

  return (
    <form ref={formRef} action={action} noValidate className={cn("flex flex-col gap-5", className)}>
      {state?.message && <Notice key={answer.id} tone="error">{state.message}</Notice>}
      {state?.success && <Notice key={answer.id} tone="success">{state.success}</Notice>}
      {children}
    </form>
  );
}

export { ActionForm };
