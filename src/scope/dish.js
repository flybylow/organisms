import * as THREE from "three";

// The dish floor: a disc with a soft dark rim, which is the circular mask.
// A scene can paint up to two fields onto it (for example a halo and a signal),
// and optional contour lines of the first field.

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vPos;
  uniform float uRadius;
  void main() {
    vUv = uv;
    vPos = position.xy / uRadius;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vPos;
  uniform vec3 uFloor;
  uniform vec3 uEdge;
  uniform sampler2D uFieldA;
  uniform sampler2D uFieldB;
  uniform vec3 uColourA;
  uniform vec3 uColourB;
  uniform float uStrengthA;
  uniform float uStrengthB;
  uniform float uContours;
  uniform vec3 uContourColour;
  uniform float uSeed;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed) * 43758.5453); }

  void main() {
    float r = length(vPos);
    vec3 col = uFloor;
    // a faint grain so the floor does not look like flat plastic
    col *= 0.97 + 0.06 * hash(floor(vUv * 900.0));

    float a = texture2D(uFieldA, vUv).r;
    float b = texture2D(uFieldB, vUv).r;
    col = mix(col, uColourA, clamp(a * uStrengthA, 0.0, 1.0));
    col = mix(col, uColourB, clamp(b * uStrengthB, 0.0, 1.0));

    if (uContours > 0.5) {
      float level = a * 8.0;
      float w = fwidth(level);
      float line = 1.0 - smoothstep(0.0, w * 1.2, abs(fract(level - 0.5) - 0.5));
      col = mix(col, uContourColour, line * 0.6 * smoothstep(0.03, 0.08, a));
    }

    // rim: darker towards the wall, then the dish edge
    col = mix(col, uEdge, smoothstep(0.86, 1.0, r));
    float alpha = 1.0 - smoothstep(0.995, 1.005, r);
    gl_FragColor = vec4(col, alpha);
  }
`;

export class Dish {
  constructor(radius) {
    const blank = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat);
    blank.needsUpdate = true;
    this.uniforms = {
      uRadius: { value: radius },
      uFloor: { value: new THREE.Color() },
      uEdge: { value: new THREE.Color() },
      uFieldA: { value: blank },
      uFieldB: { value: blank },
      uColourA: { value: new THREE.Color() },
      uColourB: { value: new THREE.Color() },
      uStrengthA: { value: 0 },
      uStrengthB: { value: 0 },
      uContours: { value: 0 },
      uContourColour: { value: new THREE.Color() },
      uSeed: { value: 0 },
    };
    const geometry = new THREE.CircleGeometry(radius * 1.01, 160);
    // CircleGeometry UVs run 0..1 over the circle's bounding square, which matches the fields' grid.
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      extensions: { derivatives: true },
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.renderOrder = -1;
    // the field grid covers exactly [-radius, radius]; rescale UVs from the 1.01 disc
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * 1.01, 0.5 + (uv.getY(i) - 0.5) * 1.01);
    }
  }

  setLook(look) {
    const u = this.uniforms;
    u.uFloor.value.set(look.floor);
    u.uEdge.value.set(look.floorEdge);
    u.uContourColour.value.set(look.contour);
  }

  // layer: "A" or "B"
  setField(layer, texture, colour, strength) {
    const u = this.uniforms;
    u[`uField${layer}`].value = texture;
    u[`uColour${layer}`].value.set(colour);
    u[`uStrength${layer}`].value = strength;
  }

  setContours(on) {
    this.uniforms.uContours.value = on ? 1 : 0;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
