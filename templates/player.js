// spawn6 native template "player"
export const player = {
  behavior: ["scripts/humanoid-locomotion.js", "scripts/player.js", "scripts/fps.js"],
  feetPosition: { x: 0, y: 2, z: 58 },
  physics: { body: "character" },
  tags: ["player", "soldier"],
};
