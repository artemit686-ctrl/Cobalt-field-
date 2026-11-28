// touch surface per player: the main menu shows no stick, play shows the soldier's
export default (ctx) => (ctx.player.state?.menu === false ? "default" : "menu");
