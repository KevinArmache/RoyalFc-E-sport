"use client";

import { useRouter } from "next/navigation";
import { deleteContentAction, discardAction, saveContentAction, unpublishAction } from "@/actions/content";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { RecordForm } from "@/components/admin/record-form";
import { getCollection } from "@/cms/collections";

// Création (id null) ou modification d'un contenu.
export function ContentForm({ slug, id, values, updatedAt, isExample, isOnline, hasChanges, context }) {
  const router = useRouter();
  const { fields } = getCollection(slug);

  return (
    <RecordForm
      groups={[{ fields }]}
      values={values}
      updatedAt={updatedAt}
      isExample={isExample}
      context={context}
      onSave={(request, data) => saveContentAction(slug, { ...request, id }, data)}
      onSaved={(result) => {
        if (!id) router.replace(`/admin/${slug}/${result.id}`);
      }}
    >
      {isOnline && hasChanges && (
        <ConfirmButton
          action={() => discardAction(slug, id)}
          title="Abandonner les modifications ?"
          description="Le brouillon redevient identique à ce qui est affiché sur le site."
          confirmLabel="Abandonner"
          variant="ghost"
        >
          Abandonner
        </ConfirmButton>
      )}
      {isOnline && (
        <ConfirmButton
          action={() => unpublishAction(slug, id)}
          title="Retirer du site ?"
          description="Les visiteurs ne le verront plus. Le brouillon reste ici, vous pourrez le republier."
          confirmLabel="Retirer"
          variant="ghost"
        >
          Dépublier
        </ConfirmButton>
      )}
      {id && (
        <ConfirmButton
          action={async () => {
            const result = await deleteContentAction(slug, id);
            if (result.success) router.replace(`/admin/${slug}`);
            return result;
          }}
          title="Supprimer ce contenu ?"
          description="Il disparaît du site et du dashboard, sans retour possible."
          confirmLabel="Supprimer"
          variant="ghost"
          className="text-destructive"
        >
          Supprimer
        </ConfirmButton>
      )}
    </RecordForm>
  );
}
