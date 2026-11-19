import * as THREE from "three";

const defaultView = new THREE.Vector3(11.8, 11.24, 11.8).normalize();

// The orthographic camera lets us test the scanned rock silhouette against a narrow
// strip from each actor's feet towards the camera. Unchanged turns reuse that result.
export function createRockCutaway() {
  const rocks = [];
  const changing = new Set();
  const view = new THREE.Vector3();
  const bounds = new THREE.Box3();
  const scratch = new THREE.Matrix4();
  let last = "";

  function register(mesh, matrix, index) {
    const geometry = mesh.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    bounds.copy(geometry.boundingBox).applyMatrix4(matrix);
    if (bounds.max.y < 0.27) return;
    const { min, max } = bounds;
    rocks.push({
      mesh,
      index,
      original: matrix,
      vertices: geometry.getAttribute("position"),
      x: (min.x + max.x) * 0.5,
      z: (min.z + max.z) * 0.5,
      radius: Math.hypot(max.x - min.x, max.z - min.z) * 0.5,
      top: max.y,
      pivot: Math.min(-0.06, min.y),
      current: 1,
      goal: 1,
    });
  }

  function actorCentre(actor, width) {
    if (!actor) return null;
    return { x: actor.x, z: actor.z ?? actor.y, width };
  }

  function neededScale(rock, actor, fx, fz, slope) {
    const dx = rock.x - actor.x;
    const dz = rock.z - actor.z;
    const forward = dx * fx + dz * fz;
    const across = dx * fz - dz * fx;
    if (
      forward + rock.radius <= 0 ||
      forward - rock.radius > rock.top / slope + 0.44 ||
      Math.abs(across) > rock.radius + actor.width
    )
      return 1;

    const m = rock.original.elements,
      vertices = rock.vertices;
    let scale = 1;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        y = vertices.getY(i),
        z = vertices.getZ(i);
      const wx = m[0] * x + m[4] * y + m[8] * z + m[12] - actor.x;
      const wz = m[2] * x + m[6] * y + m[10] * z + m[14] - actor.z;
      const depth = wx * fx + wz * fz;
      const side = Math.abs(wx * fz - wz * fx);
      if (depth <= -0.05 || side > actor.width) continue;
      const top = m[1] * x + m[5] * y + m[9] * z + m[13];
      // Leave a small window onto the immediate ground for attack warnings, boots and weapons.
      const limit = Math.max(0.06, (depth - 0.25) * slope - 0.07);
      if (top <= limit) continue;
      const required = Math.max(
        0.065,
        (limit - rock.pivot) / (top - rock.pivot),
      );
      // Taper the profile at the outer margin to avoid pulling down neighbouring crags.
      const edge = THREE.MathUtils.smoothstep(
        side,
        actor.width - 0.18,
        actor.width,
      );
      scale = Math.min(scale, THREE.MathUtils.lerp(required, 1, edge));
    }
    return scale;
  }

  function write(rock, scale) {
    rock.current = scale;
    scratch.copy(rock.original);
    const m = scratch.elements;
    // Scale world height only, preserving the footprint, original rotation and proper shadows.
    m[1] *= scale;
    m[5] *= scale;
    m[9] *= scale;
    m[13] = rock.pivot + (m[13] - rock.pivot) * scale;
    rock.mesh.setMatrixAt(rock.index, scratch);
    rock.mesh.instanceMatrix.needsUpdate = true;
  }

  function setSightTargets(hero, warden = null, snap = false, camera = null) {
    if (camera) view.setFromMatrixColumn(camera.matrixWorld, 2).normalize();
    else view.copy(defaultView);
    const actors = [actorCentre(hero, 0.79), actorCentre(warden, 1.0)].filter(
      Boolean,
    );
    const key = actors
      .map((p) => [p.x, p.z])
      .flat()
      .concat(view.x.toFixed(3), view.y.toFixed(3), view.z.toFixed(3))
      .join("/");
    if (!snap && key === last) return;
    last = key;
    const horizontal = Math.hypot(view.x, view.z);
    if (horizontal < 0.001) return;
    const fx = view.x / horizontal,
      fz = view.z / horizontal,
      slope = Math.max(0.1, view.y / horizontal);
    for (const rock of rocks) {
      let goal = 1;
      for (const actor of actors)
        goal = Math.min(goal, neededScale(rock, actor, fx, fz, slope));
      rock.goal = goal;
      if (snap) {
        if (Math.abs(rock.current - goal) > 0.0001) write(rock, goal);
        changing.delete(rock);
      } else if (Math.abs(rock.current - goal) > 0.0001) changing.add(rock);
    }
  }

  function animate(dt) {
    for (const rock of changing) {
      const speed = rock.goal < rock.current ? 16 : 8;
      const value = THREE.MathUtils.lerp(
        rock.current,
        rock.goal,
        1 - Math.exp(-dt * speed),
      );
      if (Math.abs(value - rock.goal) < 0.0025) {
        write(rock, rock.goal);
        changing.delete(rock);
      } else write(rock, value);
    }
  }
  return { register, setSightTargets, animate };
}
