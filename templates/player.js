// spawn6 native template "player": every player and bot wears the spetsnaz gas-mask soldier
export const player = {
  behavior: ["scripts/humanoid-locomotion.js", "scripts/player.js", "scripts/fps.js", "scripts/footsteps.js"],
  feetPosition: { x: 0, y: 2, z: 58 },
  physics: { body: "character" },
  model: "cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb", // spetsnaz in a gas mask (creator's ask), rigged with the library clips
  tags: ["player", "soldier"],
  children: [
    // ТЯЖЁЛЫЙ КОМПЛЕКТ ур.6 (Metro Royale): fps.js shows these when the level-6 vest / helmet is worn
    // a sand bomb suit, one Blender model per bone (art/armor6/build.py); offset re-seats each in its bone's frame
    { id: "a6h", tags: ["a6h"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "Head" }, model: { id: "/cdn/value.4217e1218915b911eeb8aafd1a62f0a3b06b3c2bd865d2b9628e670460a4fae3.glb", offset: [0.0, -0.098, 0.0567] } }, // helmet
    { id: "a6-Spine2", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "Spine2" }, model: { id: "/cdn/value.3341fa49f96c9fa16e111f40a7916c35338215adb8e984d9c8fe78cc24ebc6e4.glb", offset: [0.0, -0.44, 0.0571] } }, // chest
    { id: "a6-Hips", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "Hips" }, model: { id: "/cdn/value.f9afb8c7eb78f8c71d378c2067fdd458d3670d89551e71073c9f4d584259af01.glb", offset: [0.0, -0.2722, 0.0] } }, // apron
    { id: "a6-LeftArm", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "LeftArm" }, model: { id: "/cdn/value.3a970fac4f9856e4e3c01b992852534c2e5f4b015b89783f7ee824d947204996.glb", offset: [0.0, -0.075, 0.0] } }, // pad_L
    { id: "a6-RightArm", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "RightArm" }, model: { id: "/cdn/value.53256d8c20026f125d707e80409dbb60d2e3af007b73aa5e228ce82a2bc64d21.glb", offset: [0.0, -0.075, 0.0] } }, // pad_R
    { id: "a6-LeftForeArm", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "LeftForeArm" }, model: { id: "/cdn/value.ced32c027d9ad89adc186ec28d84bbe88d180bb8a547df8bae8ff390303bf7bc.glb", offset: [0.0047, 0.0195, 0.0] } }, // fore_L
    { id: "a6-RightForeArm", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "RightForeArm" }, model: { id: "/cdn/value.c8b289ad90f4ec6530a654005884357a8dac53b4096af68ad5f376da922b12bd.glb", offset: [-0.0047, 0.0195, 0.0] } }, // fore_R
    { id: "a6-LeftUpLeg", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "LeftUpLeg" }, model: { id: "/cdn/value.dc3308fc1adef050b7229ac703fc1b084ed77271bb72e45e2bb371250b6255fa.glb", offset: [0.0028, -0.0665, 0.01] } }, // thigh_L
    { id: "a6-RightUpLeg", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "RightUpLeg" }, model: { id: "/cdn/value.96ed51dc5ab4bebbc00c9237477641b2ab4f8f71f483297c93dfd79e40734d1c.glb", offset: [-0.0028, -0.0665, 0.01] } }, // thigh_R
    { id: "a6-LeftLeg", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "LeftLeg" }, model: { id: "/cdn/value.864539239092647542b638d6e20faad1e64a46c8825256d2dca0b42390d0ae51.glb", offset: [0.0, -0.125, 0.0378] } }, // shin_L
    { id: "a6-RightLeg", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "RightLeg" }, model: { id: "/cdn/value.d8e8cdfabd2a84bf10da4c742e21710e174018ea51d61faa6af9271d50bbde29.glb", offset: [0.0, -0.125, 0.0378] } }, // shin_R
    // raid backpack (any level): fps.js toggles "bag"
    { id: "bag", tags: ["mrbag"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "Spine2" }, model: { id: "/cdn/value.ad0161ebc6cf03196124c3f80b504dca6bb61d2b73a347c515e6f98e8db17207.glb", offset: [0.0, -0.4207, -0.1683] } },
    // the rifle others see in your hands: the very M4 / sniper of your first-person view
    // held at the shoulder, barrel ahead; scripts/lib/hold.js puts both hands on it
    { id: "gun", model: "/cdn/value.818edfb3581bf350108ed92c160e810affc930258d876d49f0a90eb923dce168.glb", visibleInFirstPerson: false, visibleRange: { max: 40 }, castShadow: true, attachment: { bone: "Spine2" }, feetPosition: { x: -0.07, y: 0, z: 0.49 }, rotation: { yaw: 188.6, pitch: 7.4, roll: 0 }, // rides the chest: as scripts/lib/hold.js GUN_BONE, grip at GUN_AT
      children: [{ id: "mag", model: "/cdn/value.53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb", visibleInFirstPerson: false, castShadow: false, visibleRange: { max: 25 } }] }, // the same M4 your own eye holds; fps.js swaps in the sniper
  ],
};
