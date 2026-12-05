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
    { id: "a6h", tags: ["a6h"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.009b84b50002ecedc93d27b8e51337d5e22a46a6d6d3c61e6c97ed254e90f6b5.glb" }, // ур.6 helmet, refit on his head
    { id: "a6-Spine2", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.b6bee6db835f9caefc909900732846546fbaae21faf0e300df14f38e147f1423.glb" }, // ур.6 EOD suit, refit on the CZ fighter and skinned (creator 2026-12-01 «броня сидит криво»; art/armor6/fit6.py)
    // КОМПЛЕКТЫ ур.4 / ур.5 (creator 2026-12-01: «переделай полностью ... под нового персонажа», art/armor45/fit.py): sampled off the CONFLICT ZONE fighter's own mesh,
    // SKINNED to his rig (attachment skin): they bend with him, nothing of him pokes through. fps.js shows the worn level's piece
    { id: "a4h", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.ae1a6d8dc69a05214160fc11ec8fc0cecf250e6201362b1cd6097509db7a5acb.glb" }, // ур.4 navy moto helmet, goggles, gas mask
    { id: "a4v", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.71b3484e9febae4f14561bda968cf3cae867d879cea7000717e5c327b3d00326.glb" }, // ур.4 olive chest rig, mag pouches, knee pads
    { id: "a4b", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.918c5cc993d1cb30a2c74cf6dba2c21146713a4b134da5ab3b2a17b59e14bc7f.glb" }, // ур.4 small assault pack
    { id: "a5h", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.1015c75f6de4cdf916a3fb58da6fbd0b19ed1f488ac33871916a664bc81ea9ec.glb" }, // ур.5 olive helmet, rails, twin-filter mask
    { id: "a5v", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.6ccf1c0d7b4f18aaac604d8041597c20d4bd9359493ea32aa0ebc782ebb00285.glb" }, // ур.5 grey plate carrier, shoulder pads, belt, knee pads
    { id: "a5b", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.2276efe3f146339a5762d3950a2e4d238566d857cfd431e911535f10db0a2474.glb" }, // ур.5 tall frame pack, bedroll
    // ОЧКИ блочного бойца зоны: on his forehead while no ур.4–6 helmet sits there (fps.js)
    { id: "czgog", tags: ["czgog"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.9dd05ebe99be88ce5907c8254c8e2cff9a22a4b304bac3203d43d49aabc6c9fb.glb" },
    // raid backpack (any level): fps.js toggles "bag"
    { id: "bag", tags: ["mrbag"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.2f3e900622b2f167bb53c86c29a2528a3b1330b6b0066636bafdf5026a382b64.glb" }, // creator 2026-12-01 «рюкзак отдели от тела … чтобы он не гнулся»: every vertex rides Spine2 alone, one rigid piece; raid pack, refit to rest on the CZ fighter and skinned to Spine2 (creator 2026-12-01 «рюкзак тоже поправь»; art/armor6/bag6.py)
    // the rifle others see in your hands: the very M4 / sniper of your first-person view
    // held at the shoulder, barrel ahead; scripts/lib/hold.js puts both hands on it
    { id: "gun", model: { id: "/cdn/value.aafd89b7dab4861f8de1fb615a2b35bab9f9d0b9de929a410f6cc442defc788d.glb", offset: [0, -0.02, -0.115] }, visibleInFirstPerson: false, visibleRange: { max: 40 }, castShadow: true, attachment: { bone: "Spine2" }, feetPosition: { x: 0.08, y: 0, z: 0.36 }, rotation: { yaw: 171.6, pitch: 1.5, roll: 0 }, // rides the chest: as scripts/lib/hold.js GUN_BONE, grip at GUN_AT
      children: [{ id: "mag", model: "/cdn/value.53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb", visible: false, visibleInFirstPerson: false, castShadow: false, visibleRange: { max: 25 } }] }, // the same M4 your own eye holds; fps.js swaps in the sniper
  ],
};
