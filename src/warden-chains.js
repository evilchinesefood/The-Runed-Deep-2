import * as T from "three";

const LINK_COUNT = 15,
  LINK_SPACING = 0.154,
  UP = new T.Vector3(0, 1, 0);

// A sampled catenary and fixed-length links keep the cuffs connected even while
// moving between the planted pose, the windup and the released strike.
export function makeWardenChains(parent, forge) {
  const mesh = new T.InstancedMesh(
    forge.chainGeometry,
    forge.chainMaterial,
    LINK_COUNT * 2,
  );
  mesh.name = "Warden's paired drag chains";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);
  const tint = new T.Color();
  for (let i = 0; i < LINK_COUNT * 2; i++) {
    const wear = 0.79 + ((i * 7) % 13) * 0.016;
    mesh.setColorAt(
      i,
      tint.setRGB(
        wear,
        wear * (i % 5 ? 0.98 : 0.83),
        wear * (i % 5 ? 0.95 : 0.73),
      ),
    );
  }
  const guides = Array.from({ length: 31 }, () => new T.Vector3()),
    distances = new Float32Array(guides.length);
  const segments = Array.from({ length: 2 }, () =>
    Array.from({ length: LINK_COUNT + 1 }, () => new T.Vector3()),
  );
  const target = new T.Vector3(),
    direction = new T.Vector3(),
    midpoint = new T.Vector3();
  const dummy = new T.Object3D(),
    orientation = new T.Quaternion(),
    roll = new T.Quaternion();
  let planted = false;
  function update(hands, yaw, time, brace, sweep, walk, dt, tiles) {
    mesh.visible = true;
    const firstRight = hands[0].x - hands[0].z > hands[1].x - hands[1].z;
    for (let c = 0; c < 2; c++) {
      const side = c === 0 ? -1 : 1,
        start = hands[c],
        nodes = segments[c];
      const phase = sweep > 0 ? 1 - sweep / 0.71 : 1,
        strike = sweep > 0 ? Math.sin(Math.PI * phase) : 0;
      const outward = (c === 0 ? firstRight : !firstRight) ? 1 : -1;
      const anatomical = yaw + side * 1.37;
      const rest = Math.atan2(
        Math.sin(anatomical) * 0.22 + outward * 0.68 + 0.2,
        Math.cos(anatomical) * 0.22 - outward * 0.68 + 0.2,
      );
      const sweepAngle = yaw + side * (1.55 - 2.61 * phase);
      const angle =
        rest +
        Math.atan2(Math.sin(sweepAngle - rest), Math.cos(sweepAngle - rest)) *
          strike;
      const reach = 1.3 + strike * 0.87 - brace * 0.29;
      distances[0] = 0;
      for (let i = 0; i < guides.length; i++) {
        const t = i / (guides.length - 1);
        const curl =
          Math.sin(t * Math.PI) * (0.21 + 0.07 * Math.cos(time * 0.75 + c));
        const r = reach * t;
        const lift =
          0.075 +
          (start.y - 0.075) * Math.pow(1 - t, 3.0) +
          brace * 0.31 * Math.sin(Math.PI * t) +
          strike *
            (0.36 + 0.3 * Math.sin(phase * Math.PI)) *
            Math.sin(Math.PI * t);
        guides[i].set(
          start.x + Math.sin(angle) * r + Math.cos(angle) * curl * side,
          lift,
          start.z + Math.cos(angle) * r - Math.sin(angle) * curl * side,
        );
        if (
          tiles &&
          i &&
          tiles[Math.round(guides[i].z)]?.[Math.round(guides[i].x)] !== "."
        ) {
          const old = guides[i - 1],
            g = guides[i];
          if (tiles[Math.round(g.z)]?.[Math.round(old.x)] === ".") g.x = old.x;
          else if (tiles[Math.round(old.z)]?.[Math.round(g.x)] === ".")
            g.z = old.z;
          else {
            g.x = old.x;
            g.z = old.z;
          }
        }
        if (i)
          distances[i] = distances[i - 1] + guides[i].distanceTo(guides[i - 1]);
      }
      const length = distances[distances.length - 1];
      nodes[0].copy(start);
      let j = 1;
      for (let i = 1; i <= LINK_COUNT; i++) {
        const d = (length * i) / LINK_COUNT;
        while (j < distances.length - 1 && distances[j] < d) j++;
        target
          .copy(guides[j - 1])
          .lerp(
            guides[j],
            (d - distances[j - 1]) /
              Math.max(0.001, distances[j] - distances[j - 1]),
          );
        if (!planted) nodes[i].copy(target);
        else nodes[i].lerp(target, 1 - Math.exp(-dt * (strike ? 32 : 15)));
        direction.subVectors(nodes[i], nodes[i - 1]).normalize();
        if (direction.lengthSq() < 0.1) direction.set(side, 0, 0);
        nodes[i].copy(nodes[i - 1]).addScaledVector(direction, LINK_SPACING);
        nodes[i].y = Math.max(0.056, nodes[i].y);
      }
      for (let i = 0; i < LINK_COUNT; i++) {
        const p = nodes[i],
          q = nodes[i + 1];
        direction.subVectors(q, p).normalize();
        midpoint.addVectors(p, q).multiplyScalar(0.5);
        orientation.setFromUnitVectors(UP, direction);
        roll.setFromAxisAngle(UP, i % 2 ? 1.39 : 0.15);
        dummy.position.copy(midpoint);
        dummy.quaternion.copy(orientation).multiply(roll);
        dummy.scale.set(1.17, 1.07, 1.14);
        dummy.updateMatrix();
        mesh.setMatrixAt(c * LINK_COUNT + i, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    planted = true;
  }
  return {
    update,
    dispose() {
      mesh.removeFromParent();
      mesh.dispose();
    },
  };
}

// A ward is inscribed only in the tiles that the simulation marked. The crescent
// suggests the chain's arc while the tile corners still communicate legal moves.
export function makeWardenTell(scene, foe) {
  const count = foe.intent.tiles.length,
    pos = [],
    uv = [];
  for (const t of foe.intent.tiles) {
    for (const [dx, dz] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ]) {
      pos.push(t.x + dx, 0.098, t.y + dz);
      uv.push(dx + 0.5, dz + 0.5);
    }
  }
  if (!count) return null;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const direction = new T.Vector2(foe.intent.x - foe.x, foe.intent.y - foe.y);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      origin: { value: new T.Vector2(foe.x, foe.y) },
      distanceToHero: { value: Math.max(0.86, direction.length()) },
      time: { value: 0 },
    },
    vertexShader: `varying vec2 ground;varying vec2 cell;void main(){ground=position.xz;cell=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 ground;varying vec2 cell;uniform vec2 origin;uniform float distanceToHero;uniform float time;
    float segment(vec2 q,vec2 a,vec2 b){vec2 v=b-a;return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.,1.));}
    float line(float d,float w){return 1.-smoothstep(w,w+max(.0025,fwidth(d)),abs(d));}
    void main(){
      vec2 d=ground-origin;float r=length(d);float t=atan(d.y,d.x);
      float band=r-distanceToHero;
      float border=max(line(band+.126,.009),line(band-.127,.006));
      float thread=.75*line(band+.159,.005)+.49*line(band-.155,.004);
      float glyphBand=band/.235+.5;
      float index=floor((t+3.14159)*13.);float u=fract((t+3.14159)*13.);
      vec2 q=vec2(u,glyphBand);
      float glyph=segment(q,vec2(.39,.15),vec2(.39,.85));
      glyph=min(glyph,segment(q,vec2(.39,.75),vec2(.81,.53)));
      float mode=mod(index,4.);
      if(mode>1.)glyph=min(glyph,segment(q,vec2(.39,.46),vec2(.75,.29)));
      if(mode<2.)glyph=min(glyph,segment(q,vec2(.39,.56),vec2(.13,.74)));
      if(mode>2.)glyph=min(glyph,segment(q,vec2(.81,.53),vec2(.39,.31)));
      float rune=(1.-smoothstep(.028,.055+fwidth(glyph),glyph))*step(.04,glyphBand)*step(glyphBand,.96);
      float haze=.15*exp(-abs(band)*6.)+.15*exp(-abs(abs(band)-.126)*29.);
      float edge=min(min(cell.x,1.-cell.x),min(cell.y,1.-cell.y));
      float broken=.82+.18*sin(ground.x*41.+sin(ground.y*32.));
      float core=(border+thread+rune*.89)*broken;
      float a=(core+haze)*smoothstep(0.,.026,edge)*(.88+.12*sin(time*4.2));
      gl_FragColor=vec4(mix(vec3(1.0,.23,.035),vec3(1.,.63,.22),clamp(core,0.,1.)),min(1.,a));
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.renderOrder = 4;
  scene.add(mesh);
  return {
    update(time) {
      material.uniforms.time.value = time;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
