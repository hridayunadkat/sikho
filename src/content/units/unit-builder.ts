import type {
  Activity,
  Lesson,
  Unit,
  VocabularyItem,
} from "../schema";
import type {
  ConversationLessonSeed,
  ConversationUnitSeed,
  PhraseSeed,
} from "./types";

const editorialSource = {
  name: "Project-authored conversation curriculum",
  url: "https://creativecommons.org/publicdomain/zero/1.0/",
  license: "CC0-1.0",
  note: "Draft conversational Gujarati authored for this project and awaiting native-speaker review.",
} as const;

const audioFor = (id: string) =>
  ({
    available: true,
    kind: "synthetic_neural",
    wordUrl: `/audio/${id}-word.mp3`,
    exampleUrl: `/audio/${id}-example.mp3`,
    note: "Neural Gujarati speech generated with Indic Tiny TTS; synthetic, not a native-speaker recording.",
  }) as const;

const itemFromPhrase = (
  id: string,
  phrase: PhraseSeed,
  unit: ConversationUnitSeed,
): VocabularyItem => ({
  id,
  gujarati: phrase.gujarati,
  transliteration: phrase.transliteration,
  pronunciation: phrase.pronunciation,
  english: phrase.english,
  partOfSpeech: "phrase",
  exampleGujarati: phrase.gujarati,
  exampleTransliteration: phrase.transliteration,
  exampleEnglish: phrase.english,
  unit: unit.title,
  category: unit.id.replace(/^unit-/, ""),
  difficulty: unit.difficulty,
  acceptedRomanVariants: phrase.variants,
  source: editorialSource,
  audio: audioFor(id),
  reviewStatus: "needs_native_review",
});

const activitiesFor = (
  lessonNumber: string,
  itemIds: [string, string],
  lesson: ConversationLessonSeed,
): Activity[] => [
  {
    id: `activity-${lessonNumber}-meaning`,
    kind: "meaning",
    itemId: itemIds[0],
    prompt: `What does “${lesson.phrases[0].gujarati}” mean?`,
    answer: lesson.phrases[0].english,
  },
  {
    id: `activity-${lessonNumber}-listen`,
    kind: "listen",
    itemId: itemIds[1],
    prompt: "Listen and choose the matching meaning.",
    answer: lesson.phrases[1].english,
  },
  {
    id: `activity-${lessonNumber}-typing`,
    kind: "typing",
    itemId: itemIds[0],
    prompt: `Type “${lesson.phrases[0].english}” in Romanized Gujarati.`,
    answer: lesson.phrases[0].variants[0],
  },
  {
    id: `activity-${lessonNumber}-response`,
    kind: "dialogue_response",
    itemId: itemIds[1],
    prompt: lesson.objective,
    answer: lesson.phrases[1].gujarati,
    options: [
      lesson.phrases[1].gujarati,
      lesson.phrases[0].gujarati,
      "મને ખબર નથી.",
    ],
  },
];

export function buildConversationUnits(
  seeds: readonly ConversationUnitSeed[],
  startOrder = 21,
) {
  const units: Unit[] = [];
  const lessons: Lesson[] = [];
  const items: VocabularyItem[] = [];
  let previousLessonId = `lesson-${String(startOrder - 1).padStart(2, "0")}`;
  let previousItemIds: string[] = [];

  for (const [unitIndex, unitSeed] of seeds.entries()) {
    const unitLessonIds: string[] = [];
    for (const [lessonIndex, lessonSeed] of unitSeed.lessons.entries()) {
      const order = startOrder + unitIndex * 10 + lessonIndex;
      const lessonNumber = String(order).padStart(2, "0");
      const lessonId = `lesson-${lessonNumber}`;
      const itemIds = [
        `gu-${lessonNumber}-${lessonSeed.slug}-a`,
        `gu-${lessonNumber}-${lessonSeed.slug}-b`,
      ] as [string, string];
      items.push(
        itemFromPhrase(itemIds[0], lessonSeed.phrases[0], unitSeed),
        itemFromPhrase(itemIds[1], lessonSeed.phrases[1], unitSeed),
      );

      const isUnitFinale = lessonIndex === 9;
      const turns = [
        unitSeed.partnerOpening,
        lessonSeed.phrases[0],
        unitSeed.partnerResponse,
        lessonSeed.phrases[1],
      ].map((phrase, turnIndex) => ({
        id: `turn-${lessonNumber}-${turnIndex + 1}`,
        speaker: (turnIndex % 2 === 0 ? "partner" : "learner") as
          | "partner"
          | "learner",
        gujarati: phrase.gujarati,
        transliteration: phrase.transliteration,
        english: phrase.english,
        audioUrl: `/audio/dialogue-${lessonNumber}-${turnIndex + 1}.mp3`,
        acceptedRomanVariants:
          turnIndex % 2 === 1 ? phrase.variants : [],
      }));

      lessons.push({
        id: lessonId,
        order,
        unitId: unitSeed.id,
        unit: unitSeed.title,
        category: unitSeed.id.replace(/^unit-/, ""),
        title: lessonSeed.title,
        description: lessonSeed.description,
        difficulty: unitSeed.difficulty,
        objectives: [lessonSeed.objective],
        prerequisiteLessonIds: [previousLessonId],
        itemIds,
        reviewItemIds: previousItemIds,
        activities: activitiesFor(lessonNumber, itemIds, lessonSeed),
        dialogue: {
          id: `dialogue-${lessonNumber}-${lessonSeed.slug}`,
          setting: lessonSeed.setting,
          turns,
        },
        rolePlay: isUnitFinale
          ? {
              id: `roleplay-${lessonNumber}-${lessonSeed.slug}`,
              setting: lessonSeed.setting,
              learnerRole: "Gujarati learner",
              partnerRole: "Conversation partner",
              goals: [
                lessonSeed.objective,
                "Respond without relying on the English translation.",
              ],
              prompt: unitSeed.partnerOpening.english,
              choices: [
                {
                  ...lessonSeed.phrases[1],
                  correct: true,
                  feedback: "That response completes the conversation goal.",
                },
                {
                  gujarati: "મને ખબર નથી.",
                  transliteration: "manē khabara nathī.",
                  english: "I do not know.",
                  correct: false,
                  feedback: "Try the response that matches this situation.",
                },
              ],
            }
          : null,
        reviewStatus: "needs_native_review",
      });
      unitLessonIds.push(lessonId);
      previousLessonId = lessonId;
      previousItemIds = itemIds;
    }

    units.push({
      id: unitSeed.id,
      order: 10 + unitIndex,
      title: unitSeed.title,
      description: unitSeed.description,
      outcome: unitSeed.outcome,
      lessonIds: unitLessonIds,
      finalRolePlayLessonId: unitLessonIds[9],
    });
  }

  return { units, lessons, items };
}
