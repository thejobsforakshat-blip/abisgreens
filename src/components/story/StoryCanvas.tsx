"use client";

// The 3D canvas of the home story, in its own file so the whole 3D library (three.js, React Three Fiber, drei)
// loads after the page's words and buttons instead of with them.
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import StoryScene, { type LabelRefs, type StoryLayout, type StoryProgress } from "./StoryScene";

type Props = {
  progress: React.RefObject<StoryProgress>;
  labels: React.RefObject<LabelRefs>;
  layout: React.RefObject<StoryLayout>;
  visible: boolean;
  small: boolean;
};

export default function StoryCanvas({ progress, labels, layout, visible, small }: Props) {
  return (
    <Canvas
      dpr={[1, small ? 1.5 : 2]}
      shadows
      gl={{ toneMappingExposure: 1.05 }}
      camera={{ position: [0, 0.9, 7.5], fov: 35 }}
      frameloop={visible ? "always" : "never"}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
    >
      {/* A food-photography setup: warm soft key from above-front casting shadows, cool fill, green-tinted rim. */}
      <ambientLight intensity={0.25} />
      <spotLight
        position={[2.5, 6, 4.5]}
        angle={0.5}
        penumbra={1}
        intensity={120}
        color="#fff1dc"
        castShadow
        shadow-mapSize={small ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-5, 2.5, 3]} intensity={0.6} color="#e8f0ff" />
      <directionalLight position={[-2, 3, -5]} intensity={1.4} color="#d9f2c2" />
      {/* Soft boxes all round, so the glazed bowl and glossy sauce have something bright to reflect */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[8, 4, 1]} color="#fff6ea" />
        <Lightformer form="rect" intensity={1.6} position={[-5, 1.5, 1]} rotation-y={Math.PI / 2} scale={[5, 3, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.2} position={[5, 1, 0]} rotation-y={-Math.PI / 2} scale={[5, 3, 1]} color="#fff2df" />
        <Lightformer form="rect" intensity={0.8} position={[0, 1, -5]} scale={[8, 3, 1]} color="#cfe9b8" />
        <Lightformer form="ring" intensity={1.5} position={[2, 3, 5]} scale={2} color="#ffffff" />
      </Environment>
      <StoryScene progress={progress} labels={labels} layout={layout} />
    </Canvas>
  );
}
