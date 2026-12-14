Deliverable: game
Anchor: none

FRAME      480x270 (16:9, hero 26 px = 9.6% of short side so face & scarf read clearly at 1x); integer scale; side-scrolling follow camera over 2.5 frames (1200x270)
OPENING VIEW  left ridge with hero at x=0.06, stone cottage arch, first hanging lantern, mid-ground clocktower silhouette and amber twilight sky; later screens hold the stepped stone bridge, high ledges, and the eastern beacon tower
INPUT      words only (user test game showcasing pixelcore lit pixel art, parallax, life kits, and platforming)
PLANES     sky (twilight gradient + moon, haze 0), far (mountain ridge, 0.25x, value 28-46, haze 0.55), mid (hilltop town & clocktower with warm windows, 0.55x, value 18-42, haze 0.30), play (stone terraces, bridge ledges, cottage, beacon tower, 1.0x, value 8-88, haze 0.05)
SHAPES     far mountain chain (3 peaks), mid clocktower & town roofs with warm window openings, play ground slabs with stepped ledges and jump gaps, stone arch house at start, ruin pillars mid-course, beacon tower at east end
FORMS      far mountains relief; mid town walls flat/plane; play ground slabs relief with strata crust; pillars cylinder; beacon tower cylinder with dome cap
MATERIALS  sky smooth twilight bands; far slate ridge grain; mid timber/stone courses; play mossy cut-stone courses (occ 255); warm lantern glass emissive 110
LIGHT      key low warm-amber sun from west-behind (az 235, el 22); fill near 0.36, far 0.44; cool twilight haze; hero portable lantern + 5 warm street/tower lamps + 8 collectible lantern shards + beacon finale
MOTION     shared wind across all planes; grass blades parting on hero contact; hanging lanterns swaying and kindling on proximity; perched birds scattering; floating warm motes; bobbing lantern shards
PALETTE    cool twilight slate/indigo ramps + warm amber/gold lamp ramps + teal hero scarf accent; <= 160 colors
FORMAT     playable HTML5 WebGL2 game with keyboard controls, Web Audio synth SFX, HUD, and ?demo=1 autopilot · BANNED: sprite sheets, painted lighting, Math.random · QA: start ridge, mid bridge, beacon tower
