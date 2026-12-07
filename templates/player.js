// spawn6 native template "player": every player and bot wears the spetsnaz gas-mask soldier
export const player = {
  behavior: ["scripts/humanoid-locomotion.js", "scripts/player.js", "scripts/fps.js", "scripts/footsteps.js"],
  feetPosition: { x: 0, y: 2, z: 58 },
  physics: { body: "character" },
  model: { id: "/cdn/value.ef37b4783c36ddd405553fe554f5b089332798c4f44dc1bb4b1ed9e03cf260db.glb", forward: "+z" }, // spetsnaz in a gas mask (creator's ask), rigged with the library clips
  tags: ["player", "soldier"],
  children: [
    // ТЯЖЁЛЫЙ КОМПЛЕКТ ур.6 (CONFLICT ZONE): fps.js shows these when the level-6 vest / helmet is worn
    // a sand bomb suit, one Blender model per bone (art/armor6/build.py); offset re-seats each in its bone's frame
    { id: "a6h", tags: ["a6h"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.ea16588d65fefc6e9e31e292bd5a6415406214e77f37d43ff3eb27aec297f8c7.glb" }, // ур.6 helmet, refit on his head
    { id: "a6-Spine2", tags: ["a6"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.11ff0016d5bf7d06ae0308e8eb441b8b912cc94c9b17cb4183c73d999654071a.glb" }, // ур.6 EOD suit, refit on the CZ fighter and skinned (creator 2026-12-01 «броня сидит криво»; art/armor6/fit6.py)
    // КОМПЛЕКТЫ ур.4 / ур.5 (creator 2026-12-01: «переделай полностью ... под нового персонажа», art/armor45/fit.py): sampled off the CONFLICT ZONE fighter's own mesh,
    // SKINNED to his rig (attachment skin): they bend with him, nothing of him pokes through. fps.js shows the worn level's piece
    { id: "a4h", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.df6c77802ae966ae611b793c661d7411cca59b259dac74064b3a243fde9faa47.glb" }, // ур.4 navy moto helmet, goggles, gas mask
    { id: "a4v", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.3460d186c337697b4b7023c0cba72879aa39f650cdee5dfcc9ec2585fb1fee07.glb" }, // ур.4 olive chest rig, mag pouches, knee pads
    { id: "a4b", tags: ["a4"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.49ad5a4c6365f5fbacd967a7407348364646921f4f121c7f3157c95934e8816e.glb" }, // ур.4 small assault pack
    { id: "a5h", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.f1a36081f709f8ccd4e6863900b22f4c5eb464efe462973524b92b1b4d89e788.glb" }, // ур.5 olive helmet, rails, twin-filter mask
    { id: "a5v", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.d7e7df290deaa282d6212f164a1b46cdfadb367de8e230ec7bc87a895df77951.glb" }, // ур.5 grey plate carrier, shoulder pads, belt, knee pads
    { id: "a5b", tags: ["a5"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.06459946e24fddb0969c55fddb7e258184232f46d462982ff1ad4f23f8e69bb2.glb" }, // ур.5 tall frame pack, bedroll
    // СВЕРХТЯЖЁЛЫЙ КОМПЛЕКТ ур.7 (creator 2026-12-07; art/roblox-cz/lvl7.py): chrome juggernaut suit, crested helmet, frame pack; fps.js shows the worn level's piece
    { id: "a7h", tags: ["a7"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.ce9a76bb1397f7498ae84c04d31926f3cbbd018dba98fc21a13ff2eaa69cc20e.glb" },
    { id: "a7v", tags: ["a7"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.8fa9d5ab73e951d468174e4439edf7a08484a51c3d7007ebe63a92f0a63f26ff.glb" },
    { id: "a7b", tags: ["a7"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.d0c88c5e74b138e6e91577f69468e6d31fb540fc5866367da82ba7e785431c38.glb" },
    // ОЧКИ блочного бойца зоны: on his forehead while no ур.4–6 helmet sits there (fps.js)
    { id: "czgog", tags: ["czgog"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.9dd05ebe99be88ce5907c8254c8e2cff9a22a4b304bac3203d43d49aabc6c9fb.glb" },
    // raid backpack (any level): fps.js toggles "bag"
    { id: "bag", tags: ["mrbag"], visible: false, visibleInFirstPerson: false, castShadow: true, visibleRange: { max: 60 }, attachment: { skin: true }, model: "/cdn/value.7bbdf9784733f5232182f7b7d3d3f122db08e9f747835845d60dfdbfd22c4260.glb" }, // creator 2026-12-01 «рюкзак отдели от тела … чтобы он не гнулся»: every vertex rides Spine2 alone, one rigid piece; raid pack, refit to rest on the CZ fighter and skinned to Spine2 (creator 2026-12-01 «рюкзак тоже поправь»; art/armor6/bag6.py)
    // the rifle others see in your hands: the very M4 / sniper of your first-person view
    // held at the shoulder, barrel ahead; scripts/lib/hold.js puts both hands on it
    { id: "gun", model: { id: "/cdn/value.aafd89b7dab4861f8de1fb615a2b35bab9f9d0b9de929a410f6cc442defc788d.glb", offset: [0, -0.02, -0.115] }, visibleInFirstPerson: false, visibleRange: { max: 40 }, castShadow: true, attachment: { bone: "Spine2" }, feetPosition: { x: 0.08, y: 0, z: 0.36 }, rotation: { yaw: 171.6, pitch: 1.5, roll: 0 }, // rides the chest: as scripts/lib/hold.js GUN_BONE, grip at GUN_AT
      children: [{ id: "mag", model: "/cdn/value.53a5d7faaf3bbee4c55f992700a7fa7634fb5257b250106cad9a32c5f47c47af.glb", visible: false, visibleInFirstPerson: false, castShadow: false, visibleRange: { max: 25 } }] }, // the same M4 your own eye holds; fps.js swaps in the sniper
  ],
};
