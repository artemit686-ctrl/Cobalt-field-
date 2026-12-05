// spawn6 native template "player": every player and bot wears the spetsnaz gas-mask soldier
export const player = {
  behavior: ["scripts/humanoid-locomotion.js", "scripts/player.js", "scripts/fps.js", "scripts/footsteps.js"],
  feetPosition: { x: 0, y: 2, z: 58 },
  physics: { body: "character" },
  model: { id: "/cdn/value.1a64f1d093c32aacd90556f6d29a17d0e92992559965b460fb92e3647c8d37fe.glb", forward: "+z" }, // spetsnaz in a gas mask (creator's ask), rigged with the library clips
  tags: ["player", "soldier"],
  children: [
    // ТЯЖЁЛЫЙ КОМПЛЕКТ ур.6 (CONFLICT ZONE): fps.js shows these when the level-6 vest / helmet is worn
    // a sand bomb suit, one Blender model per bone (art/armor6/build.py); offset re-seats each in its bone's frame
    { id: "a6h", tags: ["a6h"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.d593d175270c20b7b1af7f48fd8b2fe00c9f81e6ef4ce6201d6023691038e5d8.glb" }, // ур.6 helmet, refit on his head
    { id: "a6-Spine2", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.793eec29a5c0afd0824572a7f8b55452d0775e5730f5f221bff2e7c623e615b1.glb" }, // ур.6 EOD suit, refit on the CZ fighter and skinned (creator 2026-12-01 «броня сидит криво»; art/armor6/fit6.py)
    // КОМПЛЕКТЫ ур.4 / ур.5 (creator 2026-12-01: «переделай полностью ... под нового персонажа», art/armor45/fit.py): sampled off the CONFLICT ZONE fighter's own mesh,
    // SKINNED to his rig (attachment skin): they bend with him, nothing of him pokes through. fps.js shows the worn level's piece
    { id: "a4h", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.c705d285350920ebbfb38dc00ecfa4acbc583667cd2186fb1590d58693f4e802.glb" }, // ур.4 navy moto helmet, goggles, gas mask
    { id: "a4v", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.b11a508317a904968c940a1f952590c9e5015795cedfd1d9aca182a2b92133de.glb" }, // ур.4 olive chest rig, mag pouches, knee pads
    { id: "a4b", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.5114f603af682c723243d6d22e3ddb41441609d31b19b35031b02845f5ce1783.glb" }, // ур.4 small assault pack
    { id: "a5h", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.5931e4d9024c47813adcd315795c7c85642415baf8ea1dd3845e781c0e55af38.glb" }, // ур.5 olive helmet, rails, twin-filter mask
    { id: "a5v", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.291b547a4eb0fcaef03d33fcc96d9c2698def40fc95d7a14018b3b4c9d7b1743.glb" }, // ур.5 grey plate carrier, shoulder pads, belt, knee pads
    { id: "a5b", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.50b9fc2c6a14f27e08581746dbf21b05bf79c6275c214bf641819d033ad5d7d9.glb" }, // ур.5 tall frame pack, bedroll
    // raid backpack (any level): fps.js toggles "bag"
    { id: "bag", tags: ["mrbag"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.a465ee63816f0c70d1d7e5f61329533fc2b234d84e7c72e26a3ae90ec7d5cb08.glb" }, // creator 2026-12-01 «рюкзак отдели от тела … чтобы он не гнулся»: every vertex rides Spine2 alone, one rigid piece; raid pack, refit to rest on the CZ fighter and skinned to Spine2 (creator 2026-12-01 «рюкзак тоже поправь»; art/armor6/bag6.py)
    // the rifle others see in your hands: the very M4 / sniper of your first-person view
    // held at the shoulder, barrel ahead; scripts/lib/hold.js puts both hands on it
    { id: "gun", model: { id: "/cdn/value.aafd89b7dab4861f8de1fb615a2b35bab9f9d0b9de929a410f6cc442defc788d.glb", offset: [0, -0.02, -0.115] }, visibleInFirstPerson: false, visibleRange: { max: 40 }, castShadow: true, attachment: { bone: "Spine2" }, feetPosition: { x: 0.08, y: 0, z: 0.36 }, rotation: { yaw: 171.6, pitch: 1.5, roll: 0 }, // rides the chest: as scripts/lib/hold.js GUN_BONE, grip at GUN_AT
      children: [{ id: "mag", model: "/cdn/value.53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb", visible: false, visibleInFirstPerson: false, castShadow: false, visibleRange: { max: 25 } }] }, // the same M4 your own eye holds; fps.js swaps in the sniper
  ],
};
