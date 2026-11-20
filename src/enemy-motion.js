// Enemy decisions belong to the turn simulation. These timings are seconds of
// presentation time. A prepared shot or chain stays ready while the player thinks.
// The weighted chain crosses the first wing, centre, then the far wing.
export const slamContact = [0.43, 0.3, 0.58];
const beats = {
  melee: { duration: 0.62, release: 0.39, recover: 0.66, contact: 0.46 },
  shot: { duration: 0.55, release: 0.18, recover: 0.56 },
  toll: { duration: 0.82, release: 0.17, recover: 0.67, contact: 0.45 },
  slam: { duration: 0.76, release: 0.14, recover: 0.63, contact: slamContact[0] },
};
const clamp = (value) => Math.max(0, Math.min(1, value));

export function beginEnemyAttack(event, start) {
  const beat = beats[event.kind] || beats.melee;
  const distance = Math.hypot(event.target.x - event.from.x, event.target.y - event.from.y);
  const releaseAt = start + beat.duration * beat.release;
  const hitIndex = event.hitTile ? event.tiles.findIndex((p) => p.x === event.hitTile.x && p.y === event.hitTile.y) : 0;
  const contact = event.kind === "slam" ? (slamContact[hitIndex] ?? beat.contact) : beat.contact;
  const impactAt =
    event.kind === "shot" ? releaseAt + Math.min(0.25, 0.085 + distance * 0.032) : start + beat.duration * contact;
  return { ...event, start, beat, releaseAt, impactAt };
}

export function enemyFrame(attack, intent, preparingSince, t, movingPose = "idle") {
  if (attack) {
    const p = (t - attack.start) / attack.beat.duration;
    if (p < 1) {
      let pose;
      if (p < 0) pose = attack.kind === "melee" ? movingPose : "ready";
      else if (p < attack.beat.release) {
        pose = attack.kind === "melee" && p < 0.24 ? "windup" : "ready";
      } else pose = p < attack.beat.recover ? "strike" : "recover";

      const reach = attack.kind === "melee" ? 0.27 : attack.kind === "shot" ? -0.048 : 0.12;
      const extensionTime =
        attack.kind === "shot"
          ? (attack.impactAt - attack.releaseAt) / attack.beat.duration
          : attack.beat.contact - attack.beat.release;
      const extend = clamp((p - attack.beat.release) / extensionTime);
      const withdraw = clamp((1 - p) / (1 - attack.beat.recover));
      const travel = pose === "windup" ? -0.045 * Math.sin(Math.PI * clamp(p / 0.24)) : reach * extend * withdraw;
      return { pose, progress: clamp(p), travel };
    }
  }
  if (intent) {
    const progress = clamp((t - preparingSince) / (intent.kind === "shot" ? 0.17 : 0.23));
    return { pose: progress < 1 ? "windup" : "ready", progress, travel: 0 };
  }
  return { pose: movingPose, progress: 0, travel: 0 };
}
