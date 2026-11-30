// spawn6 native template "player": every player and bot wears the spetsnaz gas-mask soldier
export const player = {
  behavior: ["scripts/humanoid-locomotion.js", "scripts/player.js", "scripts/fps.js", "scripts/footsteps.js"],
  feetPosition: { x: 0, y: 2, z: 58 },
  physics: { body: "character" },
  model: "cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb", // spetsnaz in a gas mask (creator's ask), rigged with the library clips
  tags: ["player", "soldier"],
  children: [
    // ТЯЖЁЛЫЙ КОМПЛЕКТ ур.6 (Metro Royale): fps.js shows these when the level-6 vest / helmet is worn
    ...[["helmet", "Head", "a6h"], ["chest", "Spine2"], ["apron", "Hips"], ["pad", "LeftArm"], ["pad", "RightArm"], ["fore", "LeftForeArm"], ["fore", "RightForeArm"], ["thigh", "LeftUpLeg"], ["thigh", "RightUpLeg"], ["shin", "LeftLeg"], ["shin", "RightLeg"]]
      .map(([kind, bone, id]) => ({ id: id ?? "a6-" + bone, tags: [id ? "a6h" : "a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone }, primitive: { kind: "scripted", script: "scripts/gen/armor6.js", params: { kind } } })),
    // the rifle others see in your hands: the very M4 / sniper of your first-person view
    // held at the shoulder, barrel ahead; scripts/lib/hold.js puts both hands on it
    { id: "gun", model: "/cdn/value.818edfb3581bf350108ed92c160e810affc930258d876d49f0a90eb923dce168.glb", visibleInFirstPerson: false, visibleRange: { max: 40 }, castShadow: true, attachment: { bone: "Spine2" }, feetPosition: { x: -0.07, y: 0, z: 0.49 }, rotation: { yaw: 188.6, pitch: 7.4, roll: 0 }, // rides the chest: as scripts/lib/hold.js GUN_BONE, grip at GUN_AT
      children: [{ id: "mag", model: "/cdn/value.53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb", visibleInFirstPerson: false, castShadow: false, visibleRange: { max: 25 } }] }, // the same M4 your own eye holds; fps.js swaps in the sniper
  ],
};
