import { Loader, Stats } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import {Suspense, useEffect} from "react";
import { Experience } from "./components/Experience";
import { CameraWidget } from "./components/CameraWidget.jsx";

function App() {
    return (
    <>
      <CameraWidget/>
      <Loader />
      <Canvas shadows camera={{ position: [0, 0, 3.5], fov: 30 }}>
        <color attach="background" args={["#333"]} />
        <fog attach="fog" args={["#333", 10, 20]} />
        <Stats />
        <Suspense>
          <Experience />
        </Suspense>
      </Canvas>
    </>
  );
}

export default App;
