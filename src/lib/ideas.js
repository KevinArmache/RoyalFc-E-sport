// Une seule idée par écran : le texte d'un chapitre est réparti sur plusieurs écrans. Une ligne
// vide saisie dans le dashboard change toujours d'écran ; un paragraphe trop long est coupé entre
// deux phrases.
export function splitIdeas(text, max = 190) {
  return (text ?? "")
    .split(/\n\s*\n/)
    .flatMap((paragraph) => {
      const sentences = paragraph.trim().match(/[^.!?…]+(?:[.!?…]+(?:\s*["»)])*|$)\s*/g) ?? [];
      const ideas = [];
      for (const sentence of sentences) {
        const last = ideas.at(-1);
        if (last && (last + sentence).trim().length <= max) ideas[ideas.length - 1] = last + sentence;
        else ideas.push(sentence);
      }
      return ideas;
    })
    .map((idea) => idea.trim())
    .filter(Boolean);
}
