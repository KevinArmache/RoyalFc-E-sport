import { useEffect, useMemo } from "react";
import { CanvasTexture, NoColorSpace } from "three";
import { story, subscribeStory } from "./story";

// Mot peint au sol, étiré en longueur comme sur une route pour se lire au ras du sol.
function paintWord(canvas, word) {
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (!word) return;
  const family = getComputedStyle(document.body).fontFamily;
  const size = 200;
  context.font = `800 ${size}px ${family}`;
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  const { width, actualBoundingBoxAscent: height } = context.measureText(word);
  const wide = (canvas.width * 0.96) / width;
  const tall = Math.min((canvas.height * 0.9) / height, wide * 5);
  context.setTransform(wide, 0, 0, tall, canvas.width / 2, canvas.height / 2 + (height * tall) / 2);
  context.fillText(word, 0, 0);
  context.setTransform(1, 0, 0, 1, 0, 0);
}

// Texture carrée qui porte le mot de l'entraînement, repeinte quand la page le change.
export function useWordTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const text = new CanvasTexture(canvas);
    text.colorSpace = NoColorSpace;
    text.anisotropy = 8;
    return text;
  }, []);

  useEffect(() => {
    let painted = null;
    const paint = () => {
      const word = (story.words.training ?? "").toUpperCase();
      if (word === painted) return;
      painted = word;
      document.fonts.ready.then(() => {
        paintWord(texture.image, word);
        texture.needsUpdate = true;
      });
    };
    paint();
    return subscribeStory(paint);
  }, [texture]);

  return texture;
}
