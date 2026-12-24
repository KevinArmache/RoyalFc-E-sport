import { Component, useInsertionEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot, extend } from "@react-three/fiber";
import { Group, InstancedMesh, Mesh } from "three";

// Seuls éléments écrits en JSX dans les scènes : un nouveau (<points>, <lineSegments>…) s'ajoute ici.
// Le composant Canvas de React Three Fiber les déclare tous, et embarque pour cela la bibliothèque
// entière : autant de code en plus à télécharger et à lire pour un téléphone.
extend({ Group, InstancedMesh, Mesh });

// Fait remonter les erreurs de la scène jusqu'à la page.
class Catch extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Dessine une scène dans l'élément canvas reçu, à la taille de son parent. Les autres propriétés sont
// les réglages de React Three Fiber.
export function Canvas({ canvas, children, ...options }) {
  const holder = useRef(null);
  const root = useRef(null);
  const settings = useRef(null);
  const [size, setSize] = useState(null);
  const [error, setError] = useState(null);
  if (error) throw error;

  useLayoutEffect(() => {
    holder.current.append(canvas);
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => setSize({ width, height }));
    observer.observe(holder.current);
    return () => observer.disconnect();
  }, [canvas]);

  useLayoutEffect(() => {
    if (!size?.width || !size.height) return;
    root.current ??= createRoot(canvas);
    settings.current = { ...options, size };
    root.current.configure(settings.current).catch(setError);
    if (root.current.ready.status === "fulfilled") root.current.render(<Catch onError={setError}>{children}</Catch>);
  }, [canvas, children, options, size]);

  // Next peut cacher la page en la gardant en mémoire : la scène s'arrête alors, prête à repartir. Un
  // départ définitif libère la carte graphique.
  useLayoutEffect(() => () => root.current?.configure({ ...settings.current, frameloop: "never" }), []);
  useInsertionEffect(
    () => () => {
      root.current?.unmount();
      root.current = null;
    },
    [],
  );

  return <div ref={holder} className="size-full overflow-hidden [&>canvas]:block" />;
}
