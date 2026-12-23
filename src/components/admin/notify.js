import { toast } from "sonner";

// Affiche en bas de l'écran le résultat d'une Server Action : { success } ou { message }.
export function notify(result) {
  if (result?.success) toast.success(result.success);
  else if (result?.message) toast.error(result.message);
}
