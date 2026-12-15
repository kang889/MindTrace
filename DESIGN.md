# MindTrace design system

[BUILD.md](BUILD.md) defines the product and gameplay. This file defines the shared visual and interaction language.

## Direction

MindTrace opens with its wordmark, a short C++ learning purpose and a primary Start learning action. The action moves focus to the concept chooser. A compact ordered flow shows Discover → Practise → Assessment above the concept grid. It uses the same stage names as gameplay, the existing sign, chest and rune sprites, and quiet gold emphasis on Practise. Decorative arrows show the sequence, while short text describes each stage. At narrow widths the flow uses smaller sprites and allows descriptions to wrap. Each concept link contains its name, the world name, the registered trial count and its preview. Trial objectives live in the picker. Personal Quests follows the world grid as one full-width secondary panel. It uses the existing raised panel surface, a muted gold border and the local chest sprite. The heading, subtitle and explanation stay together, and the outlined quest link wraps beneath them on narrow screens. The desktop panel targets 90–110 px with natural height. My Learning and Audio settings are header controls. About uses a footer disclosure for the practice selection method, fallback, limitations and published documentation. Inside a world, the room takes the left side of the screen and the execution trace sits on its right. The selected line, its live values and the active props describe the same operation. The Minish Cap informs puzzle geography, Pokémon Emerald informs the four-direction grid and fixed camera, and CrossCode informs the brief physical response of a prop to an action.

After concept selection, the trial picker focuses the programming concept heading and shows the learning objective, fantasy world name, existing preview and trial links. The links name each trial and describe the operation the learner will trace. At narrow widths the preview follows the list. The picker focuses its heading on arrival and uses the shared focus ring on trial links.

## Typography

Use system UI for headings, controls and explanations. Use bundled Silkscreen for the wordmark and Adventurer’s Journal display headings. Use `ui-monospace, Consolas, monospace` for code and live values. Body and code are 14–16 px, with at least 13 px code on compact screens. Use 24–32 px world titles, 20–24 px panel titles and tabular numerals in the state inspector. Code stays selectable and has numbered lines, syntax colours and a full-width current-line highlight.

## Colour

| Role | Colour |
| --- | --- |
| Page / panel / raised panel | `#101821` / `#192530` / `#223240` |
| Text / secondary text / divider | `#F1F5F2` / `#B0C0C8` / `#40505D` |
| Keyboard focus / active line text | `#F2D58A` |
| Success / caution / error | `#8ED5AC` / `#F4D086` / `#FFB4AA` |
| Loopwood shadows, foliage, accent, path | `#294B36`, `#69884B`, `#A9BD71`, `#C5A16B` |
| Depths shadows, stone, accent, highlights | `#252039`, `#514267`, `#8870AF`, `#C2A6DF` |
| Array Ruins panel tint / accent | `#332820` / `#E8C287` |
| Memory Vault panel tint / accent | `#203340` / `#94DCD3` |

Normal text targets at least 4.5:1 contrast. The current panel body text measures 14.15:1, the muted text measures 8.32:1, and syntax colours on the highlighted line measure at least 6.84:1. Pair outcomes with a text message, active regions with an outline and label, and selected code with an explicit line marker. World accents never indicate the correct answer before a commit.

## Space and components

Base spacing is 4 px. Use 8 px for tightly related controls, 16 px inside panels, 24 px between major regions and 32–48 px for page sections. Panels use 8–12 px radii and solid surfaces. Buttons are at least 44 px tall, with a visible 2 px focus ring. Group controls around the map and trace. Under 1100 px, stack the trace and room. On narrow screens keep the objective before the room and keep actions within reach, with no page-wide horizontal overflow.

## Pixel art

Use Ninja Adventure art by Pixel-Boy and AAA. Every logical tile and character frame uses a 16×16 px grid and one fixed, three-quarter top-down perspective. Rooms are 20×12 tiles. Prefer integer display scales with nearest-neighbour sampling. All worlds use the same protagonist, step timing, labels and prop activation treatment. Loopwood uses a mossy ring of paths and gates. Recursive Depths uses carved purple stone and stepped floor markings. Array Ruins uses warm sandstone, worn paving, pottery stores and desert plants around a chest gallery. Memory Vault uses dark blue masonry, teal crystal alcoves and a carved floor inlay linking the three interaction positions. Compose each room from a floor layer, architectural edges and clustered decoration. Keep the lanes and space behind interactive labels quiet. Match collision to the masonry and large props, with inlaid floor patterns left walkable. Previews use the room artwork and the playable interaction positions. [Asset provenance](docs/ASSET_MANIFEST.md#sanctuary-room-source-tiles)

## Interaction

Start at an unscored sign. Move one tile at a time with arrows or WASD, then use E or Space beside a named prop. On-screen direction buttons and named action buttons provide equivalent controls. Clicking a distant object gives a proximity prompt. Choice objects use equal visual emphasis. Accepted steps briefly mark the object and update the code and state together. An incorrect commit pauses the room for a short reasoning check and a concrete preview. Retry moves focus back to the room at the same step. Pause, Help and Restart use accessible dialogs. Reduced motion uses immediate grid and prop transitions.

The live state shows named array indices or symbolic address cells and bindings. During the Memory Vault swap comparison, the inspector labels both callee parameters and the temporary. Those locals disappear on return. The nested-loop grid marks visited cells and shows both counters. Labels and the selected line identify the current operation.

The repair panel places the reasoning verdict above the explanation. Array Ruins and Memory Vault use a separate mini-scenario to check a suspected misconception before explaining the committed step. Learners can skip the check. The preview pairs the operation with labelled values or frames and marks the matching room prop without advancing the trace.

Show Discover → Practise → Assessment with a text label and underline for the current stage. Checkpoints use compact sections separated by rules, with the existing pixel-art world preview and final value alongside on wide screens. Discovery starts with the recorded difficulty and reason for the actual next challenge, followed by the primary action. The wording distinguishes a supported or possible difficulty, a general mistake, and use of help. It describes parallel, familiar or unavailable practice explicitly. Strengths, previous choices and what still needs checking follow. Practice keeps first-try and assisted counts side by side and gives assessment the primary action. Both checkpoint headings receive keyboard focus when opened.

The final assessment uses a plain code panel and a single keyboard-operable radio group. It shows question progress and holds all grading feedback for the report. The report groups concepts by their existing evidence status, starting with independent understanding, areas for practice and unassessed concepts. Each group has a count and keeps the actionable practice rule next to the concept. The session summary and assessment score follow. Earlier mistakes, verified repairs and remaining difficulties appear under the relevant concept, with wording that distinguishes history from the current result. Gameplay counts and expandable answer review follow, then the session actions.

Each report concept row uses: name and text status; a one-sentence definition; the current result in plain words (for example “You answered a new question about this concept correctly, without help.” or “We haven’t tested this concept enough yet.”); any open difficulty, always visible; a “What to practise:” rule with a caution-coloured label only when the status is Needs more practice; and a native “How we know” details element for secondary evidence such as earlier repairs, help used or an earlier mistake. Practice rules are reviewed C++ rules per concept and per mistake pattern, never a reconstructed past choice.

The Journal uses a compact version of the same concept note. Status headings show the number of concepts, and Not assessed explains the evidence gap once. Unresolved difficulties stay visible beside an inset practice rule. “How we know” holds the evidence for demonstrated understanding and any earlier history. The full definitions and current results remain in the Learning Report.

## Adventurer’s Guide

The first time a browser enters any room, one modal poster opens over the mounted room. It reuses the native dialog: heading focus on open, Escape and Begin Adventure both dismiss, focus returns to the room. The backdrop (`#090E159E`) is lighter than other dialogs so the room stays visible. The panel uses `#192530`, a 3 px page-coloured gap and a 1 px divider ring as a simple pixel frame, a Silkscreen gold title, and system-font body text. A goal line in the world accent, three control rows (Move, Interact, Solve) with small keycap diagrams and a highlighted-code sample, the Discover → Practise → Assessment list, and a gold-outlined first-task box follow. Begin Adventure is the single primary action in a sticky footer, so it stays reachable at 320 px and in 320 px-tall landscape while the body scrolls inside the poster. Under 420 px each control row puts its keys beside the label. Help opens the same poster with Back to room, the existing hint action when eligible, and no first-run footer.

My Learning opens the Adventurer’s Journal from world selection and reports. The world tabs use the corresponding world colours and support arrow-key navigation. Each page pairs the original room art and trial index with one set of field notes. On narrow screens, field notes open beneath the selected trial. The three concept statuses pair text with distinct pixel shapes.

Music and Sound effects are separate default-on preferences for a fresh browser. Saved mutes and zero volumes are retained. The audio manager waits for a trusted gesture when needed and keeps independent assessment silent.


## Custom Quest map — Personal Quests V3

Normative scope: [BUILD.md §31](BUILD.md#31-personal-quests-v3--custom-quest-engine-approved-normative-amendment). One reusable 20×12-tile / 320×192 RPG room for supported exact-source challenges, not a generated map per submission or a fifth curated world. Reuse existing theme tokens, 16px pixel assets, hero, RoomScene/GameHost, movement, proximity, accessible controls and audio policy. The Trace chamber reuses Memory Vault’s room texture and solid-tile mask, with a separate spawn and five compact station positions. The active station uses a distinct existing prop sprite. Non-graded steps use a single Continue prop with an equivalent button. Activate relevant stations only; preserve clear paths and avoid repeated long walks.

| Operation | Reusable interaction |
| --- | --- |
| Assignment, arithmetic, counter update | Chest / update stone |
| Loop condition, if/else | Gate with actual branch choices |
| Array access or write | Indexed chest / rune |
| Function call, recursion, return | Stack station using portal/base/return props |
| Address, binding, dereference or reference write | Memory station using labelled cells / runes |

Keep the original source panel and a shared mixed-state inspector (variables, arrays, active stack frames and symbolic bindings when applicable). The active line, before-state, labels and choices must refer to the same verified operation. Never reveal the correct answer through colour, fixed placement or premature animation; correct commit advances, incorrect commit keeps state and offers explanation/retry. Use short explicit Continue for non-graded transitions. Reuse existing revision guards, pause, guide, keyboard and touch; no duplicate semantic logic in Phaser. On small screens, put the action row just below the room and stack the code and live state beneath it. Frame names have their own row, and long variable names wrap inside two-column state groups.

In Personal Quests preview distinguish **Play your code** (validated exact trace) and **Practise concepts** (existing authored trials). Show a short supported-scope or unavailable reason, source/entry assumptions and an explicit start action; no silent fallback. If saving source or derived trace is offered, explain local persistence and require affirmative consent; otherwise offer re-import recovery. Keep Discover → Practise → Assessment and evidence-linked reports; clearly label exact discovery vs fresh authored practice and what was not assessed. Homepage, existing worlds and all 16 curated trials retain their design. See the rendered [desktop](docs/screenshots/custom-quest-desktop.png) and [mobile](docs/screenshots/custom-quest-mobile.png) gameplay. Browser emulation was checked locally. Physical-device review remains pending.


## Personal Quests V3.1 — learning experience and Journal (approved design; pending)

See [BUILD.md §32](BUILD.md#32-personal-quests-v31--learning-experience-and-journal-integration-approved-normative-amendment) for normative requirements. This is a refinement of the existing V3 game, not a redesign of the world picker or gameplay.

**Quest creator:** keep the pixel heading, familiar icon and short subtitle “Turn your C++ code into a playable adventure.” Place one raised, muted-gold Create your adventure panel first: labelled editor, upload, primary Analyse code, quiet clear/cancel, short privacy line and expandable examples/limits. Keep errors visible. Next, three compact playable example rows (Hidden Treasure, Recursive Dungeon, Memory Puzzle) with existing sprites, concept label and Play action; a secondary View code action allows inspection and editing without silent draft loss. They use the actual exact-source worker and game. Put compact history and Journal link below; no long lists before the editor. After analysis distinguish primary Play your code (validated exact trace) from secondary Practise concepts (separate authored trials), with a concrete rejection reason and fallback if unavailable.

**Adventurer's Journal:** add World Progress and Personal Quests views; retain the four world tabs and field notes inside World Progress. The quest view uses compact history entries, actual Discover → Practise → Assessment states, recorded practice focus, relevant skill evidence and one clear report link. Exact-source and concept-practice entries have distinct labels. Preserve deep links, orphaned reports and honest incomplete/unavailable/empty states. Avoid duplicated grading or progress totals. No invented sample data or source text in saved history.

**Custom discovery result:** three short sections: What to practise, Why this challenge, Your next challenge. Use actual evidence and canonical feedback names, retain counts and final-state access, and use one primary action to start the selected fresh practice. If no specific gap or no compatible practice, explain that honestly. Linked assessment and report distinguish observation, practice and independently demonstrated understanding; only eligible independent evidence supports understanding. Reuse current LearningProgress, report components and skill status language.

Keep existing tokens, type, pixel art, controls and audio. Use concise body copy, progressive disclosure, accessible headings/status announcements, visible focus, labelled keyboard-accessible tabs/actions and 320px layout without horizontal page overflow. Screenshot desktop and mobile before marking implemented; no new visual framework or art dependency.
