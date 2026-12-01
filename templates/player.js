// spawn6 native template "player": every player and bot wears the spetsnaz gas-mask soldier
export const player = {
  behavior: ["scripts/humanoid-locomotion.js", "scripts/player.js", "scripts/fps.js", "scripts/footsteps.js"],
  feetPosition: { x: 0, y: 2, z: 58 },
  physics: { body: "character" },
  model: "cdn/model-humanoid-spetsnaz-soldier-gas-mask-helmet-tactical-vest.glb", // spetsnaz in a gas mask (creator's ask), rigged with the library clips
  tags: ["player", "soldier"],
  children: [
    // ТЯЖЁЛЫЙ КОМПЛЕКТ ур.6 (CONFLICT ZONE): fps.js shows these when the level-6 vest / helmet is worn
    // a sand bomb suit, one Blender model per bone (art/armor6/build.py); offset re-seats each in its bone's frame
    { id: "a6h", interpolation: null, tags: ["a6h"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "Head" }, model: { id: "/cdn/value.075ee7934e3f50aac28fdc4103b0eeb0690b3f8ebc3e7e4c9c8a210f3ac591e8.glb", offset: [0.0, -0.13, 0.0692] } }, // helmet
    { id: "a6-Spine2", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "Spine2" }, model: { id: "/cdn/value.3341fa49f96c9fa16e111f40a7916c35338215adb8e984d9c8fe78cc24ebc6e4.glb", offset: [0.0, -0.32, 0.03] } }, // chest
    { id: "a6-LeftArm", interpolation: null, tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "LeftArm" }, model: { id: "/cdn/value.3a970fac4f9856e4e3c01b992852534c2e5f4b015b89783f7ee824d947204996.glb", offset: [0.0, -0.075, 0.0] } }, // pad_L
    { id: "a6-RightArm", interpolation: null, tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "RightArm" }, model: { id: "/cdn/value.53256d8c20026f125d707e80409dbb60d2e3af007b73aa5e228ce82a2bc64d21.glb", offset: [0.0, -0.075, 0.0] } }, // pad_R
    { id: "a6-LeftForeArm", interpolation: null, tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "LeftForeArm" }, model: { id: "/cdn/value.ced32c027d9ad89adc186ec28d84bbe88d180bb8a547df8bae8ff390303bf7bc.glb", offset: [0.0047, 0.0195, 0.0] } }, // fore_L
    { id: "a6-RightForeArm", interpolation: null, tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "RightForeArm" }, model: { id: "/cdn/value.c8b289ad90f4ec6530a654005884357a8dac53b4096af68ad5f376da922b12bd.glb", offset: [-0.0047, 0.0195, 0.0] } }, // fore_R
    { id: "a6-LeftUpLeg", interpolation: null, tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "LeftUpLeg" }, model: { id: "/cdn/value.d93c0548b524b21807b495718bfcd30e0e3112aa1e8a1111516ba3b7a6399433.glb", offset: [0.0004, -0.0665, 0.01] } }, // thigh_L
    { id: "a6-RightUpLeg", interpolation: null, tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "RightUpLeg" }, model: { id: "/cdn/value.9af9bae5601cfd01b7c0f1e663266e778498745a102eb8553ea8209926334f70.glb", offset: [-0.0004, -0.0665, 0.01] } }, // thigh_R
    { id: "a6-LeftLeg", interpolation: null, tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "LeftLeg" }, model: { id: "/cdn/value.ae24513b24b6e0e3ec8354e5f18cf8724b3450688219fc4a29d0ee52c1d33b5f.glb", offset: [0.0, -0.155, 0.0427] } }, // shin_L
    { id: "a6-RightLeg", interpolation: null, tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "RightLeg" }, model: { id: "/cdn/value.ffd3b528ff64a2c0878fdb1078611ba4b1a92eb2c5895eaff1b832c97277e6cc.glb", offset: [0.0, -0.155, 0.0427] } }, // shin_R
    // КОМПЛЕКТЫ ур.4 / ур.5 (creator 2026-12-01: «переделай полностью ... под нового персонажа», art/armor45/fit.py): sampled off the CONFLICT ZONE fighter's own mesh,
    // SKINNED to his rig (attachment skin): they bend with him, nothing of him pokes through. fps.js shows the worn level's piece
    { id: "a4h", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.c705d285350920ebbfb38dc00ecfa4acbc583667cd2186fb1590d58693f4e802.glb" }, // ур.4 navy moto helmet, goggles, gas mask
    { id: "a4v", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.b11a508317a904968c940a1f952590c9e5015795cedfd1d9aca182a2b92133de.glb" }, // ур.4 olive chest rig, mag pouches, knee pads
    { id: "a4b", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.5114f603af682c723243d6d22e3ddb41441609d31b19b35031b02845f5ce1783.glb" }, // ур.4 small assault pack
    { id: "a5h", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.5931e4d9024c47813adcd315795c7c85642415baf8ea1dd3845e781c0e55af38.glb" }, // ур.5 olive helmet, rails, twin-filter mask
    { id: "a5v", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.07e78208ba6c2084efe3409b5f7299f4be1a1410255f30aa3dcfa8dc2a02df02.glb" }, // ур.5 grey plate carrier, shoulder pads, belt, knee pads
    { id: "a5b", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.50b9fc2c6a14f27e08581746dbf21b05bf79c6275c214bf641819d033ad5d7d9.glb" }, // ур.5 tall frame pack, bedroll
    // raid backpack (any level): fps.js toggles "bag"
    { id: "bag", interpolation: null, tags: ["mrbag"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { bone: "Spine2" }, model: { id: "/cdn/value.ad0161ebc6cf03196124c3f80b504dca6bb61d2b73a347c515e6f98e8db17207.glb", offset: [0.0, -0.30, -0.13] } },
    // the rifle others see in your hands: the very M4 / sniper of your first-person view
    // held at the shoulder, barrel ahead; scripts/lib/hold.js puts both hands on it
    { id: "gun", model: { id: "/cdn/value.aafd89b7dab4861f8de1fb615a2b35bab9f9d0b9de929a410f6cc442defc788d.glb", offset: [0, -0.02, -0.115] }, visibleInFirstPerson: false, visibleRange: { max: 40 }, castShadow: true, attachment: { bone: "Spine2" }, feetPosition: { x: 0.08, y: 0, z: 0.36 }, rotation: { yaw: 171.6, pitch: 1.5, roll: 0 }, // rides the chest: as scripts/lib/hold.js GUN_BONE, grip at GUN_AT
      children: [{ id: "mag", model: "/cdn/value.53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb", visible: false, visibleInFirstPerson: false, castShadow: false, visibleRange: { max: 25 } }] }, // the same M4 your own eye holds; fps.js swaps in the sniper
  ],
};
