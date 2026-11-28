// spawn6 native template "player": every player wears a plain human body (no model: the engine's own humanoid); bots keep the soldier body
export const player = {
  behavior: ["scripts/humanoid-locomotion.js", "scripts/player.js", "scripts/fps.js"],
  feetPosition: { x: 0, y: 2, z: 58 },
  physics: { body: "character" },
  tags: ["player", "soldier"],
  children: [
    // the carbine others see in your hands; your own eye has the M4 viewmodel instead
    // held at the shoulder, barrel ahead; scripts/lib/hold.js puts both hands on it
    { id: "gun", primitive: { kind: "scripted", script: "scripts/gen/rifle.js" }, visibleInFirstPerson: false, visibleRange: { max: 30 }, castShadow: true, feetPosition: { x: 0.16, y: 1.32, z: -0.32 } },
  ],
};
