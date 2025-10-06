import { CameraControls, Environment, Gltf } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import {Suspense, useRef} from "react";
import {useControls} from "leva";
import {VRMAvatar} from "./VRMAvatar.jsx";

export const Experience = () => {
  const controls = useRef();
  const { avatar } = useControls("VRM", {
      avatar:
          {
              value: "Siya.vrm",
              options: [
                  "Siya.vrm",
                  "Uniform.vrm",
                  "PinkDress.vrm",
                  "Fantasy.vrm",
              ]
          }
  })
  return (
    <>
      <CameraControls
        ref={controls}
        maxPolarAngle={Math.PI / 2}
        minDistance={1}
        maxDistance={10}
      />
      <Environment preset="sunset" />
      <directionalLight intensity={2} position={[10, 10, 5]} />
      <directionalLight intensity={1} position={[-10, 10, 5]} />
      <group position-y={-0.8}>
          <VRMAvatar avatar={avatar} />
      </group>
      <EffectComposer>
        <Bloom mipmapBlur intensity={0.7} />
      </EffectComposer>
    </>
  );
};
