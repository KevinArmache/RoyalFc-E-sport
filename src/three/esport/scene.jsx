import { Confetti } from "../confetti";
import { preloadModels } from "../models";
import { Overlay } from "../overlay";
import { worlds } from "../worlds";
import { Bolts, HealthBars, Notes, Track } from "./action";
import { Aura, Circuit, Floor } from "./decor";
import { createLife } from "./life";
import { Crown, Pads } from "./pads";
import { mixPose, poseAt } from "./poses";

worlds.esport = { poseAt, mixPose, ...createLife() };

preloadModels(["pad", "crown-esport"], ["graphite", "white", "black"], ["gold"]);

// La manette, son adversaire et tout ce qui les entoure.
export default function EsportScene() {
  return (
    <>
      <Aura />
      <Circuit />
      <Floor />
      <Track />
      <HealthBars />
      <Bolts />
      <Pads />
      <Notes />
      <Crown />
      <Confetti team="esport" height={1.4} front="uAccent" />
      <Overlay team="esport" />
    </>
  );
}
