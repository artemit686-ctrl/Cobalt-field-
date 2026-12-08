// Позы, которые создатель выставил в режиме позы и отправил Саве. weapon → stance key (fps.js SP) → bones/gun, same units as pose mode:
// degrees; x/y/z in cm (вправо, вверх, вперёд); Gun along its own axes. Applied over the stance clip in normal play.
export const BAKED_POSES = {
  minigun: {
    // creator 2026-12-08 17:32, «ОТПРАВИТЬ САВЕ» with the minigun on sp-rifle-aiming-idle, on the ghillie fighter («Ща соберу стойку»)
    idle: {
      RightArm: { pitch: 65, yaw: 30, roll: -30, x: -15, y: -10, z: 5 },
      Gun: { x: -10, y: -5, z: -10, pitch: -55, yaw: -8, roll: 60 },
      LeftArm: { pitch: 30, yaw: 0, roll: 10, x: 10 },
      RightUpLeg: { pitch: -60, yaw: -5, roll: -15, x: 10, y: 5, z: -30 },
      LeftUpLeg: { pitch: 115, yaw: -50, roll: -15, x: 5, y: -10 },
      Hips: { y: 15 },
      Head: { pitch: -10, yaw: 0, roll: -10 },
      RightShoulder: { pitch: 5 },
    },
  },
  m249: {
    // creator 2026-12-08 13:25, «ОТПРАВИТЬ САВЕ» with the M249 on sp-rifle-aiming-idle, «Под этот пулемёт»: only the M249
    idle: {
      RightArm: { pitch: 20, yaw: 125, roll: -35, y: -5 },
      RightForeArm: { pitch: 45, yaw: 5 },
      RightShoulder: { pitch: -10, yaw: -5, roll: -35 },
      Gun: { x: 10, y: 10, z: -20, pitch: -5, yaw: 25, roll: 95 },
      LeftArm: { pitch: 5, yaw: 10, x: 15, y: -10 },
    },
  },
  rpg7: {
    // creator 2026-12-07 22:10, «ОТПРАВИТЬ САВЕ» with the RPG-7 on sp-rifle-aiming-idle, «Это только на рпг»
    idle: {
      RightArm: { pitch: 25, yaw: 45, roll: -40, y: -5 },
      Gun: { x: -25, y: -20, z: 10, pitch: -40, yaw: 30, roll: 30 }, // resent 22:12: pitch −35→−40, yaw 15→30
      LeftArm: { pitch: 25, yaw: -5, roll: -15, x: 15, y: -10 },
    },
  },
  m4: {
    // creator 2026-12-05 22:47, «ОТПРАВИТЬ САВЕ» on sp-rifle-aiming-idle, then «Да» to put it in the game
    idle: {
      RightArm: { pitch: 30, yaw: 30, roll: 0, x: -30, y: -15, z: 10 },
      Gun: { x: -10, y: 0, z: -5, pitch: -15, yaw: -8, roll: 40 },
      LeftArm: { pitch: 10, yaw: 0, roll: -10 },
      RightUpLeg: { pitch: -5, yaw: 0, roll: 5, y: 5 },
      LeftUpLeg: { pitch: 25, yaw: 0, roll: 0, y: 5 },
      Head: { pitch: -10, yaw: 0, roll: -10 },
    },
    // creator 2026-12-05 23:09, «ОТПРАВИТЬ САВЕ» crouched on crouch-aim: the still crouch (crouch-walk keeps its clip)
    crouch: {
      RightArm: { pitch: 65, yaw: 30, roll: -30, x: -15, y: -10, z: 5 },
      Gun: { x: -10, y: -5, z: -10, pitch: -55, yaw: -8, roll: 60 },
      LeftArm: { pitch: 30, yaw: 0, roll: 10, x: 10 },
      RightUpLeg: { pitch: -60, yaw: -5, roll: -15, x: 10, y: 5, z: -30 },
      LeftUpLeg: { pitch: 115, yaw: -50, roll: -15, x: 5, y: -10 },
      Hips: { y: 15 },
      Head: { pitch: -10, yaw: 0, roll: -10 },
      RightShoulder: { pitch: 5 },
    },
    // creator 2026-12-05 23:24, sent on pack3 crawl-backwards-in-prone: crawling back
    crawlBack: {
      Gun: { x: -15, y: 0, z: -15, pitch: -50, yaw: 100, roll: -30 },
    },
    // creator 2026-12-05 23:27, sent on pack3 prone-forward: crawling forward
    crawlFwd: {
      Gun: { x: -15, y: 0, z: -15, pitch: 0, yaw: 75, roll: -45 },
    },
    // creator 2026-12-05 23:30, sent on pack3 prone-reloading: the reload lying down
    proneReload: {
      Gun: { x: 0, y: -15, z: -15, pitch: -10, yaw: 0, roll: 60 },
    },
    // creator 2026-12-05 23:34, sent on pack3 rifle-idle: the calm rifle stand (the CONFLICT ZONE bunker's rest)
    rest: {
      Gun: { x: 0, y: 0, z: 0, pitch: -30, yaw: 15, roll: 0 },
      LeftArm: { pitch: 40, roll: 20 },
      RightArm: { pitch: 40, roll: -20 },
      RightUpLeg: { pitch: -20 },
    },
  },
};
// creator 2026-12-05 «лучше с М4 на все штурмовые винтовки поставь, снайперки, и пистолеты оставь»
BAKED_POSES.ak74 = BAKED_POSES.m4;
// creator 2026-12-08 «к ходьбе примени положение рук и оружия»: the M249's sent arms + gun ride every walk (forward, back, sideways); legs stay the walk clip's
for (const k of ["walk", "walkBack", "left", "right"]) BAKED_POSES.m249[k] = BAKED_POSES.m249.idle;
// same for the minigun: its sent arms + gun ride every walk
{ const m = BAKED_POSES.minigun.idle, arms = { RightArm: m.RightArm, LeftArm: m.LeftArm, RightShoulder: m.RightShoulder, Gun: m.Gun }; for (const k of ["walk", "walkBack", "left", "right"]) BAKED_POSES.minigun[k] = arms; } // walks: arms + gun only, legs stay the walk's
BAKED_POSES.val = BAKED_POSES.m4;

// creator 2026-12-08 «поза м249 тоже испорчена»: a sent pose is bone turns in the skeleton it was made on. The M249 and minigun poses were sent
// from НУСА on the CZ fighter; the штурмовик's bones point other ways, so the same turns threw the gun up or out. Each pose now names its body
// and plays on that body only; a body without its own pose holds the gun plainly until one is sent from it.
// creator 2026-12-08 «а стойка с миниганом где моя»: the minigun and M249 poses were sent on the CZ fighter, so they play on it again
// creator 2026-12-08 «пиздец стойка испорчена»: on today's bent-elbow clips the sent minigun/M249 turns throw the arm across the face; resting again
// 17:32 the sent minigun pose arrived carrying the M4 crouch numbers (legs splayed, gun to the ground): «И что это такое». Resting again.
export const BAKED_BODY = { m249: "straight", minigun: "straight", m4: "straight", ak74: "straight", val: "straight", rpg7: "straight" };
// 2026-12-08 «да возвращай» (knees and elbows back): every sent pose was made on straight arms; on bent arms they twist, so they rest until a pose is sent again on these arms
// creator 2026-12-08 «даже в бойца конфликт зоны держит М4 так, будто руки выворачивать»: the M4 pose (ak74, val) was sent 2026-12-05 on the штурмовик
// with straight-armed clips; on the zone fighter with elbows back, the M4 family holds by its clip until a pose is sent from this body
