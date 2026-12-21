# CramOS data format

Authored-content contract v1.0.0. The five authored-content schemas and build-time validator are implemented; private guest attempt storage and generated practice are implemented. This document is the contract authority; [requirements](REQUIREMENTS.md) define the user behavior and [architecture](ARCHITECTURE.md) defines boundaries. Authored JSON and private learner records are separate stores. All five examples below are materialized in `content/` and checked for exact agreement with this document; they are not actual curriculum content.

## Conventions and relationships

- UTF-8 JSON, no comments or trailing commas. Every document requires `formatVersion: "1.0.0"`, a discriminating `kind`, stable `id`, positive integer `revision`, and nonempty `title`.
- IDs match `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$`. IDs are case-sensitive, never derived from display order, and never reused for different content. Content document, topic and question IDs are globally unique. Section/block IDs are unique within a reviewer; choice/blank/slot IDs within their question. Source IDs are unique within their document. Year numbers are the built-in enum 1, 2, 3, not document references.
- Required fields are listed explicitly below; all other listed fields are optional. Reject unknown fields (`additionalProperties: false` at every object), duplicate JSON keys, unknown types and unsupported enum values. Trim neither IDs nor author text silently. Arrays identified as sets reject duplicates.
- Strings called nonempty must have at least one non-whitespace character. Integers must be safe JSON integers. Timestamps use UTC RFC 3339. Relative URLs are root-relative content paths; no traversal, `javascript:` or data URLs. External source URLs must be HTTPS.
- Subject owns topics; reviewer/bank/definition references one subject. Every referenced topic belongs to that subject. A question belongs to exactly one bank; definitions and reviewer self-checks reference globally unique question IDs. No cross-subject graded sets in MVP. Questions may be shared among many definitions.
- `revision` increments whenever a document changes; answer/scoring changes also increment the bank revision. Published attempt snapshots retain their original revisions. Format version describes structure, not content updates.

## Common optional fields

| Field | Type / default / constraint |
| --- | --- |
| `description` | string, default empty; plain text |
| `tags` | unique nonempty strings, default []; exact case-sensitive matching |
| `sources` | array of Source, default []; IDs unique in the document |
| `sourceIds` | array of IDs referencing that document's sources, default []; available on blocks/questions |
| `media` | array of Media, default []; allowed on reviewer blocks and questions |

Source requires `id`, `title`, `attribution`, `license` (nonempty strings), and `permission` enum `original`, `licensed`, `public-domain`, `permission-granted`. Optional `url` (HTTPS) and `locator` (page/slide/section citation). `sourceIds` resolve locally; no fake institutional provenance. Authoring tools must expose attribution and license for public presentation as appropriate. Source examples use original project fixture material.

Media requires `id`, `type` (`image` in v1), `src` (root-relative `/content/media/...`), `alt` (string), `decorative` (boolean), `sourceId` (local source reference), `width` and `height` (positive integers). Optional `caption` string. Nondecorative images need meaningful nonempty alt; decorative images require `alt: ""`. No audio/video in MVP. All referenced files must exist; license provenance is mandatory. The reviewer fixture now uses the original `content/media/sample-routine.svg`; its revision is 2. The build copies that image to the generated output, and the reader resolves it under the application base.

Supported rich text is a restricted Markdown string: paragraphs, h2–h4 headings, lists, emphasis, strong, inline/fenced code and HTTPS links. Top-level h1 belongs to the page. Disable raw HTML, embedded media syntax and executable URLs; render via an allowlisted sanitizer. Media use the structured field above. Math/LaTeX and arbitrary embeds are future additions. Plain text fields never interpret Markdown.

The implemented reader sanitizes by converting allowlisted tokens directly to escaped Preact nodes; it never inserts authored HTML strings. Unsupported passages show an unavailable-format message while other blocks remain readable. Links open HTTPS destinations in a new tab with `noopener noreferrer` and an accessible notice. Fenced code stays literal text. Body heading levels are normalized below the surrounding section/block heading without upward jumps into the desktop outline; levels deeper than h6 use `role="heading"` with `aria-level`. Marked's HTML output is not used.

## Subject

Required: common header, `kind: "subject"`, `yearLevels` (nonempty unique array of 1/2/3), `topics` (nonempty array of Topic). Optional common `description`, `tags`, and `courseCode` (2–8 uppercase ASCII letters followed by four digits, for example `GED0001`). The course code appears on the library cover and in the searchable OPAC table. The subject ID remains the navigation and reference key. Topic requires `id`, `title`; optional `description` (empty default). Subject membership derives from each content document's `subjectId`. The library uses manifest reviewer titles for previews and counts the reviewers for each OPAC row. Built-in icons are chosen by content type, including the cover-art placeholder.

```json
{
  "formatVersion": "1.0.0",
  "kind": "subject",
  "id": "sample-study-skills",
  "revision": 2,
  "title": "Sample subject — content TBA",
  "courseCode": "GED0000",
  "description": "Fictional fixture, not an approved curriculum subject.",
  "yearLevels": [1, 2, 3],
  "tags": ["sample"],
  "topics": [
    {"id": "sample-recall", "title": "Retrieval"},
    {"id": "sample-planning", "title": "Planning"}
  ]
}
```

## Reviewer

Required: common header, `kind: "reviewer"`, `subjectId`, `topicIds` (nonempty set), `sections` (nonempty array). Optional `description`, `tags`, `sources`. Section requires `id`, `heading`, `blocks` (nonempty array); optional `selfCheckQuestionIds` (unique IDs, default []). A self-check references an existing same-subject bank question and uses its sources/scoring rules for feedback without aggregate grades.

Block requires `id`, `type` (`text`, `example`, `summary`), `body` (nonempty restricted Markdown). Optional `heading`, `sourceIds`, `media`. Heading hierarchy comes from reviewer title → section heading → block heading. Do not duplicate heading strings in `body` to create conflicting outlines. Section order is array order. Summary/example use the same text renderer plus semantic styling.

```json
{
  "formatVersion": "1.0.0",
  "kind": "reviewer",
  "id": "sample-reviewer",
  "revision": 2,
  "title": "A small study routine",
  "subjectId": "sample-study-skills",
  "topicIds": [
    "sample-recall",
    "sample-planning"
  ],
  "sources": [
    {
      "id": "sample-reviewer-source",
      "title": "CramOS sample routine",
      "attribution": "CramOS planning fixture",
      "license": "Project-original example; release license pending",
      "permission": "original"
    }
  ],
  "sections": [
    {
      "id": "routine-read",
      "heading": "Read, close, recall",
      "blocks": [
        {
          "id": "recall-intro",
          "type": "text",
          "body": "In this sample routine, read one section, close it, and recall its main idea.",
          "sourceIds": [
            "sample-reviewer-source"
          ]
        },
        {
          "id": "recall-example",
          "type": "example",
          "heading": "Try a prompt",
          "body": "Write one sentence answering: **What was the main idea?**",
          "sourceIds": [
            "sample-reviewer-source"
          ]
        }
      ],
      "selfCheckQuestionIds": [
        "sample-q-recall"
      ]
    },
    {
      "id": "routine-plan",
      "heading": "Plan a return visit",
      "blocks": [
        {
          "id": "plan-example",
          "type": "example",
          "body": "The example return visit is on Tuesday.",
          "sourceIds": [
            "sample-reviewer-source"
          ]
        },
        {
          "id": "plan-summary",
          "type": "summary",
          "body": "The sample sequence is **read → recall → revisit**. Tools used here are a notebook and a calendar.",
          "sourceIds": [
            "sample-reviewer-source"
          ],
          "media": [
            {
              "id": "sample-routine-diagram",
              "type": "image",
              "src": "/content/media/sample-routine.svg",
              "alt": "Read one section, recall its main idea, then revisit it on Tuesday.",
              "decorative": false,
              "sourceId": "sample-reviewer-source",
              "width": 720,
              "height": 180,
              "caption": "The sample routine at a glance. Original CramOS illustration."
            }
          ]
        }
      ],
      "selfCheckQuestionIds": [
        "sample-q-tools",
        "sample-q-day",
        "sample-q-sequence"
      ]
    }
  ]
}
```

## Shared question bank and scoring

Bank requires common header, `kind: "question-bank"`, `subjectId`, `sources`, `questions` (nonempty array); optional `description`, `tags`. Each question requires `id`, `type`, `topicIds` (nonempty set), `difficulty` (`easy`, `medium`, `hard`), `prompt` (restricted Markdown), `points` (positive integer), `explanation` (nonempty restricted Markdown), `sourceIds` (nonempty local source references), and the type-specific fields below. Optional `tags` (default []), `media` (default []). Questions have no independent title or revision; their containing bank supplies revision.

| `type` | Required additional fields | Correct response and exact scoring |
| --- | --- | --- |
| `single-choice` | `choices`: at least 2 `{id,text}`; `correctChoiceId` | Response is one choice ID; correct iff exact ID match |
| `multi-choice` | `choices`: at least 2 `{id,text}`; `correctChoiceIds`: nonempty unique subset of choice IDs | Response is a set of IDs; exact equality, no omitted/extra choice |
| `fill-blanks` | `blanks`: nonempty array `{id,label,acceptedAnswers,normalization}` | Response maps each blank ID to a string; all blanks must match one accepted answer after normalization |
| `dropdown` | `slots`: nonempty array `{id,label,options,correctOptionId}`; options are at least 2 `{id,text}` | Response maps each slot ID to an option ID; all slots must be correct |

`text` in choices/options is nonempty plain text. No positional answer IDs or “all of the above”/“option B” references that break on shuffle. `normalization` requires `trim` and `caseSensitive` booleans; no defaults. Apply Unicode NFC first to both accepted and submitted strings, then optional outer whitespace trim, then `toLowerCase()` when case-insensitive. Preserve internal spaces, punctuation and accents. No regex, fuzzy grading or numeric tolerances in v1. `acceptedAnswers` is a nonempty set of nonempty strings that remain nonempty and unique after normalization. Blank inputs follow array order, labeled beneath the prompt; no implicit template placeholders. Slots likewise follow array order. Dropdown options retain authored order in MVP; choice shuffling affects single/multi only.

A fully correct question earns `points`; any incomplete, unanswered or wrong response earns zero. Unknown response IDs are invalid, not alternative answers. Empty multi-choice set or empty response map is unanswered. A partially filled map is incomplete and scores zero. Total percentage = earned points / available points × 100; display one decimal, compare unrounded against `passingPercent`. No negative marks or partial credit. Submission snapshots both responses and scoring output so future content edits do not rewrite history.

```json
{
  "formatVersion": "1.0.0",
  "kind": "question-bank",
  "id": "sample-bank",
  "revision": 1,
  "title": "Sample routine questions",
  "subjectId": "sample-study-skills",
  "sources": [
    {"id": "sample-bank-source", "title": "CramOS sample routine", "attribution": "CramOS planning fixture", "license": "Project-original example; release license pending", "permission": "original", "locator": "Reviewer: A small study routine"}
  ],
  "questions": [
    {
      "id": "sample-q-recall",
      "type": "single-choice",
      "topicIds": ["sample-recall"],
      "difficulty": "easy",
      "tags": ["sample"],
      "prompt": "What follows reading and closing a section in the sample routine?",
      "choices": [{"id": "recall", "text": "Recall its main idea"}, {"id": "discard", "text": "Discard all notes"}],
      "correctChoiceId": "recall",
      "points": 1,
      "explanation": "The sample routine asks you to recall the main idea after closing the section.",
      "sourceIds": ["sample-bank-source"]
    },
    {
      "id": "sample-q-tools",
      "type": "multi-choice",
      "topicIds": ["sample-planning"],
      "difficulty": "medium",
      "tags": ["sample"],
      "prompt": "Select both tools named in the sample routine.",
      "choices": [{"id": "notebook", "text": "Notebook"}, {"id": "calendar", "text": "Calendar"}, {"id": "compass", "text": "Compass"}],
      "correctChoiceIds": ["notebook", "calendar"],
      "points": 1,
      "explanation": "The summary names a notebook and a calendar. Both are needed for credit.",
      "sourceIds": ["sample-bank-source"]
    },
    {
      "id": "sample-q-day",
      "type": "fill-blanks",
      "topicIds": ["sample-planning"],
      "difficulty": "easy",
      "tags": ["sample"],
      "prompt": "Name the day of the return visit in the example.",
      "blanks": [{"id": "return-day", "label": "Return visit day", "acceptedAnswers": ["Tuesday"], "normalization": {"trim": true, "caseSensitive": false}}],
      "points": 1,
      "explanation": "Tuesday is the return day in the example. Capitalization and surrounding whitespace do not matter here.",
      "sourceIds": ["sample-bank-source"]
    },
    {
      "id": "sample-q-sequence",
      "type": "dropdown",
      "topicIds": ["sample-recall"],
      "difficulty": "medium",
      "tags": ["sample"],
      "prompt": "Complete the sample sequence: read, then choose the next step.",
      "slots": [{"id": "next-step", "label": "Step after reading", "options": [{"id": "recall-step", "text": "Recall"}, {"id": "finish-step", "text": "Finish forever"}], "correctOptionId": "recall-step"}],
      "points": 1,
      "explanation": "The sequence is read, recall, revisit.",
      "sourceIds": ["sample-bank-source"]
    }
  ]
}
```

## Assessment and practice exam definitions

Required: common header, `kind` (`assessment` or `practice-exam`), `subjectId`, `selection`, `settings`. Optional `description`, `tags`. Display mode derives from `kind`, never a marketing title. Both use the same engine. A published definition has exactly one selection variant:

| Variant | Fields and constraints |
| --- | --- |
| Fixed | `strategy: "fixed"`, `questionIds` (1–200 unique same-subject IDs). Only for assessment. No bank/filter/count fields |
| Generated | `strategy: "generated"`, `bankIds` (nonempty unique same-subject references), `filters`, `count`. Only for practice exam |

`filters` requires arrays `topicIds`, `difficulties`, `questionTypes`, `tags`; each is a unique set with empty meaning any. Difficulties/types use enums above. Include candidate if it matches at least one topic, at least one difficulty, at least one type and **all** listed tags. Empty dimensions impose no restriction. UI may narrow within the definition's eligible set, never broaden beyond authored nonempty filters. These rules are implemented in the shared pure practice predicate used by author validation and the runtime engine. Deduplicate candidates by ID before sampling. Unused/unknown filters produce an author validation error instead of disappearing silently.

`count` requires `min`, `max`, `default` integers with 1 ≤ min ≤ default ≤ max ≤ 50. At setup suggested count = min(default, eligible) if at least min eligible; invalid when fewer than min. If the user explicitly requests too many, show a smaller-count choice and require confirmation before starting. Example has four candidates and default four. No repeats to fill a count. Generated seed is stored on the attempt, not authored JSON.

`settings` requires every field in the examples; explicit values prevent accidental behavior changes. No implicit engine defaults for these settings:

| Field | Type / allowed values / meaning |
| --- | --- |
| `presentation` | `"single"` in v1 |
| `questionOrder` | `"authored"` or `"shuffled"`; generated must be shuffled |
| `shuffleChoices` | boolean; only single/multi choice; preserves IDs |
| `navigation` | `"free"` or `"forward-only"` initial mode |
| `allowExamMode` | boolean; permits user to tighten free → forward-only before start; cannot loosen authored forward-only |
| `allowSkip`, `allowFlag` | booleans; defaults proposed true via authoring template, but must be authored |
| `timing` | exact object `{"mode":"elapsed","pauseAllowed":false}`; no time limit/countdown/expiry fields |
| `reveal` | exact `{"answers":"after-submit","explanations":"after-submit"}` for both graded modes |
| `scoring` | `{"method":"all-or-nothing","passingPercent":number}`; finite 0–100 inclusive; 75 proposed template default |
| `retakes` | `"unlimited"` only in v1 |

When `allowSkip` is false, require a complete response before Next; wrong complete responses remain allowed without feedback. Submission still allows incomplete/unseen questions after explicit warning, so learners can end a session. Flags in forward-only mode are for results only. Browser focus, previous/next availability, post-submit review, save/resume and confirmation are invariant engine rules from requirements, not arbitrary JSON switches. Reviewer self-check reveal-on-request is likewise fixed by kind. No full-page questions, partial credit or immediate graded answer reveal in v1.

```json
{
  "formatVersion": "1.0.0",
  "kind": "assessment",
  "id": "sample-assessment",
  "revision": 1,
  "title": "Study routine assessment",
  "description": "A curated sample set.",
  "subjectId": "sample-study-skills",
  "selection": {"strategy": "fixed", "questionIds": ["sample-q-recall", "sample-q-tools", "sample-q-day", "sample-q-sequence"]},
  "settings": {
    "presentation": "single",
    "questionOrder": "authored",
    "shuffleChoices": true,
    "navigation": "free",
    "allowExamMode": true,
    "allowSkip": true,
    "allowFlag": true,
    "timing": {"mode": "elapsed", "pauseAllowed": false},
    "reveal": {"answers": "after-submit", "explanations": "after-submit"},
    "scoring": {"method": "all-or-nothing", "passingPercent": 75},
    "retakes": "unlimited"
  }
}
```

```json
{
  "formatVersion": "1.0.0",
  "kind": "practice-exam",
  "id": "sample-practice",
  "revision": 1,
  "title": "Build a study routine practice exam",
  "description": "A sample generated quiz, using the same approved bank.",
  "subjectId": "sample-study-skills",
  "selection": {
    "strategy": "generated",
    "bankIds": ["sample-bank"],
    "filters": {"topicIds": [], "difficulties": [], "questionTypes": [], "tags": ["sample"]},
    "count": {"min": 1, "max": 50, "default": 4}
  },
  "settings": {
    "presentation": "single",
    "questionOrder": "shuffled",
    "shuffleChoices": true,
    "navigation": "free",
    "allowExamMode": true,
    "allowSkip": true,
    "allowFlag": true,
    "timing": {"mode": "elapsed", "pauseAllowed": false},
    "reveal": {"answers": "after-submit", "explanations": "after-submit"},
    "scoring": {"method": "all-or-nothing", "passingPercent": 75},
    "retakes": "unlimited"
  }
}
```

## Schemas and validation

Five authored-content JSON Schema Draft 2020-12 files, the generated-manifest schema and private `schemas/attempt.schema.json` now exist. The private schema is paired with semantic snapshot/response/result and transition checks; it is not published as a learner record.

| File | Validation responsibility |
| --- | --- |
| `schemas/common.schema.json` | `$defs`: headers, IDs, restricted version enum, sources, media, settings, filters; reusable definitions via `$ref` |
| `schemas/subject.schema.json` | Subject and Topic shapes, nonempty year/topic arrays, year enum |
| `schemas/reviewer.schema.json` | Reviewer/section/block shapes and self-check ID arrays |
| `schemas/question-bank.schema.json` | Bank and discriminated `oneOf` question variants; choice/blank/slot shapes |
| `schemas/study-definition.schema.json` | Discriminated assessment/fixed and practice-exam/generated variants; exact required settings |
| `schemas/manifest.schema.json` | Generated subject metadata, tagged resource descriptors and safe content-addressed URLs |
| `schemas/attempt.schema.json` | Private record shape, response union, state transitions and snapshot header; never part of published content |

Each schema uses a stable URI `$id` under `https://cramos.invalid/schemas/v1/` (identifier only, not an existing domain/service), defines every required/type/enum/bound above and rejects extras. Use `uniqueItems` for primitive sets. Cross-field/cross-file rules that JSON Schema cannot express belong in a semantic validation pass: global IDs, source/topic/choice references, normalized answer duplicates, same-subject constraints, count inequalities, fixed/generated pairing, all referenced files/media, unsafe Markdown, supported source permissions, heading order and invalid response state. Validate source media paths inside the content directory after resolution. Do not claim JSON Schema alone validates semantics.

Validation pipeline: parse with duplicate-key detection → structural schemas → index IDs → resolve relationships → check semantic invariants → sanitize/render preview. Validate all content before build and again when loading remote content. Emit all useful errors together, for example:

Current commands are `npm run validate:content` and `npm run build:content`. Build-time validation includes the stages through semantic invariants, plus safe supported-Markdown checks and media existence/path checks. Runtime structural validation and safe reader rendering are now implemented. The manifest contains subject metadata and resource URLs, with no question keys; per-document hashed files contain the complete authored content, including inspectable answers. Resource URLs are relative to the application base, supporting a repository subpath. Generated output lives in ignored `public/content/`; it is not author-edited source. Validation failures leave the last generated manifest untouched; content files are written before switching the manifest.

Step 2 adds `schemas/manifest.schema.json`: required `formatVersion: "1.0.0"`, `subjects` (full Subject metadata, possibly empty) and `resources`. Every resource requires `id`, `kind`, `title`, `revision`, `subjectId`, `tags` (possibly empty), and `url` matching `content/<stable-id>.<16-lowercase-hex-hash>.json`. Step 3 adds optional `selfCheckBankIds`, a unique ID array allowed only on reviewer resources, generated from their referenced questions. It contains same-subject bank IDs, not question keys, and avoids guessing/loading every bank when self-checks open. A missing index leaves reading available and reports unavailable self-checks. Extra fields are rejected. Resource IDs must be unique, subjects and indexed banks must resolve, subject resources must match subject metadata, and topic IDs must not conflict. Fetched document kind/ID/title/revision/subject must match its resource metadata. Global question-bank semantics remain build-time checks; selected self-checks additionally validate answer-key/source/topic integrity before feedback. Banks are loaded only on explicit self-check opening or assessment Start. Safe reader rendering is now implemented.

```text
content/banks/sample-bank.json#/questions/1/correctChoiceIds/0
UNKNOWN_CHOICE: "missing" does not match any choice ID in sample-q-tools.
content/definitions/sample-practice.json#/selection/count
COUNT_RANGE: expected 1 <= min <= default <= max <= 50.
```

Errors identify path, JSON pointer, ID and fix; warnings distinguish editorial concerns from build-blocking contract errors. Missing fixed questions block launch; generated pools must not silently omit invalid bank questions. An empty year is valid product content, while an empty bank file is invalid.

## Private attempt and progress model

Step 4 also generates optional `questionBankIds` on assessment manifest resources: a nonempty unique array of same-subject bank IDs resolved from the full authored fixed question list. It is invalid on other resource kinds. This index carries no answer keys and loads banks only on explicit Start. A missing index, unavailable question, duplicate selected ID, invalid answer key/topic/source/media or unsupported Markdown blocks the entire assessment; counts are never silently reduced. Published definition and bank JSON contracts are unchanged.

The implemented private format is `AttemptV1`, validated by `schemas/attempt.schema.json` plus semantic guards in `src/persistence/records.ts`. It is never published in the content manifest. The envelope deliberately nests the existing engine snapshot rather than duplicating its fields at the top level.

| Field | Contract |
| --- | --- |
| `storageVersion`, `contentFormatVersion` | Exactly 1 and 1.0.0; unknown versions block resume |
| `ownerKey` | `guest:local` currently; reserved `account:<id>` namespaces are separate and do not implement authentication |
| `recordRevision`, `updatedAt` | Positive safe revision, incremented with expected-revision writes; wall-clock update timestamp |
| `attempt.id`, `definitionId`, `definitionRevision`, `title`, `subjectId`, `year` | UUID v4; original definition metadata and year 1?3 |
| `attempt.engineVersion`, `selectionVersion`, `seed` | Known scoring engine 1; fnv1a-mulberry32-fisher-yates-v1; Web Crypto seed |
| `attempt.questions`, `settings` | Frozen full selected questions, sources/media metadata, bank IDs/revisions and effective settings; question array is actual display order and choice arrays preserve actual shuffled order |
| `attempt.responses`, `flags` | Typed question-ID response map and unique selected IDs; reject unknown IDs or malformed answer values |
| `attempt.currentIndex`, `committedCount` | Zero-based current position and locked prefix. Active forward-only index equals prefix; free mode prefix is zero; submitted prefix equals question count |
| `attempt.status`, `startedAt`, `endedAt` | active/submitted/abandoned; start timestamp, end timestamp only for closed records; closed records cannot change |
| `attempt.clock` | Last wall/monotonic sample, nonnegative elapsed milliseconds and sticky uncertainty flag; monotonic origin is reset across visits and only wall delta crosses reload |
| `attempt.result` | Present only after submission: earned/available points, unrounded percentage, pass boolean and per-item completeness/correctness/points. Verify against the original snapshot; never silently replace the grade |

Step 6 extends the same storage-version-1 envelope with optional `attempt.kind` and `attempt.practice`. New attempts record kind as assessment or practice-exam; legacy fixed records with no kind are still accepted as assessments without adding fields or rewriting history. Practice kind requires practice metadata; fixed/legacy kind rejects that metadata.

Practice metadata contains learner `filters`, `authoredFilters`, `requestedCount`, authored `countRange`, referenced `banks` (IDs/revisions), and canonical `eligibleIds`. The actual selected questions/choice arrays still live in `attempt.questions`; full unselected bank content is not copied into the private snapshot. Canonical IDs use code-point order. With the stored seed, `/sample` shuffles eligible IDs and takes the requested count, and `/questions` supplies final order. Restore verifies exact count/range, unique ordered candidates, selected bank revisions, authored/learner filter matches and replayed selected order; it never fetches newer banks to regenerate a saved session. This metadata and kind cannot change across revisions. Grading engine/version and the existing ordering version remain unchanged.

Response union remains single-choice choiceId/null, multi-choice choiceIds, fill-blanks values of strings, or dropdown values of option IDs/null. Exact rules are unchanged. Immutable fields, committed answers, elapsed time and uncertainty cannot move backward across saved revisions. Submission writes the final result/status/prefix together; failed writes cannot advance or reveal a result.

Reviewer progress: storageVersion 1, ownerKey, reviewerId/revision, sectionId/null, nonnegative scrollOffset, explicit read boolean and updatedAt. Revision changes start a separate reading record. Self-check drafts/reveal locks stay visit-local and do not create graded history. Window/theme preferences remain device settings.

Recovery exports use format cramos-recovery, storageVersion 1, ownerKey, attempts (AttemptV1 envelopes), reading, and quarantine (owner/key/reason/raw). Imports validate the entire file before a transaction; new IDs restore with local revision 1, identical snapshots deduplicate, different copies never overwrite, and multiple active sessions block the import. Existing reading records are retained. Isolated recovery archives are preserved too. The previous version-1 cramos-visit-export migrates by wrapping its unchanged known engine snapshot. Unknown versions/engines and inconsistent snapshots remain blocked and exportable. UI imports accept JSON files up to 10 MB.

Answer-reveal controls only govern the interface. A client-only website ships answer keys that users can inspect in network responses, source or storage. Optional accounts and forward-only mode do not make those keys secret. True secure examinations require a separate server-enforced product.

## Compatibility and migration

Treat format versions semantically: patch clarifications do not change valid data, minor versions add optional features with explicit support, major versions permit breaking changes. v1 parser supports only declared versions; unknown newer versions show a useful incompatibility error, never guess. Ship explicit pure migration functions with fixtures, retaining original source during author migration. Content IDs stay stable across title changes; removed IDs need replacement/retirement mapping, never silent reassignment.

Attempt storage has its own version and migrations. Migrate a copy transactionally; if migration fails retain the original, offer recovery/export, and block unsafe resume. Preserve snapshots and scoring engine version; migrate code, never silently reinterpret historical answers. Publish content/manifest atomically with versioned bank paths so a deployment cannot mix revisions.
