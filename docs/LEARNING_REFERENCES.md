# Adaptive learning implementation references

The tutor compares explicit game decisions with a deterministic C++ execution trace. Skill and misconception rules decide which errors are informative, and a separate planner requests a comparable practice task that can test the same rule. The feedback texts, rules, seed policy and thresholds are original MindTrace prototype choices.

| Reference consulted | Pattern applied in MindTrace |
| --- | --- |
| [OATutor architecture and content authoring](https://github.com/CAHLR/OATutor/blob/main/README.md) | OATutor maps skills to individual problem steps and authors hints separately. MindTrace associates each decision with a skill, uses explicit predicates to identify relevant steps and ranks evidence without training or a probability model. |
| [OpenDSA JSAV proficiency exercises](https://opendsa.readthedocs.io/en/latest/JSAVExercise.html) and the [JSAV exercise API](https://jsav.io/exercises/exercise/) | The model solution and gradeable steps motivate the separation of semantic commits from presentation and movement. Repair keeps the canonical step available for another attempt. |
| [PrairieLearn repository](https://github.com/PrairieLearn/PrairieLearn) and [question generation documentation](https://docs.prairielearn.com/question/server/) | Seeded parameters and derived answers make a task reproducible. MindTrace builds the C++ display, options and semantic trace from one validated configuration, then excludes known assessment signatures. |
| [Explain Trace](https://doi.org/10.3390/computers12100192), [visual program simulation](https://research.aalto.fi/en/publications/exploring-programming-misconceptions-an-analysis-of-student-mista/) and [recursion mental models](https://www.ppig.org/papers/2022-ppig-33rd-kiesler/) | Step-level control-flow, descent and return mistakes motivate contextual checks. A single wrong option supports a hypothesis only, and a fresh attempt can verify a specific rule only when all its relevant decisions are correct without assistance. |

These were design references. MindTrace uses its own TypeScript, with no code, datasets or runtime dependencies imported from the cited tutoring systems. The transfer check measures immediate application to a small held-out C++ bank. Evidence gathered here does not establish durable mastery or learning gains.
