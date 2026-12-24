import { preload as preloadResource } from "react-dom";
import { getImageProps } from "next/image";

// Image redimensionnée par Next et écrite par le serveur. Le composant <Image> de Next affiche la même
// chose, mais il ajoute 9 Ko de JavaScript à chaque page et se réveille une fois par image, pour des
// options (flou d'attente, événements) dont le site ne se sert pas. preload : image visible dès
// l'arrivée, demandée avant même que le navigateur ait lu la page.
export function StaticImage({ alt, preload = false, ...options }) {
  const { props: image } = getImageProps({ ...options, alt, preload });
  // Next écrit le texte de remplacement en transparent. Ici, il se lit si l'image n'arrive pas.
  delete image.style.color;

  if (preload) {
    const { src, srcSet, sizes, fetchPriority } = image;
    preloadResource(src, { as: "image", imageSrcSet: srcSet, imageSizes: sizes, fetchPriority });
  }
  // eslint-disable-next-line @next/next/no-img-element -- les attributs viennent de next/image
  return <img {...image} alt={alt} />;
}
