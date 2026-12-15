// Navigation entre les onglets (accessible partout, y compris dans le Mode Combat).
import { create } from "zustand";

export const useNav = create((set) => ({
  tab: `accueil`,
  filter: `tous`,
  recipeId: null,
  recipeKey: 0,
  refAnchor: null,
  symptomId: null,
  symptomKey: 0,
  setTab: (tab) => set({ tab }),
  setFilter: (filter) => set({ filter }),
  openRemedies: (filter) => set({ filter, tab: `remedes` }),
  // Références : ouvre la vue, et au besoin le groupe d’un remède (ex. `zinc`).
  openReferences: (refAnchor = null) => set({ refAnchor, tab: `references` }),
  // Symptômes : ouvre la vue avec un symptôme affiché (lien profond #/symptomes/<id>), sans rien enregistrer.
  openSymptom: (symptomId) => set((s) => ({ symptomId, symptomKey: s.symptomKey + 1, tab: `symptomes` })),
  openRecipe: (recipeId) =>
    set((s) => ({ recipeId, recipeKey: s.recipeKey + 1, tab: `recettes` })),
}));
