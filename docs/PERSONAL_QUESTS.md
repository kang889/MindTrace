# Personal Quests v1

The creator lives at #/quests and the journal lists saved quests. Input is transient C++ text. The worker validates 2 KiB UTF-8, 2,000 syntax nodes and depth 64, with a 2-second main-thread deadline and termination on cancellation/unmount. Each request owns a worker and releases its parser/tree. Worker failure is confined to the creator.

The matcher reads the pinned C++ AST and produces registered trial IDs, original byte/line spans and plain-language reasons. Matching is deliberately limited to simple counted loops and free-function recursion. Tail calls require accumulator-style arguments. Branching requires separate statements with distinct result slots and a final combination. Overloads, shadowing, conditional/unsequenced child calls and unsupported constructs receive no recursion allocation. While/do-while allocation offers control-flow practice and identifies differing body semantics.

The creator previews source lines only in memory. Learners confirm selected trial IDs before metadata is saved. The version-1 quest extension in mindtrace:v1 stores ordered stages, source spans, generic limitations and linked run IDs. It stores no source text or filename. Existing progress without quests reads as an empty quest list. Invalid quest entries are discarded with a damaged-data notice. Quest IDs are deduplicated and retention is bounded to 20 quests. The existing 20-report retention limit can evict quest history, which displays as unavailable.

A validated question-derived TrialRequest uses the registry's reviewed entry configuration. Exact fidelity and supplied configurations are rejected. Journey validates the stored quest/stage/trial association before launch. Replay and restarted runs link to the same stage while retaining separate run records. Report pages open the linked run explicitly. Stage completion requires a validated completed assessment report belonging to that stage. Assessment availability and concept-understanding statuses continue to come from existing code.

The client restores a stage by starting a new run. Saved reports remain readable. Quest deletion removes metadata and preserves learning reports. Clear local progress removes the shared storage record including quests.

The default Pages base is /MindTrace/. MINDTRACE_BASE changes the Vite build base. Both WASM URLs are produced by Vite, including worker asset paths. MINDTRACE_TEST_PORT lets Playwright use a separate preview port while a pilot preview is running. Root-base verification uses a separate output directory to preserve the Pages build.

Limits include conservative syntax recognition, finite authored examples/assessment pools, 20 saved reports, and local-browser persistence. The parser provides syntax observations and makes no claim about correctness, termination or original program outputs. The v1 implementation supports C++ concept practice.

See E43–E45 results in EVALUATION.md and pinned provenance in LEARNING_REFERENCES.md.
