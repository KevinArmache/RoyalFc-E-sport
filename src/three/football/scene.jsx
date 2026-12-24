import { Confetti } from "../confetti";
import { preloadModels } from "../models";
import { Overlay } from "../overlay";
import { worlds } from "../worlds";
import { Ball } from "./ball";
import { BallShadow, Pitch, TrainingGround } from "./ground";
import { createLife } from "./life";
import { Cones, Crown, Goal, Team } from "./objects";
import { mixPose, poseAt } from "./poses";

worlds.football = { poseAt, mixPose, ...createLife() };

preloadModels(["ball", "crown", "goal", "net", "cone"], ["white", "black"], ["chrome"]);

// Le ballon, son terrain et ses accessoires.
export default function FootballScene() {
  return (
    <>
      <TrainingGround />
      <Pitch />
      <BallShadow />
      <Team />
      <Ball />
      <Cones />
      <Goal />
      <Crown />
      <Confetti team="football" height={1.1} />
      <Overlay team="football" />
    </>
  );
}
