# Asset manifest

Paths in the second column are relative to the root of the Ninja Adventure archive from Pixel-Boy and AAA. All pack entries are CC0. See [Third-party notices](../THIRD_PARTY_NOTICES.md) for the source and licence.

| Local file | Source | Modification and use |
| --- | --- | --- |
| `common/hero.png` | `Actor/Character/NinjaBlue/SpriteSheet.png` | Cropped to the first four rows of the original sheet, 64×64. Each 16×16 row contains down, up, left and right poses. Used for the same protagonist in all four worlds. |
| `common/mark.png` | `Actor/Character/NinjaBlue/SpriteSheet.png` | The first 16×16 idle frame, used in the topic picker, objective bar and favicon. |
| `common/props.png` | `Backgrounds/Tilesets/TilesetElement.png`, `TilesetDungeon.png`, `Items/Treasure/LittleTreasureChest.png` | Nine 16×16 frames in one row. Sign, body gate, exit gate, chest, update stone, base stone, descent portal, return portal, rune. The return portal uses a violet recolour. |
| `loopwood/room.png` | `Backgrounds/Tilesets/TilesetFloor.png`, `TilesetNature.png`, `TilesetTemple.png` | Original room composition from selected 16×16 tiles and multi-tile tree sprites, with cooler green shadows and moss recolouring. 320×192. |
| `recursion/room.png` | `Backgrounds/Tilesets/Interior/TilesetInteriorFloor.png`, `Backgrounds/Tilesets/TilesetTemple.png`, `TilesetDungeon.png`, `TilesetNature.png` | Original room composition from selected 16×16 tiles. Stone portions use a purple recolour. 320×192. |
| `loopwood/preview.png`, `recursion/preview.png` | Local room art and prop atlas above | 320×192 compositions of the playable room, with props and protagonist shown in the topic picker. |
| `arrays/room.png` | [Sanctuary source tiles](#sanctuary-room-source-tiles), Array Ruins | 320×192 composition with sand, a sandstone gallery and storage alcoves. Recoloured stone, cracked paving, pottery, rubble and desert plants. One palm crop is mirrored. |
| `memory/room.png` | [Sanctuary source tiles](#sanctuary-room-source-tiles), Memory Vault | 320×192 composition with dark blue masonry, crystal alcoves, and teal inlays. Recoloured stone and crystal sprites, one mirrored crystal crop, and floor glyphs isolated from their backing tile. |
| `arrays/preview.png`, `memory/preview.png` | Corresponding local room PNG, `common/hero.png` frame 0, and `common/props.png` frame 3 (Array Ruins) or 8 (Memory Vault), zero-based | 320×192 previews composed at the live room's spawn and three interaction anchors. |
| `common/silkscreen.ttf` | Silkscreen Regular, Google Fonts distribution | Unmodified OFL font for the wordmark. |

The Personal Quests Trace chamber reuses `memory/room.png` and the existing hero and prop atlas. Its separate spawn and station anchors are defined in `src/content/maps.ts`. It uses frames 0, 1, 3, 4, 7 and 8 of `common/props.png`. No new source artwork is included.

## Sanctuary room source tiles

All sheets below are within `Backgrounds/Tilesets/` in the [CC0 Ninja Adventure asset pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by Pixel-Boy and AAA. Coordinates are zero-based (column, row) on the 16×16 sprite grid. Ranges include their end tiles. The downloaded asset archive has SHA-256 `ef3c0abcac9f3e124476a8d5ab0a525d69e59f6d2fdef5c621e8260f5c62d1eb`.

| Room | Sheet | Tiles and crops |
| --- | --- | --- |
| Array Ruins | `TilesetFloor.png` | (1,1), (7,2), (8,1–2), (9,2) |
| Array Ruins | `Interior/TilesetInteriorFloor.png` | (0–2,0–2), (0–2,12–14), (11–13,0–2), (11,4), (15–17,0–2) |
| Array Ruins | `TilesetTemple.png` | (0,0–2), (1,1–2), (3,0), (4–6,6–8), (5,10–11), (7,7), (7,10–11), (8–10,6–8), (12,11) |
| Array Ruins | `TilesetDesert.png` | (10–11,4–5), (10–11,7–8), (13,10–11) |
| Array Ruins | `TilesetNature.png` | (3,10), (4,10), (6,10), (8,10) |
| Array Ruins | `TilesetFloorDetail.png` | (0,2), (1,0), (2,2), (3–4,0) |
| Array Ruins | `TilesetElement.png` | (1,0), (2,1), (4–5,1), (4,0), (7,0), (9,2) |
| Array Ruins | `TilesetVillageAbandoned.png` | (1,3–4), (2,4), (3,3–4), (6,3) |
| Memory Vault | `Interior/TilesetInteriorFloor.png` | (0–2,12–14), (11–13,6–8), (11,10), (11–13,12–14), (12,9), (14,7), (14,11), (15–17,6–8), (16,12–13), (17,13), (18,13–14) |
| Memory Vault | `TilesetTemple.png` | (0,0–2), (1,1–2), (3,0), (4,3), (4–6,6–8), (7,7), (7,10–11), (7,14), (8–10,6–8), (12–13,11), (15,11) |
| Memory Vault | `TilesetNature.png` | (0–2,14), (7–8,16–17), (8–9,12), (16,17), (22,17) |
| Memory Vault | `TilesetFloorDetail.png` | (0,1), (1,0), (3–4,0) |

The [Ninja Adventure Godot example](https://github.com/pixel-boy/NinjaAdventure) and [Tiled layer guide](https://doc.mapeditor.org/en/stable/manual/layers/) informed the separation of terrain, decorative objects and collision. MindTrace ships the flattened pixel art and its existing grid collision data.

## Learning-Aware Audio

Runtime paths are relative to `public/assets/audio/`. Each source is licensed [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). All three selected soundtracks were obtained in full. Only the eight compressed files below ship, and the app requests them on demand.

| Local file and use | Creator and exact source | Preparation | Decoded duration and file bytes |
| --- | --- | --- | --- |
| `menu.mp3` — menu, trial picker, journal and quest creator | Yoiyami, **Yoiyami Core Theme – Deep Blue Ambient Piano**, published as `yoiyami_core_theme.wav`, served as `yoiyami_core_theme_0.wav`. [Source and CC0](https://opengameart.org/content/yoiyami-core-theme-%E2%80%93-deep-blue-ambient-piano) | 1.5 s end-to-start crossfade | 233.460 s · 3,338,009 bytes |
| `loops.mp3` — Loopwood Forest and Array Ruins | Sen, **A Dreamy Forest**, `forest_1.wav`. [Source and CC0](https://opengameart.org/content/a-dreamy-forest) | 1.5 s end-to-start crossfade | 43.312 s · 410,259 bytes |
| `recursion.mp3` — Recursive Depths and Memory Vault | Cleyton Kauffman, **Exploration Theme**, `Exploration Theme/Exploration Theme.wav` inside `exploration_theme.zip`. [Source and CC0](https://opengameart.org/content/exploration-theme) | Original loop boundaries preserved | 134.400 s · 1,411,883 bytes |
| `interact.mp3` — sign interaction | Kenney, `click_001.ogg`. [Interface Sounds](https://kenney.nl/assets/interface-sounds) | Mono MP3 | 0.097 s · 1,296 bytes |
| `correct.mp3` — accepted decision | Kenney, `confirmation_001.ogg`. [Interface Sounds](https://kenney.nl/assets/interface-sounds) | Mono MP3 | 0.290 s · 2,968 bytes |
| `corrective.mp3` — entry into corrective feedback | Kenney, `cloth2.ogg`. [RPG Audio](https://kenney.nl/assets/rpg-audio) | Mono MP3 | 0.415 s · 3,804 bytes |
| `trial.mp3` — completed trial | Kenney, `jingles_NES05.ogg`. [Music Jingles](https://kenney.nl/assets/music-jingles) | Mono MP3 | 0.906 s · 7,775 bytes |
| `quest.mp3` — completed quest | Kenney, `jingles_SAX03.ogg`. [Music Jingles](https://kenney.nl/assets/music-jingles) | Mono MP3 | 1.119 s · 9,447 bytes |

The Kenney publisher pages verify the CC0 licences. Their archive URLs returned HTTP 403 during retrieval. The exact named clip files were obtained from the pinned mirror, which records the official archive URLs and mirrors Ogg payloads. [Kenney source inventory](https://github.com/Mcamento8/open-game-sfx-index/blob/34bbe8b525b5ceff3804915ea745532af11f6055/SOURCES.md) · [Pinned mirror files](https://github.com/Mcamento8/open-game-sfx-index/tree/34bbe8b525b5ceff3804915ea745532af11f6055/audio)

The music was encoded at 44.1 kHz with FFmpeg/libmp3lame VBR quality 5 and a 3 dB reduction. The crossfade blends the last 1.5 seconds into the first 1.5 seconds with a raised-cosine envelope and preserves the adjacent sample at the wrap. Cues were encoded at 44.1 kHz mono, 64 kb/s, with a 4 dB reduction. Peak levels, decoded duration and wrap discontinuities were measured after encoding. Full human audition for vocals, perceived loudness, transients and loop seams remains pending.
