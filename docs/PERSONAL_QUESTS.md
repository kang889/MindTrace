# Personal Quests

The creator lives at #/quests and the journal lists saved quests. Input is transient C++ text. The worker validates 2 KiB UTF-8, 2,000 syntax nodes and depth 64, with a 2-second main-thread deadline and termination on cancellation/unmount. Each request owns a worker and releases its parser/tree. Worker failure is confined to the creator.

The matcher reads the pinned C++ AST and produces registered trial IDs, original byte/line spans and plain-language reasons. The reviewed forms are limited to these patterns.

| Family | Recognised forms |
| --- | --- |
| Loops | Simple bounded counted loops with prefix or postfix unit updates, constant `+=`/`-=` or `i = i ± k`, including descending steps and a prior same-block counter declaration. While and do-while offer control-flow practice. Simple rectangular nesting and supported counted loops with their own conditional break or continue have separate stages. |
| Recursion | Reviewable free functions with simple bases, including braced base cases and accumulator-style tail calls. Branching accepts separate stored calls followed by a combination, and a pure Fibonacci-style form warns about unspecified operand order. |
| Arrays | Fixed local `int` arrays, subscripts for reads and writes, bounded traversal and swaps through a temporary. |
| Memory | Simple local `int*` bindings, copies, reassignment and dereference operations, plus `int&` bindings and unambiguous calls to reviewed value/reference parameter shapes. |

Unsupported shapes include ambiguous overloads or scopes, range-for, unsupported loop nesting, unsequenced side effects and unsafe pointer or array forms. If a snippet mixes supported and unsupported forms, the preview shows the recognised stages and limitations. It keeps matching spans in source order and groups repeats under one trial. A quest can use up to one stage per registered trial. Each stage practises its concept separately.

The creator previews source lines only in memory. Learners confirm selected trial IDs before metadata is saved. The version-1 quest extension in mindtrace:v1 stores ordered stages, source spans, generic limitations and linked run IDs. It stores no source text or filename. Existing progress without quests reads as an empty quest list. Invalid quest entries are discarded with a damaged-data notice. Quest IDs are deduplicated and retention is bounded to 20 quests. The existing 20-report retention limit can evict quest history, which displays as unavailable.

A validated question-derived TrialRequest uses the registry's reviewed entry configuration. Exact fidelity and supplied configurations are rejected. Journey validates the stored quest/stage/trial association before launch. Replay and restarted runs link to the same stage while retaining separate run records. Report pages open the linked run explicitly. Stage completion requires a validated completed assessment report belonging to that stage. Assessment availability and concept-understanding statuses continue to come from existing code.

The client restores a stage by starting a new run. Saved reports remain readable. Quest deletion removes metadata and preserves learning reports. Clear local progress removes the shared storage record including quests.

The default Pages base is /MindTrace/. MINDTRACE_BASE changes the Vite build base. Both WASM URLs are produced by Vite, including worker asset paths. MINDTRACE_TEST_PORT lets Playwright use a separate preview port while a pilot preview is running. Root-base verification uses a separate output directory to preserve the Pages build.

Limits include conservative syntax recognition, finite authored examples/assessment pools, 20 saved reports, and local-browser persistence. The parser provides syntax observations and makes no claim about correctness, termination or original program outputs. Personal Quests V2 uses authored C++ concept practice across four worlds.

See [E65–E71 results](EVALUATION.md#four-world-expansion-and-personal-quests-v2) and [pinned provenance](LEARNING_REFERENCES.md#personal-quests-parser-references).


## Personal Quests V3

[BUILD.md §31](../BUILD.md#31-personal-quests-v3--custom-quest-engine-approved-normative-amendment) defines the supported exact-source adventure. Personal Quests still offers V2 concept practice.

| Mode | Behaviour |
| --- | --- |
| Practise concepts (V2) | Match source patterns to existing separate registered trials. |
| Play your code (V3) | Validate and interpret a bounded executable C++ fragment, then generate one continuous interactive adventure preserving actual source, values, order and combined behaviour. |

The local worker validates the whole submission and builds a bounded trace before offering exact play. A statement fragment runs in one implicit local scope. A complete program starts at `int main()` with no arguments. Declare helper functions before their first use, apart from a function’s own recursive calls. Submissions with only a helper definition can use concept practice. [Backend evaluation](EVALUATION.md#personal-quests-v3--custom-quest-engine)

**Supported forms**

- Slice A supports 32-bit signed local integers, ordinary decimal literals in range, assignments and compound arithmetic assignments, standalone increments and decrements, pure arithmetic and comparisons, short-circuit `&&` and `||`, blocks, `if/else`, bounded `for` and `while`, and local `int a[N]` with literal length 1–5. Arrays can use a brace initializer with zero fill for omitted elements or be written before their first read.
- Slice B supports direct calls to defined `int` helpers as standalone statements or whole initializers, assignment values or return expressions. Recursive helpers can store a child result in an integer before combining it. Parameters can be `int` or `int&`. Local `int*` pointers can take the address of a live local integer, copy or rebind that address, and read or write through it. Names in different invocations have distinct cell IDs.
- The interpreter rejects unsupported forms anywhere in the submission and stops on undefined or out-of-bounds execution. Examples include preprocessor directives, I/O, STL, arbitrary calls, global data in a program with `main`, array decay, pointer arithmetic, casts, null dereference, uninitialised reads, dangling access and signed overflow. Use a statement for each mutation, and save a call result to a local before using it as part of a larger expression. The display presents independent pure operands in source order.

The limit is 2 KiB of source, 2,000 AST nodes and syntax depth 64. Parsing and execution each have a 2-second deadline. Exact tracing allows 1,000 primitive operations, 100 transitions, five iterations per loop invocation, five call frames including entry, 16 live object slots including array elements, and at most 20 decisions. Remaining transitions are shown without scoring. Exceeding an execution bound makes exact play unavailable and keeps any applicable V2 suggestions.

The room shows the current source line, live state and a matching station. Wrong choices leave the state unchanged. The discovery summary can suggest fresh authored practice where it observed a reviewed skill. A three-question independent assessment uses the existing trial bank and excludes seen and overlapping examples. If a suitable practice or three eligible questions are unavailable, the UI says so.

The app keeps imported source and its trace in tab memory. There is no source-save option. Reloading or leaving the live run requires re-import. The browser saves only a bounded discovery summary, observed skill names and links to authored practice and assessment reports. Delete the summary from Personal Quests or clear all local progress from the report. Exporting a linked report includes the authored evidence and its discovery ID. Local storage and exports omit submitted source, file names, live values and traces.

Try this combined fragment:

~~~cpp
int a[3] = {2, 5, 8};
int total = 0;
for (int i = 0; i < 3; ++i) {
    if (a[i] > 4) total += a[i];
}
~~~

The trace finishes with `total = 13`.


## Personal Quests V3.1 — approved learning-experience refinement (pending)

[BUILD.md §32](../BUILD.md#32-personal-quests-v31--learning-experience-and-journal-integration-approved-normative-amendment) specifies the planned changes. The V3 syntax, safety limits, exact execution and V2 fallback documented above remain unchanged.

- **Create your adventure:** purpose-first code editor, .cpp upload, analysis, clear/cancel and concise privacy/limits. Exact and concept-practice modes remain explicitly distinguished.
- **Try an example adventure:** three verified one-click exact-source examples (Hidden Treasure: loops/arrays/conditions; Recursive Dungeon: calls/recursion; Memory Puzzle: pointers/references). Each uses the real parser, bounded interpreter and game; view/edit source via an explicit action. Validate native checkpoints and eligible fresh practice/assessment before publishing; no demo bypass or reserved pilot material.
- **Learning experience:** actual discovery evidence explains the chosen practice and links to independent assessment; do not infer a misconception from source syntax or treat correct discovery predictions as independent understanding. Report unavailable practice/assessment honestly.
- **Journal:** dedicated Personal Quests view with exact and V2 history, recorded stage progress, practice focus, relevant evidence and correct linked reports. Preserve world progress, legacy summaries, orphaned reports and source-free re-import recovery.
- **Rejection guidance (P1):** precise first reliable blocker and source line where available, distinguish unsupported syntax/invalid execution/resource limits, suggest applicable V2 or verified examples. Do not automatically rewrite submitted code or expand the supported subset.
- **Diagnostic coverage (P1):** expand only reviewed mappings with discriminating choices, compatible fresh practice and held-out independent items. Keep unsupported observations unassessed.

All source and live trace remain transient; any added summary fields must be bounded, versioned, validated and source-free, with existing retention, deletion/export/clear and old grading preserved. No new syntax or runtime libraries proposed. Record actual examples, verified coverage and limitations after implementation.
