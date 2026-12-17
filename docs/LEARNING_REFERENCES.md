# Adaptive learning implementation references

The tutor compares explicit game decisions with a deterministic C++ execution trace. Skill and misconception rules decide which errors are informative, and a separate planner requests a comparable practice task that can test the same rule. The feedback texts, rules, seed policy and thresholds are original MindTrace prototype choices.

| Reference consulted | Pattern applied in MindTrace |
| --- | --- |
| [OATutor architecture and content authoring](https://github.com/CAHLR/OATutor/blob/main/README.md) | OATutor maps skills to individual problem steps and authors hints separately. MindTrace associates each decision with a skill, uses explicit predicates to identify relevant steps and ranks evidence without training or a probability model. |
| [OATutor default problem-selection heuristic](https://github.com/CAHLR/OATutor/blob/main/src/models/BKT/problem-select-heuristics/defaultHeuristic.js) | V2 separates ordered learner evidence from candidate selection. MindTrace prioritises supported errors, suspected errors, skill errors and help requests, then tries each target against fresh constraints. |
| [OpenDSA JSAV proficiency exercises](https://opendsa.readthedocs.io/en/latest/JSAVExercise.html) and the [JSAV exercise API](https://jsav.io/exercises/exercise/) | The model solution and gradeable steps motivate the separation of semantic commits from presentation and movement. Repair keeps the canonical step available for another attempt. |
| [ProgMiscon inventory structure](https://progmiscon.org/structure/) | MindTrace pairs incorrect reasoning with a canonical operation, observable distractors and corrective feedback. A shared answer value can make two interpretations indistinguishable, so that choice remains a general error. |
| [PrairieLearn repository](https://github.com/PrairieLearn/PrairieLearn) and [question generation documentation](https://docs.prairielearn.com/question/server/) | The product bank derives C++ snippets and keys from the same bounded parameters. At assessment start, MindTrace freezes selected question content, choice order, freshness and selection evidence. Gameplay excludes both the product bank and reserved pilot signatures. |
| [Explain Trace](https://doi.org/10.3390/computers12100192), [visual program simulation](https://research.aalto.fi/en/publications/exploring-programming-misconceptions-an-analysis-of-student-mista/) and [recursion mental models](https://www.ppig.org/papers/2022-ppig-33rd-kiesler/) | Step-level control-flow, descent and return mistakes motivate contextual checks. A single wrong option supports a hypothesis only, and a fresh attempt can verify a specific rule only when all its relevant decisions are correct without assistance. |

These were design references. MindTrace uses its own TypeScript, with no code, datasets or runtime dependencies imported from the cited tutoring systems. The transfer check measures immediate application to a small held-out C++ bank. Evidence gathered here does not establish durable mastery or learning gains.

## Concept Trial System

- Each concept registers its own entry, builder, applicable evidence, practice pool and assessment bank. The shared controller consumes the same trace contract across concepts. Blockly’s separation of a construct definition from its generator informed this boundary. [Blockly custom block overview](https://developers.google.com/blockly/guides/create-custom-blocks/overview)
- The while and do-while trials use different condition and body order, with distractors that describe the incorrect operation directly. Trial parameters generate both code and answer keys. [ProgMiscon inventory structure](https://progmiscon.org/structure/) · [Explain Trace](https://doi.org/10.3390/computers12100192) · [PrairieLearn question generation](https://docs.prairielearn.com/question/server/)
- The typed request carries source spans for possible future syntax matching. The request boundary currently accepts curated entries. [Tree-sitter C++ node definitions](https://github.com/tree-sitter/tree-sitter-cpp/blob/master/src/node-types.json) · [Tree-sitter browser bindings](https://github.com/tree-sitter/tree-sitter/tree/master/lib/binding_web)

## Recursive Depths

| Reference consulted | Pattern applied in MindTrace |
| --- | --- |
| [OpenDSA tracing recursive code](https://opendsa-server.cs.vt.edu/ODSA/Books/cnu/cpsc270/spring-2025/TR_930Siochi11Conner/html/Trace.html) and [information flow in recursive functions](https://opendsa-server.cs.vt.edu/ODSA/Books/pubbook/ODSA_Public_F24/html/BinaryTreeInfFlw.html) | The trace distinguishes the arguments passed down to each new call from the results passed back to its waiting caller. |
| [Python Tutor visualizer demo](https://pythontutor.com/visualize.html) | The highlighted source line, active stack and frame-local values are visible together. The original TypeScript trace drives each display. |
| [VisuAlgo recursion trees](https://visualgo.net/en/recursion) | Repeated Fibonacci arguments can occur on separate branches. The stack identifies each invocation and its pending destination independently. |
| [Kiesler, Mental Models of Recursion](https://www.ppig.org/papers/2022-ppig-33rd-kiesler/) | The reported Java exercises exposed difficulties with base cases and control returning after recursive calls, particularly with two calls. This informed where to give contextual feedback. The specific distractors and rules for accumulation, sequencing and stored results are MindTrace hypotheses. |
| [C++ expression sequencing](https://en.cppreference.com/w/cpp/language/eval_order) | The two branching calls are written as separate assignment statements so the first finishes before the second begins. The tail trace follows conceptual source-level calls and returns. |

MindTrace uses original TypeScript, C++ fixtures and assessment items. The native verification compiles the authored snippets locally during development. The design references and software checks provide no measurement of learning outcomes.

## Beginner-friendly feedback

- The correction names the actual choice, shows the relevant values and explains the rule while execution is paused. The learner can retry that step after the preview. [Shute, Focus on Formative Feedback](https://doi.org/10.3102/0034654307313795) · [CTAT](https://github.com/CMUCTAT/CTAT) · [OpenDSA gradeable steps](https://opendsa.readthedocs.io/en/latest/JSAVExercise.html)
- An authored presentation layer supplies concept explanations and small previews from the existing program trace. It reuses the existing prompts, plan and evidence. [OATutor hint pathways](https://github.com/CAHLR/OATutor#example-hint-pathway-file)
- Checkpoints and reports use familiar words, short paragraphs and expandable examples. They separate observed choices from possible explanations and identify where help or earlier practice contributed. [W3C clear and understandable content](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o3-clear-content/)

## Adventurer’s Journal

- A compact index leads to one trial’s field notes. The journal uses MindTrace’s own hierarchy, existing room art and original pixel status symbols. [Godot QuestJournal example](https://github.com/Marist-CMPT-GameProg/godot-examples/blob/main/systems/quest/quest/quest_journal.gd) · [OpenMW Quest Menu](https://github.com/Roschl/openmw-quest-menu)
- Written status labels identify the learner’s evidence alongside the symbols. Short definitions appear before optional details. [Learn with Kolibri](https://kolibri.readthedocs.io/en/latest/learn.html) · [W3C clear and understandable content](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o3-clear-content/)
- World tabs follow the arrow-key pattern, with Home and End moving to the first and last tab. [W3C tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)

## Personal Quests parser references

The v1 parser uses web-tree-sitter 0.27.2 (npm gitHead 3fb7be49145acfb07e33b61ed5689e2b6771b2e9) and tree-sitter-cpp 0.23.4 (npm gitHead f41e1a044c8a84ea9fa8577fdd2eab92ec96de02). Both are MIT licensed. The exact npm artifacts and integrity hashes are locked in package-lock.json. Grammar ABI 14 loaded successfully with the runtime's supported ABI range 13–15.

The installed API uses named Parser and Language exports, Parser.init with locateFile, Language.load, setLanguage, parse, childForFieldName, children/namedChildren, isMissing, ERROR nodes and delete on tree/parser. The worker imports both package WASM artifacts through Vite URL imports. ES worker output is required because the runtime contains dynamic imports. Reproduction uses npm ci, npm run build and the production preview. No grammar compilation is needed because the pinned grammar package includes tree-sitter-cpp.wasm.

The original parser fixtures were labelled with expected trial IDs independently of matcher output. Static node definitions and the grammar corpus informed the field checks, particularly function declarators, argument lists, binary operators, stored child calls and conditional control flow. JavaScript indices were converted explicitly to UTF-8 byte offsets and checked with Unicode and CRLF. These checks establish software behavior for the fixtures.

- [Pinned Web Tree-sitter API](https://github.com/tree-sitter/tree-sitter/blob/v0.27.2/lib/binding_web/README.md)
- [Pinned C++ grammar node definitions](https://github.com/tree-sitter/tree-sitter-cpp/blob/v0.23.4/src/node-types.json)
- [Pinned grammar corpus](https://github.com/tree-sitter/tree-sitter-cpp/tree/v0.23.4/test/corpus)
- [Blockly](https://github.com/google/blockly) informed the language adapter and construct boundary. Its Apache-2.0 code is used as a design reference.
- [PrairieLearn question lifecycle](https://docs.prairielearn.com/question/server/) informed reuse of reviewed parameterised content and independent grading. Its repository has AGPL, MIT and enterprise portions. The implementation uses MindTrace's existing registry and assessment code.

## Learning-Aware Audio

- Cheah, Wong, Spitzer and Coutinho reviewed 95 articles and 154 experiments. Outcomes varied by task, music and population. This informed the player-controlled mute and silence during assessments. [Systematic review](https://doi.org/10.1177/20592043221134392)
- Kiss and Linnell studied 40 students who already used background music, with their own preferred tracks and a sustained-attention task. Mind-wandering reports decreased and overall reaction time showed no significant music effect. The authors make study data available on reasonable request. [Study and data availability statement](https://doi.org/10.1007/s00426-020-01400-6)
- Souza and Barbosa reported poorer performance with lyrics on verbal memory, visual memory and reading comprehension in their experiments. This informed the instrumental shortlist. [Journal of Cognition study](https://doi.org/10.5334/joc.273)
- The natural-sound review concerns health recovery outcomes. It served as background for considering an environmental ambience fallback. [Natural sound exposure review](https://pubmed.ncbi.nlm.nih.gov/38373459/)

The studies do not establish learning or concentration benefits for the selected tracks or gain settings. The main pilot uses a fixed silent condition. The optional audio comparison in §26.5 requires its own learner data.

Howler.js 2.2.4 (MIT) supplies the single playback backend with Web Audio and an HTML5 Audio fallback. MindTrace uses `Howl` load/play/pause/stop/fade/unload and checks playback errors. TypeScript declarations are pinned to `@types/howler` 2.2.13. [Pinned library API](https://github.com/goldfire/howler.js/blob/v2.2.4/README.md) · [Soundtrack and cue provenance](ASSET_MANIFEST.md#learning-aware-audio)

## First-time Adventurer’s Guide and readable reports

These sources informed the §27 design. No code, styles or packages were copied or installed; the guide and report layout are original React/TypeScript/CSS using existing MindTrace components. None of them validates this poster, the report wording or any learning benefit.

- [Driver.js](https://github.com/kamranahmedse/driver.js) ([installation docs](https://driverjs.com/docs/installation)) and [React Joyride](https://github.com/gilbarbara/react-joyride) (both MIT) were reviewed as onboarding-overlay patterns. Both target multi-step element-highlight tours with their own stylesheet or component. §27 asks for a single poster, so MindTrace kept its existing native `Dialog` and added no dependency. Joyride's emphasis on focus trapping and keyboard navigation matched requirements already met by the native modal.
- [W3C APG modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/): for structured content, focus a static element at the top (the guide heading, `tabindex="-1"`), provide a visible closing button, close on Escape and restore focus. [WCAG H102](https://www.w3.org/WAI/WCAG22/Techniques/html/H102): `showModal()` makes the page inert and limits focus to the dialog and browser chrome. The browser test checks Tab reaches only the guide or the browser chrome.
- [Xbox Accessibility Guideline 109](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/109): players should be able to review the current objective at any time. This informed the explicit goal line, the first-task box and reopening the guide from Help.
- [W3C clear content guidance](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o3-clear-content/): short sentences, explained terms and one idea per line in the poster and report rows.
- [Education Endowment Foundation: Feedback](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/feedback): effective feedback is specific, task-focused and actionable, and should also describe what is correct. This informed concise result lines for correct work and the rule-level “What to practise” line. The toolkit summarises school studies and does not evaluate MindTrace.
- [GOV.UK Details component](https://design-system.service.gov.uk/components/details/) and [GOV.UK Frontend](https://github.com/alphagov/govuk-frontend): use details for information only some users need, never to hide what most need. Open difficulties and practice rules stay visible; earlier repairs, help and earlier mistakes go under “How we know”.

## Four-world expansion

- Algorithm Visualizer (MIT) informed labelled array cells, a selected index and the nested-loop grid. MindTrace writes its own React state inspector. [Repository](https://github.com/algorithm-visualizer/algorithm-visualizer) · [Array1DTracer](https://github.com/algorithm-visualizer/algorithm-visualizer/wiki/Array1DTracer) · [Array2DTracer](https://github.com/algorithm-visualizer/algorithm-visualizer/wiki/Array2DTracer)
- SeePlusPlus informed the separation of pointer bindings from the cells they name. Its application is MIT licensed and its Valgrind derivative is GPL licensed. MindTrace uses original renderers and bounded traces. [SeePlusPlus](https://github.com/knazir/SeePlusPlus)
- Personal Quests V2 uses the pinned versions above. The installed grammar's `node-types.json` and sample WASM parse trees informed the matcher checks for nested statements, subscripts, updates, pointer and reference declarators, and calls. [Tree-sitter](https://github.com/tree-sitter/tree-sitter) · [C++ grammar](https://github.com/tree-sitter/tree-sitter-cpp/tree/v0.23.4)
- The new rooms reuse the project's Phaser 3 scene and the CC0 Ninja Adventure art from Pixel-Boy and AAA. The new compositions and existing music are recorded in the asset manifest. [Phaser examples](https://github.com/phaserjs/examples) · [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) · [Asset manifest](ASSET_MANIFEST.md)
- ACM CS2023 informed the introductory scope. The C++ language references informed array bounds, pointer binding and dereference, reference assignment, loop exits, and the wording around pure recursive operands. Native C++17 fixtures check defined states and side effects on reviewed examples. [ACM CS2023](https://csed.acm.org/sdf-cs-core/) · [Arrays](https://en.cppreference.com/w/cpp/language/array) · [Pointers](https://en.cppreference.com/w/cpp/language/pointer) · [References](https://en.cppreference.com/w/cpp/language/reference) · [Break](https://en.cppreference.com/w/cpp/language/break) · [Continue](https://en.cppreference.com/w/cpp/language/continue) · [Evaluation order](https://en.cppreference.com/w/cpp/language/eval_order)

## Scalable question families

- PrairieLearn’s parameterised variants informed the separation of parameter generation, execution or answer derivation, and the frozen grading manifest. MindTrace implements these steps with local TypeScript. [PrairieLearn source](https://github.com/PrairieLearn/PrairieLearn) · [Generation](https://docs.prairielearn.com/question/server/) · [Question overview](https://docs.prairielearn.com/question/overview/)
- CTAT’s example-tracing tutorial informed modelling distinct incorrect paths. MindTrace maps each contextual response explicitly to evidence that supports, refutes, or leaves the original hypothesis unresolved. [CTAT](https://github.com/CMUCTAT/CTAT) · [Example-tracing tutorial](https://cdn.ctat.cs.cmu.edu/CMUCTAT/CTAT/docs/tutorial-example-tracing.html)
- fast-check’s seeded configuration informed reproducible invariant sweeps. The checks use the existing RNG, Vitest and trusted native C++17 oracle. [fast-check](https://github.com/dubzzz/fast-check) · [Seeded configuration](https://fast-check.dev/docs/configuration/)
- The cited projects supplied design patterns. The implementation adds no third-party code or package. Test outcomes establish behaviour on reviewed fixtures. Learner outcomes require the separate §16 pilot.

## Educational positioning and judge-ready UX

- CodeCombat is a precedent for a game that teaches programming. MindTrace’s own art and interactions frame a C++ trace and a separate assessment. [CodeCombat](https://github.com/codecombat/codecombat)
- Exercism’s topic navigation informed leading with programming concepts. Python Tutor informed keeping execution and the live state visible while learning. [Exercism C++ track](https://exercism.org/tracks/cpp/concepts) · [Python Tutor](https://pythontutor.com/)
- Nielsen Norman Group informed stating the product’s purpose early and providing a clear action to reach its core content. [Homepage design principles](https://www.nngroup.com/articles/homepage-design-principles/)
- W3C WAI guidance informed descriptive headings and links, visible keyboard focus, accessible audio controls, and contrast checks for changed surfaces. [Designing for accessibility](https://www.w3.org/WAI/tips/designing/) · [Writing for accessibility](https://www.w3.org/WAI/tips/writing/) · [WCAG 2.1](https://www.w3.org/TR/WCAG21/)
- These are design precedents. The automated checks and pending formative and learner evaluations are recorded separately. [Evaluation](EVALUATION.md#educational-positioning-and-judge-ready-ux)
- For the compact homepage, USWDS informed the connected stages, and Lucide informed consistent symbol sizing. MindTrace uses the existing local RPG sprites and an explanatory ordered list. [USWDS step indicator](https://designsystem.digital.gov/components/step-indicator/) · [Lucide](https://github.com/lucide-icons/lucide)
- NN/g and W3C cognitive accessibility guidance informed the short stage phrases and grouping around the main learning action. The About disclosure holds methodology, fallback cases and references. [How users read on the web](https://www.nngroup.com/articles/how-users-read-on-the-web/) · [W3C guidance](https://www.w3.org/TR/coga-usable/design_guide.html) · [Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
- For the Personal Quests panel, Primer informed the clear visual priority between actions, USWDS card guidance informed the grouping of related copy and a single link, and GOV.UK informed keeping the existing outlined action secondary to Start learning. The panel is a standalone section with MindTrace’s existing tokens and chest sprite. [Primer React](https://github.com/primer/react) · [USWDS Card](https://designsystem.digital.gov/components/card/) · [GOV.UK Button](https://design-system.service.gov.uk/components/button/)


## Custom Quest Engine / Personal Quests V3

The Custom Quest Engine uses the previously pinned Tree-sitter stack and the existing Phaser room infrastructure. The references document engineering and teaching choices. [BUILD.md §31](../BUILD.md#31-personal-quests-v3--custom-quest-engine-approved-normative-amendment)

| Source | Use and boundary |
| --- | --- |
| [JSCPP](https://github.com/felixhao28/JSCPP) | MIT-licensed version 2.0.9 was investigated and rejected. It matched four trusted program return values but rejected an `int&` parameter, exposed a caller local in its flat debugger variable view and required Node compatibility shims for browser bundling. [Feasibility results](EVALUATION.md#personal-quests-v3--custom-quest-engine) |
| [Tree-sitter](https://github.com/tree-sitter/tree-sitter), [pinned C++ grammar](https://github.com/tree-sitter/tree-sitter-cpp/tree/v0.23.4), [Web binding](https://github.com/tree-sitter/tree-sitter/tree/master/lib/binding_web) | Reuses the C++ grammar and web-tree-sitter 0.27.2. A typed lowering pass restricts executable syntax, and MindTrace’s interpreter checks values, lifetimes and resource bounds. Independent C++17 fixtures verify checkpoints. |
| [Phaser 3.90 Tilemap API](https://phaser.io/oss/docs/api-documentation/3.90.0/class/tilemaps-tilemap), [Tiled](https://github.com/mapeditor/tiled) | Reusable map/object and collision design; extend the actual RoomSpec/RoomBridge and existing Phaser implementation. Tiled is reference/design-time only, no new runtime dependency required. |
| [Python Tutor C/C++ visualizer](https://pythontutor.com/articles/c-cpp-visualizer.html), [C++ backend](https://github.com/JuezUN/opt-cpp-backend) | Reference for source-linked state, stack and memory visualisation. Do not adopt server/Valgrind infrastructure for static deployment. |
| [PRIMM](https://computingeducationresearch.org/projects/primm/), [OpenDSA JSAV exercises](https://opendsa.readthedocs.io/en/latest/JSAVExercise.html) | Predict/investigate code, separate model state from learner decisions; feedback, reviewed misconception evidence and independent practice remain MindTrace-specific. |
| [MDN Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) | Existing cancellable worker approach with host-enforced resource limits; not a standalone security sandbox. |

Runtime dependencies and asset licences were unchanged. Learner evaluation is pending.

## Personal Quests V3.1

| Reference | Implementation decision |
| --- | --- |
| [OATutor source](https://github.com/CAHLR/OATutor/tree/main/src) | Treat a response and its skill association as evidence for selecting practice. Use the existing MindTrace diagnosis and ranked variant selection. |
| [Exercism website](https://github.com/exercism/website) | Give the learner a compact record of progression and a relevant next action. |
| [OpenDSA JSAV proficiency exercises](https://opendsa.readthedocs.io/en/latest/JSAVExercise.html) | Use the validated program state as the source of a correct choice. Keep retry and independent assessment separate. |
| [GOV.UK task list source](https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/components/task-list/template.njk) | Pair each stage with its own explicit status. Present missing history and unavailable practice distinctly. |
| [GOV.UK error message](https://design-system.service.gov.uk/components/error-message/) · [Details](https://design-system.service.gov.uk/components/details/) | Place the first reliable error near the relevant action and explain a next step. Keep secondary evidence and explanation in native disclosures. |
| [PRIMM](https://computingeducationresearch.org/projects/primm/) | Let learners predict a trace outcome, inspect the resulting state, and use evidence from an authored challenge and independent assessment separately. |

The rollout uses MindTrace’s existing controls, CSS, tiles and evidence contracts. These references informed implementation patterns. Formative and learner evaluation remain pending.

## Current Mission banner

Design references used for the local P0 implementation (17 December 2026). Formative usability validation is pending.

| Reference | Design decision |
| --- | --- |
| [Game Accessibility Guidelines — reminders of current objectives](https://gameaccessibilityguidelines.com/indicate-allow-reminder-of-current-objectives-during-gameplay/) and [Xbox Accessibility Guideline 109 — Objective clarity](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/109) | Retain a clear current objective and real progress throughout gameplay; make it easy to recover orientation without unnecessary memory demands. |
| [Schneider et al. (2018), A meta-analysis of how signaling affects learning with media](https://doi.org/10.1016/j.edurev.2017.11.001) | The synthesis of 103 studies (12,201 participants) supports signaling relevant instructional information. Direct attention to the task, never disclose the gradeable response. This is general multimedia-learning research, not a measurement of MindTrace. |
| [NN/g — 5 principles of visual design](https://www.nngroup.com/articles/principles-visual-design/) | Use size, contrast and grouping to make the instruction prominent before secondary progress. |
| [Driver.js](https://github.com/kamranahmedse/driver.js) (MIT; [project site](https://driverjs.com/)) | Reference the attention/highlight pattern, but avoid blocking overlays, new popovers and an added dependency for recurring gameplay. |
| [Phaser Tweens](https://phaser.io/oss/docs/phaser/concepts/tweens) and [W3C C39 reduced motion](https://www.w3.org/WAI/WCAG22/Techniques/css/C39) | Bound the transition to the new mission event; use lightweight CSS in the existing React objective UI, disable movement for reduced-motion preferences and preserve static guidance. |

MindTrace uses its existing sprite and palette and a DOM-only CSS outline fade. The banner keeps the current task and progress available in document order, with reduced motion controlled by the browser preference. The proposed formative target still awaits learner evidence. [Local verification](EVALUATION.md#current-mission-banner)
