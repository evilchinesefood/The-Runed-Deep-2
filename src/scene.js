import * as THREE from "three";
import { createActors } from "./actors.js";
import { createMineReflection, createMineFilm } from "./mine-lighting.js";
import { createMineMaterials, glowTexture, seeded } from "./mine-materials.js";
import { buildTerrain, makeGeometryLibrary } from "./mine-terrain.js";
import { createMineStandards } from "./mine-standard.js";
import { createTacticalView } from "./tactical-view.js";

function discoveryMask(materials) {
  const tex = { value: null },
    dims = { value: new THREE.Vector2(1, 1) };
  let current = null,
    cache = -1;
  for (const material of Object.values(materials)) {
    const prepareMaterial = material.onBeforeCompile.bind(material);
    const materialKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => materialKey + "/mine-discovery";
    material.onBeforeCompile = (shader, renderer) => {
      prepareMaterial(shader, renderer);
      shader.uniforms.rdSurvey = tex;
      shader.uniforms.rdDimensions = dims;
      shader.vertexShader =
        "varying vec2 rdCell;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
        vec4 rdWorld=vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          rdWorld=instanceMatrix*rdWorld;
        #endif
        rdCell=(modelMatrix*rdWorld).xz;`,
        );
      shader.fragmentShader =
        "uniform sampler2D rdSurvey;uniform vec2 rdDimensions;varying vec2 rdCell;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `float rdKnown=texture2D(rdSurvey,(rdCell+vec2(.5))/rdDimensions).r;
        outgoingLight*=mix(.016,1.,smoothstep(.02,.83,rdKnown));
        #include <opaque_fragment>`,
        );
    };
  }
  return {
    update(run, force) {
      const w = run.tiles[0].length,
        h = run.tiles.length;
      if (force || !current) {
        current?.dispose();
        current = new THREE.DataTexture(
          new Uint8Array(w * h),
          w,
          h,
          THREE.RedFormat,
        );
        current.magFilter = current.minFilter = THREE.LinearFilter;
        current.unpackAlignment = 1;
        current.needsUpdate = true;
        tex.value = current;
        dims.value.set(w, h);
        cache = -1;
      }
      if (cache === run.explored?.length) return;
      cache = run.explored?.length;
      const data = current.image.data;
      if (!Array.isArray(run.explored)) {
        data.fill(255);
      } else {
        for (const cell of run.explored) {
          const [x, z] = cell.split(",").map(Number);
          if (x < 0 || z < 0 || x >= w || z >= h) continue;
          data[x + w * z] = 255;
          // The rear of a crag belongs to this chamber. Light its solid
          // strata gently without revealing floors in the adjoining room.
          if (run.tiles[z][x] !== "#") continue;
          for (let dz = -2; dz <= 2; dz++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx,
                nz = z + dz,
                r2 = dx * dx + dz * dz;
              if (r2 === 0 || r2 > 5 || run.tiles[nz]?.[nx] !== "#") continue;
              const i = nz * w + nx;
              data[i] = Math.max(data[i], r2 <= 2 ? 163 : 76);
            }
          }
        }
      }
      current.needsUpdate = true;
    },
    dispose() {
      current?.dispose();
    },
  };
}

function makeDust(scene) {
  const rand = seeded("airborne quartz");
  const n = 150,
    pos = new Float32Array(n * 3),
    sizes = new Float32Array(n),
    tone = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[3 * i] = (rand() - 0.5) * 16;
    pos[3 * i + 1] = 0.16 + rand() * 2.8;
    pos[3 * i + 2] = (rand() - 0.5) * 16;
    sizes[i] = 0.6 + rand() * 1.75;
    tone[i] = rand();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  g.setAttribute("aTone", new THREE.BufferAttribute(tone, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, ratio: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time;uniform float ratio;attribute float aSize;attribute float aTone;varying float vTone;varying float vFade;
    void main(){vec3 p=position;p.x+=sin(time*.14+position.z)*.11;p.y+=sin(time*.25+position.x)*.11;
    vTone=aTone;vFade=(.5+.5*sin(time*.64+position.x*12.))*smoothstep(8.,3.2,length(p.xz));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=aSize*ratio;}`,
    fragmentShader: `varying float vTone;varying float vFade;void main(){float a=1.-smoothstep(.09,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(mix(vec3(.37,.53,.56),vec3(.89,.62,.32),vTone),a*vFade*.52);}`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  scene.add(p);
  return {
    tick(t, target, ratio) {
      m.uniforms.time.value = t;
      m.uniforms.ratio.value = ratio;
      p.position.x = Math.round(target.x / 4) * 4;
      p.position.z = Math.round(target.z / 4) * 4;
    },
    dispose() {
      g.dispose();
      m.dispose();
    },
  };
}
function tileCoord(tile) {
  return Array.isArray(tile) ? { x: tile[0], y: tile[1] } : tile;
}
function guideOverlay(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const pathMat = new THREE.MeshBasicMaterial({
    color: 0xe0c593,
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
  });
  const aimMat = new THREE.MeshBasicMaterial({
    color: 0xe3a454,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const borderMat = new THREE.LineBasicMaterial({
    color: 0xffde99,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const pointGeo = new THREE.CircleGeometry(0.054, 8),
    tileGeo = new THREE.PlaneGeometry(0.92, 0.92);
  function clear() {
    for (const o of [...root.children]) {
      o.removeFromParent();
      if (o.isInstancedMesh) o.dispose();
      if (o.isLineSegments) o.geometry.dispose();
    }
  }
  function squares(cells, geo, mat, height) {
    if (!cells.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, cells.length);
    mesh.renderOrder = 4;
    const t = new THREE.Object3D();
    t.rotation.x = -Math.PI / 2;
    cells.forEach((tile, i) => {
      t.position.set(tile.x, height, tile.y);
      t.updateMatrix();
      mesh.setMatrixAt(i, t.matrix);
    });
    mesh.computeBoundingSphere();
    root.add(mesh);
  }
  function corners(cells) {
    const a = [];
    const R = 0.46,
      L = 0.14;
    for (const p of cells)
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const xx = p.x + sx * R,
            zz = p.y + sz * R;
          a.push(
            xx - sx * L,
            0.102,
            zz,
            xx,
            0.102,
            zz,
            xx,
            0.102,
            zz,
            xx,
            0.102,
            zz - sz * L,
          );
        }
    if (!a.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
    const lines = new THREE.LineSegments(g, borderMat);
    lines.renderOrder = 5;
    root.add(lines);
  }
  let previous = "";
  return {
    set(path = [], skill = []) {
      path = path.map(tileCoord);
      skill = skill.map(tileCoord);
      const key =
        path.map((p) => p.x + "," + p.y).join("|") +
        "/" +
        skill.map((p) => p.x + "," + p.y).join("|");
      if (key === previous) return;
      previous = key;
      clear();
      const points = [];
      for (let i = 0; i < path.length; i++) {
        const p = path[i];
        points.push(p);
        if (i) {
          const last = path[i - 1];
          points.push({ x: (last.x + p.x) / 2, y: (last.y + p.y) / 2 });
        }
      }
      squares(points, pointGeo, pathMat, 0.094);
      squares(skill, tileGeo, aimMat, 0.086);
      corners(skill.length ? skill : path.slice(-1));
    },
    dispose() {
      clear();
      root.removeFromParent();
      pointGeo.dispose();
      tileGeo.dispose();
      pathMat.dispose();
      aimMat.dispose();
      borderMat.dispose();
    },
  };
}

export function createScene(
  container,
  { onTileClick = () => {}, onTileHover = () => {} } = {},
) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    return createTacticalView(container, { onTileClick, onTileHover });
  }
  renderer.setClearColor(0x141a1d);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-label", "Isometric view of the mine");
  canvas.className = "mine-canvas";
  Object.assign(canvas.style, {
    display: "block",
    width: "100%",
    height: "100%",
    touchAction: "none",
  });
  container.append(canvas);
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-7, 7, 5, -5, 0.1, 80);
  scene.fog = new THREE.Fog(0x263037, 22.2, 37);
  const releaseReflection = createMineReflection(renderer, scene);
  const film = createMineFilm(renderer, scene, camera);
  const surface = createMineMaterials(),
    geo = makeGeometryLibrary(),
    glow = glowTexture();
  const mask = discoveryMask(surface.materials);
  const standards = createMineStandards(scene);
  const actors = createActors(scene),
    guide = guideOverlay(scene),
    dust = makeDust(scene);
  scene.add(new THREE.HemisphereLight(0xc7d6e1, 0x736553, 0.72));
  const key = new THREE.DirectionalLight(0xe1e8ec, 2.28);
  scene.add(key, key.target);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -8.5;
  key.shadow.camera.right = key.shadow.camera.top = 8.5;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 32;
  key.shadow.bias = -0.00024;
  key.shadow.normalBias = 0.018;
  const edge = new THREE.DirectionalLight(0xa2bed3, 0.72);
  edge.position.set(-6, 4, -4);
  scene.add(edge);
  const heroLight = new THREE.PointLight(0xffc286, 1.1, 3.8, 2);
  const bladeLight = new THREE.PointLight(0x80deff, 0, 2.6, 2);
  const strikeLight = new THREE.PointLight(0xffbd72, 0, 3.8, 2);
  const runeColors = { frost: 0x68daff, ember: 0xff8538, storm: 0xaec3ff };
  const hand = new THREE.Vector3();
  scene.add(heroLight, bladeLight, strikeLight);
  function syncGearLights(state, events) {
    const blade = state.inventory.find((i) => i.id === state.equipped.weapon);
    const offhand = state.inventory.find(
      (i) => i.id === state.equipped.offhand,
    );
    const tint =
      runeColors[blade?.rune] ??
      (blade?.signature === "rimewake" ? runeColors.frost : undefined);
    bladeLight.intensity = tint === undefined ? 0 : 0.77;
    if (tint !== undefined) bladeLight.color.setHex(tint);
    heroLight.intensity = offhand?.family === "lantern" ? 1.0 : 0;
    const impact = events.find(
      (e) => e.type === "hit" && runeColors[e.element],
    );
    if (impact) {
      strikeLight.color.setHex(runeColors[impact.element]);
      strikeLight.position.set(impact.x, 0.65, impact.y);
      strikeLight.intensity = 3.4;
    }
  }
  const lamps = Array.from({ length: 4 }, () => {
    const l = new THREE.PointLight(0xffb26a, 10, 6.5, 2);
    scene.add(l);
    return l;
  });
  const cameraOffset = new THREE.Vector3(11.8, 11.24, 11.8);
  const camTarget = new THREE.Vector3(),
    lookAt = new THREE.Vector3(),
    goal = new THREE.Vector3();
  const ray = new THREE.Raycaster(),
    point = new THREE.Vector2(),
    intersection = new THREE.Vector3(),
    ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.025);
  const box = new THREE.Box3(),
    from = new THREE.Vector3(),
    to = new THREE.Vector3(),
    hit = new THREE.Vector3();
  let terrain = null,
    state = null,
    signature = null,
    frame = 0,
    lastTime = 0,
    t = 0,
    needsSnap = true,
    zoom = 1,
    warden = null,
    lastX = null,
    lastY = null;
  let sizeW = 0,
    sizeH = 0,
    lightCandidates = [],
    shadowTime = 0,
    settleUntil = 0;
  function resize() {
    const w = container.clientWidth,
      h = container.clientHeight;
    if (w < 1 || h < 1) return;
    sizeW = w;
    sizeH = h;
    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      1.65,
      Math.sqrt(2500000 / (w * h)),
    );
    if (pixelRatio !== renderer.getPixelRatio())
      renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    const drawingSize = renderer.getDrawingBufferSize(new THREE.Vector2());
    film.resize(drawingSize.x, drawingSize.y);
    const span = (w / h > 2.4 ? 6.35 : 6.7) / zoom;
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.left = (-span * w) / h / 2;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  function placeCamera(snap = false, dt = 0.016) {
    if (!state?.run) return;
    const p = state.run.player;
    goal.set(p.x, 0.67, p.y);
    if (warden) {
      const dx = warden.x - p.x,
        dz = warden.y - p.y;
      // Keep both silhouettes framed during a close fight. Preserve camera
      // azimuth so movement keys always point to the same screen directions.
      const weight =
        0.4 * (1 - THREE.MathUtils.smoothstep(Math.hypot(dx, dz), 3.0, 6.0));
      goal.x += dx * weight;
      goal.z += dz * weight;
      goal.y += 0.19 * weight;
    }
    if (snap) camTarget.copy(goal);
    else camTarget.lerp(goal, 1 - Math.exp(-dt * 12));
    lookAt.copy(camTarget);
    camera.position.copy(lookAt).add(cameraOffset);
    camera.lookAt(lookAt);
    camera.updateMatrixWorld();
    const dx = p.facing?.dx || 0,
      dz = p.facing?.dy || 0;
    const facingLength = Math.hypot(dx, dz) || 1;
    const handX = (0.38 * dz) / facingLength,
      handZ = (-0.38 * dx) / facingLength;
    const weight = snap ? 1 : 1 - Math.exp(-dt * 18);
    heroLight.position.lerp(hand.set(p.x - handX, 0.85, p.y - handZ), weight);
    bladeLight.position.lerp(hand.set(p.x + handX, 0.6, p.y + handZ), weight);
    key.position.set(camTarget.x + 6.6, 10.0, camTarget.z - 3.2);
    key.target.position.copy(camTarget);
  }
  function positionsForLights() {
    if (!terrain || !state?.run) return;
    const p = state.run.player;
    const discovered = new Set(state.run.explored);
    lightCandidates = terrain.lanterns
      .filter((lamp) =>
        discovered.has(Math.round(lamp.x) + "," + Math.round(lamp.z)),
      )
      .sort(
        (a, b) =>
          (a.x - p.x) ** 2 +
          (a.z - p.y) ** 2 -
          ((b.x - p.x) ** 2 + (b.z - p.y) ** 2),
      )
      .slice(0, lamps.length);
    lamps.forEach((l, i) => {
      l.visible = !!lightCandidates[i];
      if (l.visible) {
        const pos = lightCandidates[i];
        l.position.set(pos.x, pos.y, pos.z);
      }
    });
  }
  function nearestCell(e) {
    if (!state?.run || !sizeW || !sizeH) return null;
    const rect = canvas.getBoundingClientRect();
    point.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(point, camera);
    const run = state.run,
      known = new Set(run.explored ?? []);
    let close = Infinity,
      cell = null;
    const target = (
      obj,
      width,
      height,
      x = obj.x,
      z = obj.y,
      depth = width,
    ) => {
      if (obj.x === run.player.x && obj.y === run.player.y) return;
      if (known.size && !known.has(obj.x + "," + obj.y)) return;
      from.set(x - width, 0.01, z - depth);
      to.set(x + width, height, z + depth);
      box.set(from, to);
      if (ray.ray.intersectBox(box, hit)) {
        const d = ray.ray.origin.distanceToSquared(hit);
        if (d < close) {
          close = d;
          cell = { x: obj.x, y: obj.y };
        }
      }
    };
    for (const enemy of run.enemies)
      if (enemy.hp > 0)
        target(
          enemy,
          enemy.kind === "warden" ? 0.55 : 0.29,
          enemy.kind === "warden" ? 2.85 : 1.26,
        );
    // A monster standing on the call apron takes precedence over the scenic cage.
    if (cell) return cell;
    for (const device of run.devices) {
      target(device, 0.34, 0.72);
      const pick = terrain?.liftPick;
      if (pick && device.id === pick.deviceId) {
        target(
          device,
          pick.width / 2,
          pick.height,
          pick.x,
          pick.z,
          pick.depth / 2,
        );
      }
    }
    if (cell) return cell;
    if (!ray.ray.intersectPlane(ground, intersection)) return null;
    const x = Math.round(intersection.x),
      y = Math.round(intersection.z);
    if (run.tiles[y]?.[x] !== ".") return null;
    return { x, y };
  }
  function movePointer(e) {
    const p = nearestCell(e),
      x = p?.x ?? null,
      y = p?.y ?? null;
    if (x === lastX && y === lastY) return;
    lastX = x;
    lastY = y;
    onTileHover(x, y);
  }
  function leave() {
    lastX = lastY = null;
    onTileHover(null, null);
  }
  function click(e) {
    if (e.button !== 0) return;
    const p = nearestCell(e);
    if (p) onTileClick(p.x, p.y);
  }
  function scroll(e) {
    if (!state?.run) return;
    e.preventDefault();
    zoom = THREE.MathUtils.clamp(zoom - e.deltaY * 0.001, 0.78, 1.43);
    resize();
  }
  canvas.addEventListener("pointermove", movePointer);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("click", click);
  canvas.addEventListener("wheel", scroll, { passive: false });
  function visible() {
    return (
      state?.run &&
      state.mode !== "camp" &&
      !document.hidden &&
      container.clientWidth &&
      container.clientHeight
    );
  }
  function tick(now) {
    frame = 0;
    if (!visible()) return;
    const dt = Math.min(0.22, (now - (lastTime || now)) / 1000);
    lastTime = now;
    t += dt;
    if (now < settleUntil && now - shadowTime > 85) {
      renderer.shadowMap.needsUpdate = true;
      shadowTime = now;
    }
    if (sizeW !== container.clientWidth || sizeH !== container.clientHeight)
      resize();
    placeCamera(needsSnap, dt);
    terrain?.setSightTargets(state.run.player, warden, needsSnap, camera);
    needsSnap = false;
    strikeLight.intensity *= Math.exp(-dt * 8);
    actors.animate(dt, t);
    terrain?.animate(t, dt);
    dust.tick(t, camTarget, renderer.getPixelRatio());
    for (let i = 0; i < lightCandidates.length; i++)
      lamps[i].intensity =
        10.8 + Math.sin(t * 4.1 + lightCandidates[i].phase) * 0.34;
    film.render();
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    if (!frame && visible()) {
      lastTime = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  function onVisibility() {
    if (!document.hidden) resume();
  }
  document.addEventListener("visibilitychange", onVisibility);
  const visibilityObserver = new ResizeObserver(resume);
  visibilityObserver.observe(container);
  function update(next, events = []) {
    state = next;
    if (!state?.run || state.mode === "camp") {
      signature = null;
      guide.set([], []);
      actors.sync(next, events);
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      return;
    }
    const run = state.run,
      id = run.seed + "|" + run.tier;
    const changed = id !== signature;
    warden =
      run.enemies.find(
        (e) =>
          e.kind === "warden" &&
          e.hp > 0 &&
          run.explored.includes(e.x + "," + e.y),
      ) || null;
    renderer.shadowMap.needsUpdate = true;
    settleUntil = performance.now() + 850;
    mask.update(run, changed);
    if (changed) {
      signature = id;
      terrain?.dispose();
      terrain = buildTerrain(scene, run, geo, surface.materials, glow);
      standards.build(run, terrain.lanterns);
      needsSnap = true;
      guide.set([], []);
      lastX = lastY = null;
      resize();
    }
    syncGearLights(state, events);
    terrain.sync(state);
    standards.sync(run);
    actors.sync(state, events);
    positionsForLights();
    if (needsSnap) placeCamera(true);
    resume();
  }
  return {
    update,
    preview: (path = [], skill = []) => guide.set(path, skill),
    resize,
    dispose() {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
      visibilityObserver.disconnect();
      for (const [ev, fn] of [
        ["pointermove", movePointer],
        ["pointerleave", leave],
        ["click", click],
        ["wheel", scroll],
      ])
        canvas.removeEventListener(ev, fn);
      actors.dispose();
      guide.dispose();
      dust.dispose();
      terrain?.dispose();
      standards.dispose();
      mask.dispose();
      surface.dispose();
      film.dispose();
      releaseReflection();
      Object.values(geo).forEach((g) => g.dispose());
      glow.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
