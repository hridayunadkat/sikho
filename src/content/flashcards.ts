import type { Flashcard } from "@/lib/types";

type BuiltInFlashcard = Flashcard & {
  source: "requested";
  needsNativeReview: true;
};

const requestedCard = (
  id: string,
  transliteration: string,
  english: string,
): BuiltInFlashcard => ({
  id: `requested-${id}`,
  gujarati: "",
  transliteration,
  english,
  createdAt: "2026-11-27T00:00:00.000Z",
  source: "requested",
  needsNativeReview: true,
});

export const requestedFlashcards: BuiltInFlashcard[] = [
  requestedCard("no-by-tense", "nothu / nathi / nai hasé", "no — past / present / future"),
  requestedCard("study-tomorrow", "hu calé bhanvano chu", "I will study tomorrow"),
  requestedCard("was-studying", "hu bhantho tho", "I was studying"),
  requestedCard("inside-room", "hu mari kothri ne andhar chu", "I’m inside my room"),
  requestedCard("will-play", "hu rumise", "I will play"),
  requestedCard("playing-now", "hu rumu chu", "I’m playing right now"),
  requestedCard("played", "hu rumto tho", "I played"),
  requestedCard("will-eat", "hu kaise", "I will eat"),
  requestedCard("eating-now", "hu ka chu", "I am eating"),
  requestedCard("ate-rice", "mein bath kadho", "I ate rice (masculine)"),
  requestedCard("ate-pani-puri", "mein pani puri kadhi", "I ate pani puri (feminine)"),
  requestedCard("ate", "hu katho tho", "I ate"),
  requestedCard(
    "ate-then-sleep",
    "pela hu katho tho, pachi hu sui jaise",
    "First I ate, then I will go to sleep",
  ),
  requestedCard("will-sleep", "hu sui jaise", "I’m going to sleep"),
  requestedCard("sleeping-now", "hu su chu", "I’m sleeping right now"),
  requestedCard("slept", "hu su tho tho", "I slept"),
  requestedCard("sleep-peacefully", "aramthi sui ja", "Sleep peacefully"),
  requestedCard("wake-early", "savaray hu vello uthese", "I will get up early in the morning"),
  requestedCard("will-get-ready", "hu thayar thaise", "I’m going to get ready"),
  requestedCard("getting-ready", "hu thayar thow chu", "I’m getting ready right now"),
  requestedCard("got-ready", "hu thayar tha tho hutho", "I got ready"),
  requestedCard("feeling-cold", "mane tahndeeee lage che", "I’m feeling cold"),
  requestedCard("feeling-hot", "mane garmeeeeee lage che", "I’m feeling hot"),
  requestedCard("will-feel-temperature", "mane ____ lagseee", "I’m going to feel ____ (hot or cold)"),
  requestedCard("felt-temperature", "mane ____ lagthee thee", "I felt ____ (hot or cold)"),
  requestedCard("body-aches", "mane bovaj badhe dukhe che", "My body aches a lot"),
  requestedCard("day-was-good", "maru deevas bo saras hatho", "My day was very good"),
  requestedCard("how-was-day", "taru / tamaro deevas kayvo hatho", "How was your day?"),
  requestedCard("miss-you-all", "mane tari boh yaad avé che", "I miss you all a lot"),
  requestedCard("miss-you", "mane taro boh yaad avé che", "I miss you a lot"),
  requestedCard("temperature-tomorrow", "calé ketlu temperature hasé", "What will the temperature be tomorrow?"),
  requestedCard("going-home", "hu garé jou chu", "I am going home"),
  requestedCard("about-to-go-home", "hu garé javanu", "I am going to go home soon"),
  requestedCard("will-go-home", "hu garé jaise", "I will go home"),
  requestedCard("went-home", "hu gare gayo tho", "I went home"),
  requestedCard("reached-home", "hu gare pochi gayo", "I reached home"),
  requestedCard("searched-for-car", "amé gadi jova guya hatha", "We went to look for a car"),
  requestedCard("searching-for-car", "amé gadi joyi raya che", "We are looking for a car"),
  requestedCard("will-search-for-car", "amé gadi jova jasu", "We will look for the car"),
  requestedCard("have-to-go", "mane jawu perse", "I have to go / I will have to go"),
  requestedCard("dont-know", "kabar nathi", "I don’t know"),
];

