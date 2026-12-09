# Meshy prompts for the nook props (2026-12-08)

Preview prompts end with: ". Single standalone prop, realistic Victorian library style, warm walnut, aged brass, oxblood leather and stone materials, clean silhouette, game-ready". Refine used 2K PBR textures and the texture prompt below.

| Prop | Prompt | Texture prompt |
|---|---|---|
| armillary-sphere | Brass armillary sphere on a turned brass stand, thin interlocking brass rings around a small glowing teal glass orb at the centre, elegant desk ornament | aged polished brass rings and stand, glowing teal glass orb centre |
| brass-globe | Antique desk globe with aged sepia map and a brass meridian ring on a turned walnut stand | aged sepia parchment map with brown oceans, brass meridian ring, dark walnut stand |
| candlestick | Antique brass candlestick holder with a tall cream wax candle | aged polished brass candlestick, cream ivory wax candle |
| desk-lamp | Antique brass desk lamp with a weighted round brass base, slim brass stem and a cream parchment fabric conical shade | aged brass base and stem, warm cream parchment shade |
| fern-pot | Lush green Boston fern in a round polished brass planter pot | vivid green fern fronds, polished aged brass pot |
| fireplace-surround | Stone fireplace surround, carved grey limestone with a simple classical mantel shelf on top, open dark firebox opening, flat back to sit against a wall | weathered warm grey limestone, soot-darkened firebox interior with dark brick |
| gramophone | Antique gramophone with a large flared polished brass horn on a walnut wooden box base with a black record platter and a small crank handle | polished warm brass horn with slight patina, dark walnut box, black record, brass crank |
| hourglass | Antique hourglass with clear glass bulbs and pale sand, framed by a turned walnut top and base joined by three slim brass pillars | dark walnut top and base, brass pillars, clear glass, pale golden sand |
| inkwell-quill | Antique glass inkwell with a brass hinged lid, filled with dark ink, with a long white feather quill pen standing in it | clear glass inkwell with black ink, brass lid and base, white feather quill |
| library-ladder | Tall wooden library ladder in warm walnut with round rungs and brass hooks at the top, freestanding straight ladder | warm dark walnut wood, brass hooks |
| mantel-clock | Antique walnut mantel clock with an arched top, cream enamel dial with black numerals, brass bezel and small brass feet | dark walnut case, cream enamel dial with black numerals and hands, brass bezel and feet |
| model-ship | Model sailing ship, a wooden three-masted tall ship with cream canvas sails and rigging on a small walnut display stand | warm honey and dark walnut wooden hull, cream canvas sails, dark rigging, walnut stand |
| wingback-armchair | Victorian wingback armchair in deep oxblood leather with brass nailhead trim, rolled arms, turned walnut legs, a burgundy wool throw blanket draped over one arm | deep oxblood leather with subtle wear, brass nailheads, dark walnut legs, burgundy wool throw |
| writing-desk | Antique Victorian walnut pedestal writing desk with a tooled oxblood leather writing surface inset, two pedestals of drawers with small brass pulls, carved edges, warm polished wood | rich dark walnut wood with visible grain, oxblood leather writing inset with gold tooled border, aged brass drawer pulls |

## 4K re-texture prompts (hero props)

| Prop | Texture prompt |
|---|---|
| wingback-armchair | photorealistic aged oxblood full-grain leather with fine creases, subtle sheen and worn edges, deep button tufting, antique brass nailheads, dark oiled walnut legs, burgundy wool throw with visible weave |
| desk-lamp | photorealistic antique brushed brass with subtle patina and darker crevices, warm cream linen parchment shade with fine fabric weave |
| armillary-sphere | photorealistic polished antique brass rings with engraved markings and slight tarnish, glowing translucent teal glass orb at the centre |
| gramophone | photorealistic polished brass horn with subtle tarnish and reflections, dark French-polished walnut cabinet with fine grain, black vinyl record, brass crank |
| inkwell-quill | photorealistic clear cut glass inkwell with black ink, antique brass hinged lid and base with patina, white goose feather quill with fine barbs |
| fireplace-surround | photorealistic weathered warm grey limestone with fine pores, chisel marks and soot staining near the firebox, dark sooty brick interior |
| mantel-clock | photorealistic French-polished dark walnut with fine grain, cream enamel dial with crisp black numerals, antique brass bezel and feet |
| model-ship | photorealistic varnished honey and dark walnut hull planks, slightly weathered cream canvas sails, dark tarred rigging, polished walnut stand |
| candlestick | photorealistic antique brass with patina in the crevices and polished highlights, off-white ivory wax candle with drips |

## Rolling ladder, remade from the master (2026-12-09)
1. Image-to-image, reference = the ladder cropped from the photoreal master: "Extract the rolling library ladder in this image onto a clean plain light-grey studio background, shown whole from its brass hooks at the top to its two brass wheels at the bottom, standing upright at a slight three-quarter angle. Keep it exactly as drawn: dark polished walnut, two straight side stiles, flat wide treads, two curved brass hooks at the top, two small brass wheels at the foot. No books, no shelves, no rail, no shadows on the background."
2. Image-to-image, reference = step 1: "Show this exact same library ladder standing perfectly vertical and straight, seen from the front at a slight three-quarter angle from the right, centred, the whole ladder in frame from the brass hooks at the top to the brass wheels at the bottom. Keep every detail the same: dark walnut stiles, the same flat treads, brass hooks and brass wheels. Plain light-grey studio background, no shadows."
3. Image-to-3D from step 2, texture prompt: "Dark polished walnut wood with a fine straight grain and a soft satin sheen on the stiles and flat treads; aged warm brass hooks, rivets and wheels, softly worn, not mirror-bright."

## Window scenes (2026-12-09)
Owner's approval in chat to use Meshy for the room (2026-12-09, "Connected meshy"). Model: GPT Image 2.5 (`gpt-image-2-5-sunburst`), text-to-image (9 credits) or image-to-image (12 credits). Paintings are 2:3 (1024 x 1536); sprites are 1:1 and cut out locally by `scripts/make-window-scenes.py`.

### The nine scenes and six sprites
Shared endings, appended where the prompt says so:
- View: "Seen as a distant view through a tall window (but show no window frame, no glass, no interior, no curtains, no text, no watermark). Portrait composition: the upper half is open sky, the horizon about 58 percent of the way down. Rich painterly photorealism, like a finely detailed oil painting with natural light, soft atmospheric perspective."
- On grey (sprites): "isolated and centred on a perfectly plain flat light grey background (#d8d8d8), whole subject in frame with margin all round, no shadow on the background, no ground, no text."
- On black (space sprites): "isolated and centred on a pure black background, whole subject in frame with margin all round, no stars, no text."

| Asset | Mode | Prompt |
|---|---|---|
| countryside | i2i from countryside-src.png | Repaint this exact landscape at high resolution with crisp fine detail: the same hills, river, lake, woods and the castle on the right, in clear warm afternoon light with soft white clouds. Keep the composition and every landmark where it is. [view] |
| siege | t2i | A medieval castle under siege, seen from far across a wide valley: a grey stone castle with towers on a rocky rise, an attacking army encamped on the plain below with tents and banners of plain colours, three wooden trebuchets, siege towers, several fires burning on the walls and in the outer village with tall columns of dark smoke drifting, afternoon light. [view] |
| dragon | t2i | A walled hill town with a tall stone keep beside a mountain lake, valleys and pine-forested slopes beyond, a few rooftops in the town burning with orange flames and smoke rising, scorched marks on the walls, dramatic afternoon sky with tall clouds and plenty of open sky above the town. [view] |
| dragon-sprite | t2i | A single great dragon in flight with both wings fully spread wide and symmetrical, seen from slightly below and in front, bronze-red scales, pale belly, long tail, horned head turned slightly, fierce and majestic, detailed fantasy realism, [on grey] |
| ship-sprite | t2i | A single three-masted wooden tall ship under full white sails, seen from behind at three-quarter as it sails away, dark wooden hull with a gilded stern, small pennant flags, detailed painterly realism, waterline at the bottom edge of the hull, [on grey] |
| harbour | t2i | An old stone harbour town seen from a hillside above: a curved quay with moored tall sailing ships and fishing boats, warehouses with red tile roofs, a white lighthouse at the end of a long breakwater, the open sea stretching to a far horizon, gulls, afternoon light. [view] |
| valley | t2i | Lush green rolling hills and a deep river valley between forested mountains, a tall white waterfall plunging down a mossy cliff on the left into a pool with rising mist, the river winding away through meadows, distant blue mountain ranges, afternoon light. [view] |
| snowpeak | t2i | A majestic snow-covered mountain peak with wind-blown snow at its summit, rising above a quiet alpine valley, pine forests heavy with snow, a frozen lake, a small wooden chalet with smoke from its chimney, crisp afternoon light. [view] |
| earth-sprite | t2i | The planet Earth seen from space, the whole disc, blue oceans, white clouds, green and brown continents, a thin glowing blue atmosphere at the limb, lit from the left so the right edge falls into night, photographic realism, [on black] |
| gasgiant-sprite | t2i | A ringed gas giant planet seen from space at a slight tilt, banded amber, cream and rust clouds, broad bright rings crossing in front, lit from the left, photographic realism, [on black] |
| moonbase | t2i | The view from inside a lunar base: the grey cratered surface of the Moon with white domed habitat modules, an antenna mast, solar panel arrays, a landing pad with small lights, rover tracks in the dust, a black sky full of stars with the Earth hanging large in the upper sky. Seen as a view through a tall window (show no window frame, no interior, no text). Portrait composition with the horizon about 62 percent of the way down. Cinematic photographic realism. |
| departure | t2i | Deep space: a rich field of stars with a soft violet and teal nebula drifting across, dark and calm, no planets, no ships, no text. Portrait composition. Photographic astrophotography realism. |
| spacebattle | t2i | An epic space battle above a blue planet: two fleets of large grey capital starships facing each other at a distance, a huge battlecruiser in the middle distance firing broadside cannons, drifting wreckage, distant explosions, a colourful nebula and stars, the curve of the planet at the bottom. No small fighters, no text. Portrait composition. Cinematic concept-art realism. |
| fighter-sprite | t2i | A single small sleek space fighter craft seen from the side flying to the right, white and grey hull with red stripes, two glowing blue engines at the back, cinematic realism, [on black] |
| shuttle-sprite | t2i | A single small lunar lander shuttle seen from the side, white and silver with gold foil, four landing legs, a bright engine flame pointing down, cinematic realism, [on black] |

### The hours (image-to-image from each scene's afternoon painting)
Each prompt ends with the scene's own note (below) and: "Keep the composition exactly the same: every hill, mountain, building, ship, tree, cloud shape and the horizon stay precisely where they are, at the same size. Same painterly photorealism. No window frame, no text, no watermark."

- **Morning:** "Show this exact same scene in early morning just after dawn: soft low golden sunlight from the left, a pale pink and blue sky, thin mist lying in the valleys and over any water."
- **Sunset:** "Show this exact same scene at sunset: the sun low near the horizon, a glowing orange, rose and violet sky, long warm light and deep blue shadows."
- **Night:** "Show this exact same scene at night under a bright moon: a deep blue night sky full of stars, the moon high in the sky, cool silver moonlight on the land and water, everything darker."

- countryside: "The castle's windows glow warm at night."
- siege: "The fires on the castle walls and in the village keep burning, glowing brighter in the dark, with smoke lit orange from below."
- dragon: "The burning rooftops keep burning, glowing orange in the dark, and the town's windows glow warm."
- harbour: "At night the lighthouse lamp is lit, ship lanterns and the town's windows glow warm, reflections on the water."
- valley: "The waterfall stays where it is, its mist catching the light."
- snowpeak: "At night the chalet's windows glow warm and the snow glows pale blue under the moon."

## Gramophone, remade (2026-12-09)
- **Reference (text-to-image, GPT Image 2.5 precision-edit, 1:1):** "Product photograph of a single antique Edwardian horn gramophone, whole object centred, three-quarter view from the front right, slightly above. A square dark polished walnut cabinet with fine straight grain, carved corner pilasters and a moulded base, a brass winding crank on the right side, a black felt turntable with a shellac record on top. A large fluted tulip-shaped horn in warm aged brass with soft patina, eight gently curved petals, rising from a slender brass tone arm at the back and opening forwards and up. Crisp clean edges, every part sharp and complete, nothing cut off. Plain flat light-grey studio background, soft even light, no shadow, no text."
- **Image-to-3D texture prompt:** "Dark polished walnut cabinet with fine straight grain and a soft satin sheen, crisp carved pilasters and mouldings; warm aged brass horn, tone arm and crank with a soft patina and gentle highlights, not mirror-bright; black felt turntable and a black shellac record with a gold label; dark turned wooden crank handle."

## Book nooks (2026-12-09)
Owner's request in chat (2026-12-09) for the illustration's doorways into other worlds on the bookcase. Text-to-image, GPT Image 2.5 (`gpt-image-2-5-sunburst`), 2:3, 9 credits each, 81 in all. Worlds are prompted as a straight-on view that fills the frame; frames on a flat magenta key so they can be cut out.

- **grotto:** "Seen straight on, a tiny enchanted mossy grotto: a slender silver waterfall falls from a rocky ledge into a clear green pool, a warm glowing iron lantern hangs at the upper left, ferns, moss and small stones, golden lantern light and soft mist, deep perspective into the cave, photorealistic, rich fine detail, no people, no text, no border, the scene fills the whole image"
- **library:** "Looking straight down a long vaulted library corridor lined with tall carved wooden bookcases full of old books, warm candle sconces on the walls, a carved arched ceiling receding into the far distance, golden lamplight and a glowing doorway at the far end, polished wooden floor, deep one-point perspective, photorealistic, no people, no text, no border, the scene fills the whole image"
- **falls:** "A hidden jungle valley at dusk seen straight on: a tall white waterfall pours down mossy cliffs into a misty turquoise pool, lush ferns and hanging vines framing it, cool green and blue light with glowing mist, deep perspective, photorealistic, no people, no text, no border, the scene fills the whole image"
- **alley:** "A narrow cobbled old-town alley at night seen straight down its length, wet stones reflecting warm gas lamps, stone archways and old shopfronts receding, faint mist, a glowing window far away, deep one-point perspective, photorealistic, no people, no text, no border, the scene fills the whole image"
- **canal:** "A misty Victorian street beside a canal at dusk seen straight down its length, cast-iron street lamps glowing gold, an arched stone bridge in the distance, reflections rippling on the dark water, teal and amber light, deep perspective, photorealistic, no people, no text, no border, the scene fills the whole image"
- **garden:** "A secret walled garden seen through an ivy-covered stone arch at twilight, a glowing lantern beside a winding gravel path, roses and foxgloves, fireflies, warm light at the far end of the path, deep perspective, photorealistic, no people, no text, no border, the scene fills the whole image"
- **cloister:** "A lone cloaked traveller seen from behind standing in a moonlit gothic stone cloister, silver-blue moonlight falling through a pointed arch, mist curling over the flagstones, ivy on the columns, mysterious and calm, deep perspective, photorealistic, no text, no border, the scene fills the whole image"
- **frame-arch:** "Straight-on front view of one ornate carved dark walnut niche frame for a bookshelf: a tall upright rectangle with a round-arched opening in the middle, deeply carved acanthus leaves and beading around the arch, a carved keystone, aged gilt bead on the inner edge of the arch, perfectly symmetrical, orthographic, even soft light. The arched opening and the whole background are one flat solid magenta colour #FF00FF. No shadow, no text"
- **frame-lattice:** "Straight-on front view of one ornate dark walnut niche frame for a bookshelf: a tall upright rectangle with a round-arched opening in the middle, the wide border pierced with fine carved fretwork lattice like a Moorish screen, a thin aged gilt bead on the inner edge of the arch, perfectly symmetrical, orthographic, even soft light. The arched opening, the holes in the lattice and the whole background are one flat solid magenta colour #FF00FF. No shadow, no text"
