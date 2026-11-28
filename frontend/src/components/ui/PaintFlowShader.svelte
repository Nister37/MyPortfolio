<script lang="ts">
  import {
    Shader,
    FilmGrain,
    Glow,
    Swirl,
    Blob,
    WaveDistortion,
    ChromaticAberration,
  } from "shaders/svelte";

  export let onready: () => void;
  export let onunavailable: () => void;
</script>

<Shader
  disableTelemetry={true}
  toneMapping="neutral"
  class="paint-flow-canvas"
  {onready}
  {onunavailable}
>
  <FilmGrain strength={0.15}>
    <Glow blendMode="screen" intensity={0.14} size={15} threshold={0.35}>
      <Swirl
        colorA="#6ce1e6"
        colorB="#5326a8"
        colorSpace="oklch"
        detail={2.5}
        speed={0.8}
      />
      <Blob
        center={{
          x: 0.06,
          y: 0.77,
        }}
        colorA="#82e354"
        colorB="#b95ab4"
        colorSpace="oklch"
        highlightColor="#2ba7ff"
        highlightIntensity={0.8}
        opacity={0.9}
        size={0.54}
        softness={1}
        speed={1.2}
      />
      <WaveDistortion
        angle={156}
        edges="mirror"
        frequency={6}
        speed={2.5}
        strength={0.15}
      />
      <ChromaticAberration blueOffset={1.5} redOffset={-1.5} strength={0.02} />
    </Glow>
  </FilmGrain>
</Shader>
