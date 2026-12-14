# Personal Quests V2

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
