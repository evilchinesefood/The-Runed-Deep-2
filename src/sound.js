// Short synthesized cues keep the whole game self-contained and avoid audio downloads.
export function createSound(enabled) {
  let context, output;
  function unlock() {
    if (!enabled) return;
    try {
      if (!context) {
        context = new AudioContext();
        output = context.createGain();
        output.gain.value = 0.16;
        output.connect(context.destination);
      }
      if (context.state === "suspended") context.resume().catch(() => {});
    } catch {
      /* Audio may be disabled by the browser. */
    }
  }
  function tone(freq, end, length, volume, delay = 0, wave = "sine", pan = 0) {
    if (!enabled || !context || context.state !== "running") return;
    const now = context.currentTime + delay,
      osc = context.createOscillator(),
      gain = context.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(end, now + length);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.001, now + length);
    osc.connect(gain);
    const stereo =
      pan && context.createStereoPanner ? context.createStereoPanner() : null;
    if (stereo) {
      stereo.pan.value = pan;
      gain.connect(stereo);
      stereo.connect(output);
    } else gain.connect(output);
    osc.start(now);
    osc.stop(now + length + 0.02);
    osc.onended = () => {
      gain.disconnect();
      stereo?.disconnect();
      osc.disconnect();
    };
  }
  function play(events) {
    const has = (type) => events.some((e) => e.type === type);
    const toll = events.find((e) => e.type === "toll");
    const release = events.some(
      (e) => e.type === "enemyAttack" && e.kind === "toll",
    );
    const ring = events.some((e) => e.type === "device" && e.kind === "bell");
    if (toll || ring || release) {
      // A distant toll is softer and darker. Stereo follows the camera's
      // horizontal axis, with equal volume in both ears straight ahead.
      const near = toll ? 1 / (1 + toll.distance / 13) : 1;
      const pan = toll
        ? Math.max(-0.8, Math.min(0.8, (toll.dx - toll.dy) * 0.65))
        : 0;
      const root = release ? 82 : 110;
      for (const [ratio, duration, level] of [
        [1, 1.5, 0.5],
        [2.37, 1.03, 0.25],
        [3.14, 0.68, 0.15],
        [4.18, 0.34, 0.09],
      ]) {
        tone(
          root * ratio,
          root * ratio * 0.994,
          duration,
          level * (0.15 + 0.85 * near),
          0,
          "sine",
          pan,
        );
      }
    }
    if (events.some((e) => e.type === "shockwave"))
      tone(185, 65, 0.44, 0.34, 0.025, "triangle");
    if (has("victory") || has("level")) {
      [196, 247, 294, 392].forEach((f, i) =>
        tone(f, f * 1.003, 0.65, 0.22, i * 0.12, "triangle"),
      );
    } else if (has("defeat")) tone(140, 41, 1, 0.6, 0, "triangle");
    else if (has("start") || has("spawn")) {
      tone(82, 46, 0.9, 0.65, 0, "triangle");
      tone(124, 90, 1, 0.2, 0.12);
    } else if (has("loot") || has("equip")) {
      tone(430, 740, 0.25, 0.3);
      tone(700, 970, 0.36, 0.2, 0.07);
    } else if (!ring && has("device")) {
      tone(112, 45, 0.6, 0.48, 0, "sawtooth");
      tone(423, 340, 0.5, 0.13);
    } else if (has("hit")) {
      tone(122, 38, 0.16, 0.6, 0, "triangle");
      tone(970, 110, 0.08, 0.16, 0.015, "square");
    } else if (has("heal")) {
      tone(275, 421, 0.4, 0.24);
      tone(371, 610, 0.5, 0.18, 0.06);
    } else if (events.some((e) => e.type === "move" && e.actorId === "hero"))
      tone(66, 32, 0.07, 0.25, 0, "triangle");
  }
  return {
    unlock,
    play,
    setEnabled(value) {
      enabled = value;
      if (enabled) unlock();
      if (context && output)
        output.gain.setTargetAtTime(
          enabled ? 0.16 : 0,
          context.currentTime,
          0.02,
        );
    },
  };
}
