import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// The cave ceiling has a broad, cold opening. The oil lamps are much smaller,
// brighter sources. Give wet rock and iron both shapes to reflect even where
// the mesh being reflected is outside this frame.
export function createMineReflection(renderer, scene) {
  if (!renderer.extensions.has("EXT_color_buffer_float")) return () => {};
  const chamber = new THREE.Scene();
  chamber.background = new THREE.Color(0x252b30);
  const plane = new THREE.PlaneGeometry(1, 1);
  function opening(position, size, tint, intensity) {
    const surface = new THREE.MeshBasicMaterial({
      color: new THREE.Color(tint).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const card = new THREE.Mesh(plane, surface);
    card.position.set(...position);
    card.lookAt(0, 0, 0);
    card.scale.set(size[0], size[1], 1);
    chamber.add(card);
  }
  opening([4, 7, -3], [9, 4.3], 0xd6e6f4, 2.9);
  opening([-5, 3, 2.5], [4, 1.6], 0xc9d5e0, 1.45);
  opening([-0.7, 1, 5], [1.6, 2.9], 0xf2a15c, 2.8);
  opening([4.8, 0.4, 0.3], [0.8, 2], 0xffb56d, 3.2);
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(chamber, 0.05, 0.1, 20, { size: 128 });
  scene.environment = target.texture;
  scene.environmentIntensity = 0.58;
  generator.dispose();
  plane.dispose();
  for (const card of chamber.children) card.material.dispose();
  return () => {
    scene.environment = null;
    target.dispose();
  };
}

const vertex = `
  varying vec2 uvScreen;
  void main() { uvScreen = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;

// A single low-resolution bloom buffer is enough for a lantern flame or a rune.
// Threshold before blurring so grey stone and the black-level stay intact.
const gatherLight = `
  uniform sampler2D source;
  uniform vec2 stepUV;
  varying vec2 uvScreen;
  vec3 bright(vec2 uv) {
    vec3 light = texture2D(source, uv).rgb;
    float peak = max(light.r, max(light.g, light.b));
    return light * smoothstep(.82, 2.9, peak);
  }
  void main() {
    vec3 result = bright(uvScreen) * .24;
    result += .12 * (bright(uvScreen + vec2(stepUV.x,0.)) + bright(uvScreen - vec2(stepUV.x,0.))
                    + bright(uvScreen + vec2(0.,stepUV.y)) + bright(uvScreen - vec2(0.,stepUV.y)));
    result += .07 * (bright(uvScreen + stepUV) + bright(uvScreen - stepUV)
                   + bright(uvScreen + vec2(stepUV.x,-stepUV.y)) + bright(uvScreen + vec2(-stepUV.x,stepUV.y)));
    gl_FragColor = vec4(result, 1.);
  }
`;

const combine = `
  uniform sampler2D source, depthImage, lightImage;
  uniform vec2 span, lightTexel;
  uniform float depthRange;
  varying vec2 uvScreen;
  vec3 eyePos(vec2 uv) {
    return vec3((uv-.5)*span, -texture2D(depthImage,uv).r*depthRange);
  }
  float blocked(vec3 origin, vec3 normal, vec2 direction, float radius) {
    vec2 offset = direction * radius / span;
    vec3 delta = eyePos(uvScreen+offset)-origin;
    float distanceToSurface = max(.001,length(delta));
    float horizon = max(0., dot(delta,normal)/distanceToSurface-.13);
    return horizon*(1.-smoothstep(.09,.85,distanceToSurface));
  }
  void main() {
    vec3 color = texture2D(source,uvScreen).rgb;
    vec3 origin = eyePos(uvScreen);
    vec3 normal = normalize(cross(dFdx(origin),dFdy(origin)));
    float occlusion = 0.;
    for (int i=0; i<6; ++i) {
      float a = float(i)*1.047198;
      vec2 dir = vec2(cos(a),sin(a));
      occlusion += blocked(origin,normal,dir,.15);
      occlusion += blocked(origin,normal,vec2(dir.x*.866-dir.y*.5,dir.x*.5+dir.y*.866),.42);
    }
    color *= 1.-min(.30,occlusion*.105);
    vec3 glow = texture2D(lightImage,uvScreen).rgb*.24;
    glow += .12*(texture2D(lightImage,uvScreen+vec2(lightTexel.x,0.)).rgb+texture2D(lightImage,uvScreen-vec2(lightTexel.x,0.)).rgb
               +texture2D(lightImage,uvScreen+vec2(0.,lightTexel.y)).rgb+texture2D(lightImage,uvScreen-vec2(0.,lightTexel.y)).rgb);
    glow += .07*(texture2D(lightImage,uvScreen+lightTexel).rgb+texture2D(lightImage,uvScreen-lightTexel).rgb
               +texture2D(lightImage,uvScreen+vec2(lightTexel.x,-lightTexel.y)).rgb+texture2D(lightImage,uvScreen+vec2(-lightTexel.x,lightTexel.y)).rgb);
    gl_FragColor = vec4(color + glow*.115,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function imagePass(fragmentShader, uniforms) {
  return new FullScreenQuad(
    new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader,
      uniforms,
      depthWrite: false,
      depthTest: false,
    }),
  );
}

export function createMineFilm(renderer, scene, camera) {
  if (!renderer.extensions.has("EXT_color_buffer_float")) {
    return {
      render: () => renderer.render(scene, camera),
      resize() {},
      dispose() {},
    };
  }
  const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const frame = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: Math.min(2, renderer.capabilities.maxSamples),
    depthTexture: depth,
    depthBuffer: true,
  });
  const highlights = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });
  const stepUV = new THREE.Vector2(),
    span = new THREE.Vector2(),
    lightTexel = new THREE.Vector2();
  const gather = imagePass(gatherLight, {
    source: { value: frame.texture },
    stepUV: { value: stepUV },
  });
  const finish = imagePass(combine, {
    source: { value: frame.texture },
    depthImage: { value: depth },
    lightImage: { value: highlights.texture },
    span: { value: span },
    lightTexel: { value: lightTexel },
    depthRange: { value: camera.far - camera.near },
  });
  function resize(width, height) {
    frame.setSize(width, height);
    highlights.setSize(
      Math.max(1, Math.ceil(width / 6)),
      Math.max(1, Math.ceil(height / 6)),
    );
    stepUV.set(3 / width, 3 / height);
    lightTexel.set(2 / highlights.width, 2 / highlights.height);
  }
  function render() {
    span.set(camera.right - camera.left, camera.top - camera.bottom);
    renderer.setRenderTarget(frame);
    renderer.render(scene, camera);
    renderer.setRenderTarget(highlights);
    gather.render(renderer);
    renderer.setRenderTarget(null);
    finish.render(renderer);
  }
  function dispose() {
    frame.dispose();
    highlights.dispose();
    gather.material.dispose();
    finish.material.dispose();
    gather.dispose();
    finish.dispose();
  }
  return { render, resize, dispose };
}
