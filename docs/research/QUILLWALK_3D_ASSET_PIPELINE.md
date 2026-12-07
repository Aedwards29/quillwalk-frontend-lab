# Quillwalk 3D Asset Pipeline

## 1. Approaches compared

| | A. Traditional meshes | B. AI spatial worlds (splats) | C. Hybrid (recommended) |
|---|---|---|---|
| Quality for a seated view | High with baked light | High for static views, soft detail | High |
| Interactivity (pull a book, open a panel) | Native | Poor: objects are fused into the splat | Native for hero objects |
| Time of day and weather | Lightmap sets plus light rigs | Hard: lighting is baked into the splat | Swap lightmaps and window panoramas |
| Mobile | Good with KTX2 and Meshopt | Heavy: millions of splats | Good |
| Customisation later (trophies, furniture) | Native | Poor | Native, through manifest anchors |
| Rights | Clear (CC0 or own work) | Provider terms vary. HY-World excluded in the UK and EU. | Clear |
| Vendor risk | None | **World Labs World API ends 8 January 2027** [V, docs.worldlabs.ai/api/pricing] | Low |

**[R] Choose C.** It suits a seated camera with small look-around limits. Splats can be revisited for premium background rooms after the MVP, using Spark (MIT) with a self-hosted `.spz` file.

## 2. Pipeline for the Timeless Reading Nook

1. **Reference.** Start from the owner's five concepts, which are **missing, so please upload them**. Paint one composite "Nook" key art in the 70/20/10 mix: old-world reading room, then historical and fantasy, then subtle sci-fi. Generate 3 to 4 consistent views: seated front, shelf, mantel and window.
2. **Blockout.** Block out in Blender 4.x. Fix the seated camera at about 1.15 m eye height, and set a 50° FOV on desktop and 60° on portrait mobile.
3. **Room shell and furniture:**
   - Model in Blender, kitbashed from CC0 sources (Poly Haven models and textures, AmbientCG materials, Kenney and Quaternius for props).
   - AI image-to-3D tools (Meshy, Tripo, Hunyuan3D) are only for small props, after a terms check. Hunyuan3D carries the same territory concern as HY-World.
4. **Hero interactive objects as separate GLBs:** the bookshelf (with instanced book slots), desk, mantel (with trophy anchors), window frame and glass, gramophone, clock, fireplace, armchair arms and lamp.
5. **Books.** Books are procedural, from genre tokens, using adapted Casebound geometry. No book textures are baked into the room.
6. **Lighting:**
   - Bake lightmaps for four times of day (morning, afternoon, sunset, night) at 1K mobile and 2K desktop.
   - Add dynamic lights only for the lamp and fire flicker. The flicker can be turned off.
7. **Window exterior.** Use a 2.5D painted panorama per time of day, plus a glass shader for rain droplets and streaks, snow particles limited to the window frustum, and lightning as an exterior brightness pulse (off by default).
8. **Export.** Export glTF 2.0 GLB, then run `gltf-transform optimize` with Meshopt geometry, KTX2 textures (UASTC for normals, ETC1S for albedo), and deduplication and pruning.
9. **Budgets:**
   - Desktop: room ≤ 8 MB, ≤ 150k triangles, ≤ 60 draw calls.
   - Mobile: ≤ 3 MB, ≤ 60k triangles, ≤ 35 draw calls.
10. **Fallbacks.** Provide static AVIF and WebP renders of each camera pose for the no-WebGL room and the loading screen.
11. **Test.** Test in Playwright at the six viewports. GPU frame timing comes from Chrome DevTools traces. Physical-device testing happens only if the owner provides devices.

## 3. Room manifest (sketch)

```json
{
  "id": "timeless-nook",
  "displayName": "The Timeless Reading Nook",
  "assets": { "desktop": "nook.desktop.glb", "mobile": "nook.mobile.glb", "fallback": "nook-seated.avif" },
  "camera": { "seated": { "pos": [0,1.15,0], "target": [0,1.1,-2], "fov": 50 },
              "limits": { "yaw": [-35,35], "pitch": [-10,15] } },
  "hotspots": [
    { "id": "bookshelf", "label": "Bookshelf", "description": "Tall oak shelves of literary worlds",
      "node": "Shelf_Main", "pose": "shelf", "action": "open:shelf" },
    { "id": "mantel", "label": "Mantelpiece", "description": "Heirlooms; achievements coming soon",
      "node": "Mantel", "pose": "mantel", "action": "open:achievements-preview",
      "anchors": ["trophy_01","trophy_02","trophy_03"] }
  ],
  "lighting": ["morning","afternoon","sunset","night"],
  "weather": ["clear","cloudy","rain","snow","storm"],
  "audio": { "ambience": "nook-room.ogg", "fire": "fire-crackle.ogg" }
}
```

## 4. Provenance

Every asset gets a row in `ASSET_PROVENANCE.md` with these fields: file, source URL, author, licence, date, modifications, and whether AI was involved (tool, plan, terms URL).

## 5. Estimated external costs (prototype)

| Item | Cost |
|---|---|
| Blender, Poly Haven, AmbientCG, Kenney, Quaternius | £0 |
| Optional AI prop generation (Meshy or Tripo entry tiers) | About £0 to £20 per month for one month **[A, verify current pricing before approval]** |
| Optional concept or key-art generation | Use the owner's existing tools |
| World Labs Marble | **Not recommended.** The World API is ending, and credit purchases end on 8 December 2026. |
| Vercel | £0 on the existing plan with preview protection **[Q, confirm plan]** |
