# Asset manifest

Paths in the second column are relative to the root of the Ninja Adventure archive from Pixel-Boy and AAA. All pack entries are CC0. See [Third-party notices](../THIRD_PARTY_NOTICES.md) for the source and licence.

| Local file | Source | Modification and use |
| --- | --- | --- |
| `common/hero.png` | `Actor/Character/NinjaBlue/SpriteSheet.png` | Cropped to the first four rows of the original sheet, 64×64. Each 16×16 row contains down, up, left and right poses. Used for the same protagonist in both worlds. |
| `common/mark.png` | `Actor/Character/NinjaBlue/SpriteSheet.png` | The first 16×16 idle frame, used in the topic picker, objective bar and favicon. |
| `common/props.png` | `Backgrounds/Tilesets/TilesetElement.png`, `TilesetDungeon.png`, `Items/Treasure/LittleTreasureChest.png` | Nine 16×16 frames in one row. Sign, body gate, exit gate, chest, update stone, base stone, descent portal, return portal, rune. The return portal uses a violet recolour. |
| `loopwood/room.png` | `Backgrounds/Tilesets/TilesetFloor.png`, `TilesetNature.png`, `TilesetTemple.png` | Original room composition from selected 16×16 tiles and multi-tile tree sprites, with cooler green shadows and moss recolouring. 320×192. |
| `recursion/room.png` | `Backgrounds/Tilesets/Interior/TilesetInteriorFloor.png`, `Backgrounds/Tilesets/TilesetTemple.png`, `TilesetDungeon.png`, `TilesetNature.png` | Original room composition from selected 16×16 tiles. Stone portions use a purple recolour. 320×192. |
| `loopwood/preview.png`, `recursion/preview.png` | Local room art and prop atlas above | 320×192 compositions of the playable room, with props and protagonist shown in the topic picker. |
| `audio/step.wav`, `audio/retry.wav` | `Audio/Sounds/Menu/Accept5.wav`, `Audio/Sounds/Menu/Move2.wav` | Unmodified optional step and correction cues. |
| `common/silkscreen.ttf` | Silkscreen Regular, Google Fonts distribution | Unmodified OFL font for the wordmark. |
