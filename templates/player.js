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
    { id: "a6h", tags: ["a6h"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.a1d6a6e0635a605c4f08965bd82f88ed8386787ff7a6d5f320b66cc22f811ba3.glb" }, // ур.6 helmet, refit on his head
    { id: "a6-Spine2", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.726cc09be53b9f6db5d55f961b66ff0e8b03ab2ae8ef1117eb7dbb5cce349cc6.glb" }, // ур.6 EOD suit, refit on the CZ fighter and skinned (creator 2026-12-01 «броня сидит криво»; art/armor6/fit6.py)
    // КОМПЛЕКТЫ ур.4 / ур.5 (creator 2026-12-01: «переделай полностью ... под нового персонажа», art/armor45/fit.py): sampled off the CONFLICT ZONE fighter's own mesh,
    // SKINNED to his rig (attachment skin): they bend with him, nothing of him pokes through. fps.js shows the worn level's piece
    { id: "a4h", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.f96d988a8c5c16429217470401fb209d6ac8cefa4f78581582385b7927e26ff8.glb" }, // ур.4 navy moto helmet, goggles, gas mask
    { id: "a4v", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.bc352e37d71b96d01288dac0ac8499412de72ad6aa0fa65fa0e92716171c6e5c.glb" }, // ур.4 olive chest rig, mag pouches, knee pads
    { id: "a4b", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.b76d885752f7791023ac8ed50961bee655ce28eb8597ff9f0035acf54312e9c3.glb" }, // ур.4 small assault pack
    { id: "a5h", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.002f3f0d40061a6f3c50f9da7bfddec05967f77f893db68c64f7d4a35c1f5676.glb" }, // ур.5 olive helmet, rails, twin-filter mask
    { id: "a5v", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.45765db63755c8796bf27b1966b8271d9df9aa97e561ff76627eba60147fa2a1.glb" }, // ур.5 grey plate carrier, shoulder pads, belt, knee pads
    { id: "a5b", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.33794a8cca5873bf25c17817c688a49acc57c1214dfe471249e3d6f7cb296737.glb" }, // ур.5 tall frame pack, bedroll
    // СВЕРХТЯЖЁЛЫЙ КОМПЛЕКТ ур.7 (creator 2026-12-07; art/roblox-cz/lvl7.py): chrome juggernaut suit, crested helmet, frame pack; fps.js shows the worn level's piece
    { id: "a7h", tags: ["a7"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.fb31fc8bd1251c5f3e5c72ebb06111fa66879c2bf644ff408a36f1a172e31e21.glb" },
    { id: "a7v", tags: ["a7"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.116fd63441f4e7507e5fef2ce444491ff9ee636b851d37beb5468c4a54f1945a.glb" },
    { id: "a7b", tags: ["a7"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.6d5933a24aef04ffff4b1b9e3d0ac373ae82ed9eab010e597bb7fc43badc9c06.glb" },
    // ДЖАГГЕРНАУТ (creator 2026-12-08 «выбить броню и шлем джагернаута с шансом 3%»): his suit + helmet on the fighter's own skeleton (art/juggernaut/wear.py)
    { id: "ajv", tags: ["ajug"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.12e4a01e7b608f0c0bb482b92737f0aaf2b84aa85eefbd1eda11c81fbaa77a4f.glb" },
    { id: "ajh", tags: ["ajug"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.ae9b497cea7c7c3df6af98ff6ee3113b3e7a0b63c6e60e618154d4f1ead7d45e.glb" },
    // ОЧКИ блочного бойца зоны: on his forehead while no ур.4–6 helmet sits there (fps.js)
    { id: "czgog", tags: ["czgog"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.9dd05ebe99be88ce5907c8254c8e2cff9a22a4b304bac3203d43d49aabc6c9fb.glb" },
    // raid backpack (any level): fps.js toggles "bag"
    { id: "bag", tags: ["mrbag"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.5b57b3b5297b140d44e5e838e937c07f4eea3b2efa9daf91f87f154a8f9bd8d9.glb" }, // creator 2026-12-01 «рюкзак отдели от тела … чтобы он не гнулся»: every vertex rides Spine2 alone, one rigid piece; raid pack, refit to rest on the CZ fighter and skinned to Spine2 (creator 2026-12-01 «рюкзак тоже поправь»; art/armor6/bag6.py)
    // the rifle others see in your hands: the very M4 / sniper of your first-person view
    // held at the shoulder, barrel ahead; scripts/lib/hold.js puts both hands on it
    { id: "gun", model: { id: "/cdn/value.aafd89b7dab4861f8de1fb615a2b35bab9f9d0b9de929a410f6cc442defc788d.glb", offset: [0, -0.02, -0.115] }, visibleInFirstPerson: false, visibleRange: { max: 40 }, castShadow: true, attachment: { bone: "Spine2" }, feetPosition: { x: 0.08, y: 0, z: 0.36 }, rotation: { yaw: 171.6, pitch: 1.5, roll: 0 }, // rides the chest: as scripts/lib/hold.js GUN_BONE, grip at GUN_AT
      children: [{ id: "mag", model: "/cdn/value.53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb", visible: false, visibleInFirstPerson: false, castShadow: false, visibleRange: { max: 25 } }] }, // the same M4 your own eye holds; fps.js swaps in the sniper
  ],
};
