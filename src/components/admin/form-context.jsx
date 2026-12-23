"use client";

import { createContext, use } from "react";

// Données communes aux champs d'un formulaire :
//   relations   choix possibles par collection : { games: [{ value, label }] }
//   medias      médias déjà choisis, par identifiant
//   canUpload   vrai si Vercel Blob est configuré
const FormContext = createContext({ relations: {}, medias: {}, canUpload: false });

export const AdminFormProvider = FormContext;
export const useAdminForm = () => use(FormContext);
