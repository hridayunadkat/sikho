# Gujarati curriculum notes

This curriculum contains 120 lessons and 300 reusable phrases. Lessons 1–20
establish the phrase foundation; lessons 21–120 progress through guided
dialogues and ten unit-ending role-plays covering home, food, services, travel,
health, social plans, storytelling, opinions, problem-solving, and mixed
real-world conversations.

## Quality status

- Entries and examples were written for this project rather than bulk-imported.
- Every entry is marked `needs_native_review`. That status must not be changed
  until a qualified Gujarati reviewer has checked the script, meaning,
  transliteration, pronunciation guide, accepted answers, and example.
- `ISO 15919-style` describes the intended diacritic conventions; it is not a
  claim that the content has received formal standards review.
- Neural Gujarati audio is bundled for every phrase, example, and dialogue
  turn. It was generated locally with the female and male voices from Indic
  Tiny TTS: Gujarati, trained on AI4Bharat Rasa speech. It is labeled
  synthetic throughout the app; it is not a native-speaker recording or native
  pronunciation review.

## Pronunciation guide

The beginner guide is only an English approximation. Long vowels are usually
shown by doubled letters (`aa`, `ee`, `oo`). `chh` is an aspirated sound, and
retroflex consonants have no exact English equivalent. The transliteration,
not the beginner guide, is the more precise representation.

## Provenance and licensing

The curriculum text and examples are project-authored and dedicated under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The CC0 URL is
stored with each item as the public provenance/license record. No claim is
made that an external dictionary or speech dataset supplied or verified these
entries.

## Validation

From the repository root on a Node release that supports type stripping:

```sh
node --experimental-strip-types scripts/content/validate.ts
```

The validator checks the schema, minimum count, item and lesson ID uniqueness,
lesson ordering, lesson references, orphaned items, and required provenance.
