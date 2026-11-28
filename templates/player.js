// spawn6 native template "player": every player wears the bots' soldier body (art/bot-body/build.py)
export const player = {
  behavior: ["scripts/humanoid-locomotion.js", "scripts/player.js", "scripts/fps.js"],
  feetPosition: { x: 0, y: 2, z: 58 },
  physics: { body: "character" },
  model: "/cdn/value.b2fc509dddd98b2cc30c79a08266aa8ca9ad21ec1ff1eb3b7a0ed08b255dd066.glb",
  tags: ["player", "soldier"],
  children: [
    // the carbine others see in your hands; your own eye has the M4 viewmodel instead
    // held at the shoulder, barrel ahead; scripts/lib/hold.js puts both hands on it
    { id: "gun", primitive: { kind: "scripted", script: "scripts/gen/rifle.js" }, visibleInFirstPerson: false, visibleRange: { max: 30 }, castShadow: true, feetPosition: { x: 0.16, y: 1.32, z: -0.32 } },
  ],
};
