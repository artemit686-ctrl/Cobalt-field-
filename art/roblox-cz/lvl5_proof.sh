cd /workspace/art/roblox-cz
R() { /opt/blender/blender -b --factory-startup --python-exit-code 1 --python lvl5_render.py -- "$@" > /tmp/r_$1$2.log 2>&1; }
R front & R front cobra & R front steel & R back & R back cobra & wait
R back steel & R side & R helm & R helmb & R bend & wait
cd lvl5 && montage proof_front.png proof_frontcobra.png proof_frontsteel.png proof_side.png proof_back.png proof_backcobra.png proof_backsteel.png proof_bend.png proof_helm.png proof_helmb.png -tile 5x2 -geometry 600x533+3+3 $1.png
