import type {
  Curriculum,
  Lesson,
  VocabularyItem,
} from "./schema";
// @ts-expect-error TS5097: direct Node execution requires explicit extensions.
import { conversationUnitsA } from "./units/conversation-units-a.ts";
// @ts-expect-error TS5097: direct Node execution requires explicit extensions.
import { conversationUnitsB } from "./units/conversation-units-b.ts";
// @ts-expect-error TS5097: direct Node execution requires explicit extensions.
import { buildConversationUnits } from "./units/unit-builder.ts";

type ItemSeed = readonly [
  slug: string,
  gujarati: string,
  transliteration: string,
  pronunciation: string,
  english: string,
  partOfSpeech: VocabularyItem["partOfSpeech"],
  exampleGujarati: string,
  exampleTransliteration: string,
  exampleEnglish: string,
  acceptedRomanVariants: readonly string[],
];

type LessonSeed = {
  title: string;
  description: string;
  unit: string;
  category: string;
  difficulty: VocabularyItem["difficulty"];
  items: readonly ItemSeed[];
};

const editorialSource = {
  name: "Project-authored beginner curriculum",
  url: "https://creativecommons.org/publicdomain/zero/1.0/",
  license: "CC0-1.0",
  note: "Common-language entry and example authored for this project; not imported from a dictionary and not yet checked by a native speaker.",
} as const;

const syntheticAudio = (id: string) =>
  ({
    available: true,
    kind: "synthetic_neural",
    wordUrl: `/audio/${id}-word.mp3`,
    exampleUrl: `/audio/${id}-example.mp3`,
    note: "Neural Gujarati speech generated with Indic Tiny TTS; synthetic, not a native-speaker recording.",
  }) as const;

const lessonSeeds: readonly LessonSeed[] = [
  {
    title: "Hello and goodbye",
    description: "Open and close a friendly conversation.",
    unit: "Greetings and introductions",
    category: "greetings",
    difficulty: "beginner_1",
    items: [
      ["namaste", "નમસ્તે", "namastē", "nuh-muh-stay", "hello", "greeting", "નમસ્તે, તમે કેમ છો?", "namastē, tamē kēma chō?", "Hello, how are you?", ["namaste", "namastay"]],
      ["good-morning", "સુપ્રભાત", "suprabhāta", "soo-pruh-bhaat", "good morning", "greeting", "સુપ્રભાત, મમ્મી!", "suprabhāta, mammī!", "Good morning, Mom!", ["suprabhat", "suprabhaat"]],
      ["how-are-you", "તમે કેમ છો?", "tamē kēma chō?", "tuh-may kaym chho", "how are you?", "phrase", "નમસ્તે, તમે કેમ છો?", "namastē, tamē kēma chō?", "Hello, how are you?", ["tame kem cho", "tame kem chho"]],
      ["i-am-fine", "હું મજામાં છું", "huṁ majāmāṁ chuṁ", "hoon muh-jaa-maan chhoon", "I am fine", "phrase", "આભાર, હું મજામાં છું.", "ābhāra, huṁ majāmāṁ chuṁ.", "Thank you, I am fine.", ["hu majama chu", "hun majama chhun"]],
      ["goodbye", "આવજો", "āvajō", "aa-vuh-jo", "goodbye", "greeting", "કાલે મળીએ, આવજો.", "kālē maḷī'ē, āvajō.", "See you tomorrow, goodbye.", ["aavjo", "avajo"]],
    ],
  },
  {
    title: "Introduce yourself",
    description: "Share names and ask where someone is from.",
    unit: "Greetings and introductions",
    category: "introductions",
    difficulty: "beginner_1",
    items: [
      ["my-name-is", "મારું નામ ... છે", "māruṁ nāma ... chē", "maa-roon naam ... chhay", "my name is ...", "phrase", "મારું નામ રીના છે.", "māruṁ nāma rīnā chē.", "My name is Reena.", ["maru naam che", "maarun naam chhe"]],
      ["your-name", "તમારું નામ શું છે?", "tamāruṁ nāma śuṁ chē?", "tuh-maa-roon naam shoon chhay", "what is your name?", "question", "તમારું નામ શું છે?", "tamāruṁ nāma śuṁ chē?", "What is your name?", ["tamaru naam shu che", "tamaarun naam shun chhe"]],
      ["i-am", "હું ... છું", "huṁ ... chuṁ", "hoon ... chhoon", "I am ...", "phrase", "હું અજય છું.", "huṁ ajaya chuṁ.", "I am Ajay.", ["hu chu", "hun chhun"]],
      ["nice-to-meet", "તમને મળીને આનંદ થયો", "tamanē maḷīnē ānanda thayō", "tuh-muh-nay muh-lee-nay aa-nund thuh-yo", "nice to meet you", "phrase", "તમને મળીને આનંદ થયો.", "tamanē maḷīnē ānanda thayō.", "Nice to meet you.", ["tamne maline anand thayo", "tamane mali ne aanand thayo"]],
      ["where-from", "તમે ક્યાંથી છો?", "tamē kyāṁthī chō?", "tuh-may kyaan-thee chho", "where are you from?", "question", "તમે ક્યાંથી છો?", "tamē kyāṁthī chō?", "Where are you from?", ["tame kyanthi cho", "tame kya thi chho"]],
    ],
  },
  {
    title: "Close family",
    description: "Name immediate family members.",
    unit: "Family and relationships",
    category: "family",
    difficulty: "beginner_1",
    items: [
      ["mother", "મા", "mā", "maa", "mother", "noun", "મારી મા ઘરે છે.", "mārī mā gharē chē.", "My mother is at home.", ["ma", "maa"]],
      ["father", "પિતા", "pitā", "pee-taa", "father", "noun", "મારા પિતા કામ પર છે.", "mārā pitā kāma para chē.", "My father is at work.", ["pita", "pitaa"]],
      ["brother", "ભાઈ", "bhāī", "bhaa-ee", "brother", "noun", "મારો ભાઈ અહીં છે.", "mārō bhāī ahīṁ chē.", "My brother is here.", ["bhai", "bhaai"]],
      ["sister", "બહેન", "bahēna", "buh-hayn", "sister", "noun", "મારી બહેન ચા પીવે છે.", "mārī bahēna cā pīvē chē.", "My sister drinks tea.", ["bahen", "behen"]],
      ["family", "પરિવાર", "parivāra", "puh-ree-vaar", "family", "noun", "મારો પરિવાર મોટો છે.", "mārō parivāra mōṭō chē.", "My family is big.", ["parivar", "parivaar"]],
    ],
  },
  {
    title: "Relatives and friends",
    description: "Talk about other important people.",
    unit: "Family and relationships",
    category: "relationships",
    difficulty: "beginner_1",
    items: [
      ["grandmother", "દાદી", "dādī", "daa-dee", "paternal grandmother", "noun", "મારી દાદી ગુજરાતી બોલે છે.", "mārī dādī gujarātī bōlē chē.", "My grandmother speaks Gujarati.", ["dadi", "daadi"]],
      ["grandfather", "દાદા", "dādā", "daa-daa", "paternal grandfather", "noun", "મારા દાદા ચાલવા જાય છે.", "mārā dādā cālavā jāya chē.", "My grandfather goes for a walk.", ["dada", "daada"]],
      ["maternal-aunt", "માસી", "māsī", "maa-see", "maternal aunt", "noun", "મારી માસી આજે આવશે.", "mārī māsī ājē āvaśē.", "My aunt will come today.", ["masi", "maasi"]],
      ["friend", "મિત્ર", "mitra", "mee-truh", "friend", "noun", "તે મારો મિત્ર છે.", "tē mārō mitra chē.", "He is my friend.", ["mitra", "mitr"]],
      ["children", "બાળકો", "bāḷakō", "baa-luh-ko", "children", "noun", "બાળકો બહાર રમે છે.", "bāḷakō bahāra ramē chē.", "The children play outside.", ["balako", "baalko"]],
    ],
  },
  {
    title: "Be polite",
    description: "Use everyday courtesy expressions.",
    unit: "Everyday questions and polite expressions",
    category: "politeness",
    difficulty: "beginner_1",
    items: [
      ["please", "મહેરબાની કરીને", "maherabānī karīnē", "meh-ruh-baa-nee kuh-ree-nay", "please", "polite_expression", "મહેરબાની કરીને બેસો.", "maherabānī karīnē bēsō.", "Please sit.", ["maherbani karine", "meherbani kari ne"]],
      ["thank-you", "આભાર", "ābhāra", "aa-bhaar", "thank you", "polite_expression", "તમારી મદદ માટે આભાર.", "tamārī madada māṭē ābhāra.", "Thank you for your help.", ["aabhar", "abhar"]],
      ["sorry", "માફ કરશો", "māpha karaśō", "maaf kur-sho", "sorry", "polite_expression", "માફ કરશો, હું મોડો છું.", "māpha karaśō, huṁ mōḍō chuṁ.", "Sorry, I am late.", ["maaf karsho", "maf karso"]],
      ["excuse-me", "જરા સાંભળશો", "jarā sāṁbhaḷaśō", "juh-raa saan-bhuhl-sho", "excuse me", "polite_expression", "જરા સાંભળશો, સ્ટેશન ક્યાં છે?", "jarā sāṁbhaḷaśō, sṭēśana kyāṁ chē?", "Excuse me, where is the station?", ["jara sambhalsho", "zara sambhalso"]],
      ["welcome", "આપનું સ્વાગત છે", "āpanuṁ svāgata chē", "aa-puh-noon swaa-gut chhay", "welcome", "polite_expression", "અમારા ઘરે આપનું સ્વાગત છે.", "amārā gharē āpanuṁ svāgata chē.", "Welcome to our home.", ["aapnu swagat che", "apnu swagat chhe"]],
    ],
  },
  {
    title: "Ask simple questions",
    description: "Build questions with five essential words.",
    unit: "Everyday questions and polite expressions",
    category: "questions",
    difficulty: "beginner_1",
    items: [
      ["what", "શું", "śuṁ", "shoon", "what", "question", "આ શું છે?", "ā śuṁ chē?", "What is this?", ["shu", "shun"]],
      ["who", "કોણ", "kōṇa", "kohn", "who", "question", "તે કોણ છે?", "tē kōṇa chē?", "Who is that?", ["kon", "kone"]],
      ["where", "ક્યાં", "kyāṁ", "kyaan", "where", "question", "ચાવી ક્યાં છે?", "cāvī kyāṁ chē?", "Where is the key?", ["kya", "kyan"]],
      ["when", "ક્યારે", "kyārē", "kyaa-ray", "when", "question", "તમે ક્યારે આવશો?", "tamē kyārē āvaśō?", "When will you come?", ["kyare", "kyaare"]],
      ["why", "કેમ", "kēma", "kaym", "why", "question", "તમે કેમ હસો છો?", "tamē kēma hasō chō?", "Why are you laughing?", ["kem", "kaim"]],
    ],
  },
  {
    title: "Drinks and staples",
    description: "Recognize common food and drink words.",
    unit: "Food and drinks",
    category: "food",
    difficulty: "beginner_1",
    items: [
      ["water", "પાણી", "pāṇī", "paa-nee", "water", "noun", "મને પાણી આપો.", "manē pāṇī āpō.", "Give me water, please.", ["pani", "paani"]],
      ["tea", "ચા", "cā", "chaa", "tea", "noun", "તમે ચા પીશો?", "tamē cā pīśō?", "Will you have tea?", ["cha", "chaa"]],
      ["milk", "દૂધ", "dūdha", "doodh", "milk", "noun", "બાળક દૂધ પીવે છે.", "bāḷaka dūdha pīvē chē.", "The child drinks milk.", ["dudh", "doodh"]],
      ["flatbread", "રોટલી", "rōṭalī", "roh-tuh-lee", "flatbread (rotli)", "noun", "રોટલી ગરમ છે.", "rōṭalī garama chē.", "The flatbread is hot.", ["rotli", "rotali"]],
      ["rice", "ભાત", "bhāta", "bhaat", "cooked rice", "noun", "મને ભાત ગમે છે.", "manē bhāta gamē chē.", "I like rice.", ["bhat", "bhaat"]],
    ],
  },
  {
    title: "At mealtime",
    description: "Say what you need at a meal.",
    unit: "Food and drinks",
    category: "meals",
    difficulty: "beginner_1",
    items: [
      ["hungry", "મને ભૂખ લાગી છે", "manē bhūkha lāgī chē", "muh-nay bhookh laa-gee chhay", "I am hungry", "phrase", "મને ભૂખ લાગી છે; ચાલો ખાઈએ.", "manē bhūkha lāgī chē; cālō khāī'ē.", "I am hungry; let's eat.", ["mane bhukh lagi che", "mane bhookh laagi chhe"]],
      ["eat", "ખાવું", "khāvuṁ", "khaa-voon", "to eat", "verb", "હું હવે ખાવું છું.", "huṁ havē khāvuṁ chuṁ.", "I am eating now.", ["khavu", "khaavun"]],
      ["drink", "પીવું", "pīvuṁ", "pee-voon", "to drink", "verb", "મારે પાણી પીવું છે.", "mārē pāṇī pīvuṁ chē.", "I want to drink water.", ["pivu", "peevun"]],
      ["tasty", "સ્વાદિષ્ટ", "svādiṣṭa", "swaa-deesht", "tasty", "adjective", "આ શાક સ્વાદિષ્ટ છે.", "ā śāka svādiṣṭa chē.", "This vegetable dish is tasty.", ["swadisht", "svaadisht"]],
      ["more", "વધારે", "vadhārē", "vuh-dhaa-ray", "more", "adverb", "થોડું વધારે આપો.", "thōḍuṁ vadhārē āpō.", "Give me a little more.", ["vadhare", "vadhaare"]],
    ],
  },
  {
    title: "Numbers one to five",
    description: "Count small quantities.",
    unit: "Numbers and time",
    category: "numbers",
    difficulty: "beginner_1",
    items: [
      ["one", "એક", "ēka", "ayk", "one", "number", "મને એક કપ ચા આપો.", "manē ēka kapa cā āpō.", "Give me one cup of tea.", ["ek", "aek"]],
      ["two", "બે", "bē", "bay", "two", "number", "અમને બે ટિકિટ જોઈએ.", "amanē bē ṭikiṭa jōī'ē.", "We need two tickets.", ["be", "bay"]],
      ["three", "ત્રણ", "traṇa", "truhn", "three", "number", "મેજ પર ત્રણ કેરી છે.", "mēja para traṇa kērī chē.", "There are three mangoes on the table.", ["tran", "trun"]],
      ["four", "ચાર", "cāra", "chaar", "four", "number", "અહીં ચાર ખુરશીઓ છે.", "ahīṁ cāra khuraśī'ō chē.", "There are four chairs here.", ["char", "chaar"]],
      ["five", "પાંચ", "pāṁca", "paanch", "five", "number", "પાંચ મિનિટ રાહ જુઓ.", "pāṁca miniṭa rāha ju'ō.", "Wait five minutes.", ["panch", "paanch"]],
    ],
  },
  {
    title: "Numbers six to ten",
    description: "Continue counting everyday quantities.",
    unit: "Numbers and time",
    category: "numbers",
    difficulty: "beginner_1",
    items: [
      ["six", "છ", "cha", "chhuh", "six", "number", "દુકાન છ વાગ્યે બંધ થાય છે.", "dukāna cha vāgyē bandha thāya chē.", "The shop closes at six.", ["chha", "cha"]],
      ["seven", "સાત", "sāta", "saat", "seven", "number", "હું સાત વાગ્યે ઊઠું છું.", "huṁ sāta vāgyē ūṭhuṁ chuṁ.", "I wake up at seven.", ["sat", "saat"]],
      ["eight", "આઠ", "āṭha", "aath", "eight", "number", "બસ આઠ વાગ્યે આવે છે.", "basa āṭha vāgyē āvē chē.", "The bus comes at eight.", ["aath", "ath"]],
      ["nine", "નવ", "nava", "nuv", "nine", "number", "મીટિંગ નવ વાગ્યે છે.", "mīṭiṅga nava vāgyē chē.", "The meeting is at nine.", ["nav", "nuv"]],
      ["ten", "દસ", "dasa", "dus", "ten", "number", "આની કિંમત દસ રૂપિયા છે.", "ānī kiṁmata dasa rūpiyā chē.", "This costs ten rupees.", ["das", "dus"]],
    ],
  },
  {
    title: "Days and time",
    description: "Place plans in time.",
    unit: "Numbers and time",
    category: "time",
    difficulty: "beginner_1",
    items: [
      ["today", "આજે", "ājē", "aa-jay", "today", "adverb", "આજે હવામાન સારું છે.", "ājē havāmāna sāruṁ chē.", "The weather is nice today.", ["aaje", "aje"]],
      ["tomorrow", "કાલે", "kālē", "kaa-lay", "tomorrow", "adverb", "કાલે ફરી મળીએ.", "kālē pharī maḷī'ē.", "Let's meet again tomorrow.", ["kaale", "kale"]],
      ["yesterday", "ગઈકાલે", "gaīkālē", "guh-ee-kaa-lay", "yesterday", "adverb", "ગઈકાલે વરસાદ હતો.", "gaīkālē varasāda hatō.", "It rained yesterday.", ["gaikale", "gai kale"]],
      ["now", "હવે", "havē", "huh-vay", "now", "adverb", "હું હવે તૈયાર છું.", "huṁ havē taiyāra chuṁ.", "I am ready now.", ["have", "haway"]],
      ["what-time", "કેટલા વાગ્યા?", "kēṭalā vāgyā?", "kayt-laa vaa-gyaa", "what time is it?", "question", "હવે કેટલા વાગ્યા?", "havē kēṭalā vāgyā?", "What time is it now?", ["ketla vagya", "ketla vaagya"]],
    ],
  },
  {
    title: "Around the home",
    description: "Find essential places and objects at home.",
    unit: "Home and daily routines",
    category: "home",
    difficulty: "beginner_1",
    items: [
      ["home", "ઘર", "ghara", "ghur", "home", "noun", "હું ઘરે જાઉં છું.", "huṁ gharē jāuṁ chuṁ.", "I am going home.", ["ghar", "ghur"]],
      ["room", "ઓરડો", "ōraḍō", "oh-ruh-doh", "room", "noun", "આ ઓરડો નાનો છે.", "ā ōraḍō nānō chē.", "This room is small.", ["orado"]],
      ["door", "દરવાજો", "daravājō", "duh-ruh-vaa-jo", "door", "noun", "દરવાજો બંધ કરો.", "daravājō bandha karō.", "Close the door.", ["darvajo", "darwajo"]],
      ["bathroom", "બાથરૂમ", "bātharūma", "baath-room", "bathroom", "noun", "બાથરૂમ ક્યાં છે?", "bātharūma kyāṁ chē?", "Where is the bathroom?", ["bathroom", "bathrum"]],
      ["kitchen", "રસોડું", "rasōḍuṁ", "ruh-soh-doon", "kitchen", "noun", "મા રસોડામાં છે.", "mā rasōḍāmāṁ chē.", "Mom is in the kitchen.", ["rasodu", "rasodun"]],
    ],
  },
  {
    title: "Daily routine",
    description: "Describe five common daily actions.",
    unit: "Home and daily routines",
    category: "routine",
    difficulty: "beginner_2",
    items: [
      ["wake-up", "ઊઠવું", "ūṭhavuṁ", "ooth-voon", "to wake up", "verb", "હું સાત વાગ્યે ઊઠું છું.", "huṁ sāta vāgyē ūṭhuṁ chuṁ.", "I wake up at seven.", ["uthavu", "oothvun"]],
      ["bathe", "નહાવું", "nahāvuṁ", "nuh-haa-voon", "to bathe", "verb", "હું સવારે નહાવું છું.", "huṁ savārē nahāvuṁ chuṁ.", "I bathe in the morning.", ["nahavu", "nahaavun"]],
      ["work", "કામ કરવું", "kāma karavuṁ", "kaam kuh-ruh-voon", "to work", "verb", "હું ઘરે કામ કરું છું.", "huṁ gharē kāma karuṁ chuṁ.", "I work at home.", ["kam karvu", "kaam karavun"]],
      ["come", "આવવું", "āvavuṁ", "aa-vuh-voon", "to come", "verb", "તમે આજે આવશો?", "tamē ājē āvaśō?", "Will you come today?", ["aavvu", "avavun"]],
      ["sleep", "સૂવું", "sūvuṁ", "soo-voon", "to sleep", "verb", "હું રાત્રે વહેલો સૂવું છું.", "huṁ rātrē vahēlō sūvuṁ chuṁ.", "I sleep early at night.", ["suvu", "soovun"]],
    ],
  },
  {
    title: "Prices and payment",
    description: "Ask about cost and say what you want.",
    unit: "Shopping and money",
    category: "shopping",
    difficulty: "beginner_1",
    items: [
      ["how-much", "કેટલા પૈસા?", "kēṭalā paisā?", "kayt-laa pai-saa", "how much?", "question", "આના કેટલા પૈસા?", "ānā kēṭalā paisā?", "How much is this?", ["ketla paisa", "ketla paise"]],
      ["expensive", "મોંઘું", "mōṁghuṁ", "mohn-ghoon", "expensive", "adjective", "આ બહુ મોંઘું છે.", "ā bahu mōṁghuṁ chē.", "This is very expensive.", ["monghu", "moghnu"]],
      ["cheap", "સસ્તું", "sastuṁ", "sus-toon", "cheap", "adjective", "આ શર્ટ સસ્તું છે.", "ā śarṭa sastuṁ chē.", "This shirt is cheap.", ["sastu", "sastun"]],
      ["i-want", "મારે ... જોઈએ", "mārē ... jōī'ē", "maa-ray ... jo-ee-ay", "I want / need ...", "phrase", "મારે આ જોઈએ.", "mārē ā jōī'ē.", "I want this.", ["mare joie", "maare joiye"]],
      ["money", "પૈસા", "paisā", "pai-saa", "money", "noun", "મારી પાસે પૈસા છે.", "mārī pāsē paisā chē.", "I have money.", ["paisa", "paise"]],
    ],
  },
  {
    title: "Choose an item",
    description: "Request and describe something in a shop.",
    unit: "Shopping and money",
    category: "shopping",
    difficulty: "beginner_2",
    items: [
      ["give", "આપો", "āpō", "aa-po", "give (polite command)", "verb", "મને એક થેલી આપો.", "manē ēka thēlī āpō.", "Give me one bag, please.", ["aapo", "apo"]],
      ["small", "નાનું", "nānuṁ", "naa-noon", "small", "adjective", "મને નાનું કપ આપો.", "manē nānuṁ kapa āpō.", "Give me a small cup.", ["nanu", "naanun"]],
      ["big", "મોટું", "mōṭuṁ", "moh-toon", "big", "adjective", "મને મોટું કદ જોઈએ.", "manē mōṭuṁ kada jōī'ē.", "I need a large size.", ["motu", "motun"]],
      ["color", "રંગ", "raṅga", "rung", "color", "noun", "તમને કયો રંગ ગમે છે?", "tamanē kayō raṅga gamē chē?", "Which color do you like?", ["rang", "rung"]],
      ["bag", "થેલી", "thēlī", "thay-lee", "bag", "noun", "મારે થેલી જોઈએ છે.", "mārē thēlī jōī'ē chē.", "I need a bag.", ["theli", "thaeli"]],
    ],
  },
  {
    title: "Bus, train, left, right",
    description: "Identify transport and basic directions.",
    unit: "Travel and directions",
    category: "travel",
    difficulty: "beginner_1",
    items: [
      ["bus", "બસ", "basa", "bus", "bus", "noun", "બસ ક્યારે આવશે?", "basa kyārē āvaśē?", "When will the bus come?", ["bus", "bas"]],
      ["train", "ટ્રેન", "ṭrēna", "train", "train", "noun", "ટ્રેન મોડી છે.", "ṭrēna mōḍī chē.", "The train is late.", ["train", "tren"]],
      ["station", "સ્ટેશન", "sṭēśana", "stay-shun", "station", "noun", "સ્ટેશન ક્યાં છે?", "sṭēśana kyāṁ chē?", "Where is the station?", ["station", "steshan"]],
      ["left", "ડાબે", "ḍābē", "daa-bay", "left", "adverb", "આગળ ડાબે વળો.", "āgaḷa ḍābē vaḷō.", "Turn left ahead.", ["dabe", "daabe"]],
      ["right", "જમણે", "jamaṇē", "juh-muh-nay", "right", "adverb", "પછી જમણે વળો.", "pachī jamaṇē vaḷō.", "Then turn right.", ["jamane", "jamne"]],
    ],
  },
  {
    title: "Find your way",
    description: "Follow a route and ask for help.",
    unit: "Travel and directions",
    category: "directions",
    difficulty: "beginner_2",
    items: [
      ["straight", "સીધા", "sīdhā", "see-dhaa", "straight", "adverb", "સીધા આગળ જાઓ.", "sīdhā āgaḷa jā'ō.", "Go straight ahead.", ["sidha", "seedha"]],
      ["near", "નજીક", "najīka", "nuh-jeek", "near", "adjective", "હોટેલ અહીં નજીક છે.", "hōṭala ahīṁ najīka chē.", "The hotel is near here.", ["najik", "nazeek"]],
      ["far", "દૂર", "dūra", "door", "far", "adjective", "એરપોર્ટ અહીંથી દૂર છે.", "ērapōrṭa ahīṁthī dūra chē.", "The airport is far from here.", ["dur", "door"]],
      ["stop", "અહીં રોકો", "ahīṁ rōkō", "uh-heen roh-ko", "stop here", "phrase", "મહેરબાની કરીને અહીં રોકો.", "maherabānī karīnē ahīṁ rōkō.", "Please stop here.", ["ahin roko", "ahi roko"]],
      ["help", "મદદ", "madada", "muh-dud", "help", "noun", "મને મદદ જોઈએ છે.", "manē madada jōī'ē chē.", "I need help.", ["madad", "madada"]],
    ],
  },
  {
    title: "How you feel",
    description: "Share basic emotions and states.",
    unit: "Feelings and common conversations",
    category: "feelings",
    difficulty: "beginner_1",
    items: [
      ["happy", "ખુશ", "khuśa", "khoosh", "happy", "adjective", "હું આજે ખુશ છું.", "huṁ ājē khuśa chuṁ.", "I am happy today.", ["khush", "khoosh"]],
      ["sad", "ઉદાસ", "udāsa", "oo-daas", "sad", "adjective", "તે આજે ઉદાસ છે.", "tē ājē udāsa chē.", "They are sad today.", ["udas", "udaas"]],
      ["tired", "થાકેલું", "thākēluṁ", "thaa-kay-loon", "tired", "adjective", "હું બહુ થાકેલો છું.", "huṁ bahu thākēlō chuṁ.", "I am very tired.", ["thakelu", "thaakelo"]],
      ["good", "સારું", "sāruṁ", "saa-roon", "good", "adjective", "આ વિચાર સારો છે.", "ā vicāra sārō chē.", "This idea is good.", ["saru", "saarun"]],
      ["bad", "ખરાબ", "kharāba", "khuh-raab", "bad", "adjective", "આજે હવામાન ખરાબ છે.", "ājē havāmāna kharāba chē.", "The weather is bad today.", ["kharab", "kharaab"]],
    ],
  },
  {
    title: "Keep a conversation going",
    description: "Confirm, decline, and handle confusion.",
    unit: "Feelings and common conversations",
    category: "conversation",
    difficulty: "beginner_1",
    items: [
      ["yes", "હા", "hā", "haa", "yes", "phrase", "હા, હું આવીશ.", "hā, huṁ āvīśa.", "Yes, I will come.", ["ha", "haa"]],
      ["no", "ના", "nā", "naa", "no", "phrase", "ના, આજે નહીં.", "nā, ājē nahīṁ.", "No, not today.", ["na", "naa"]],
      ["okay", "ઠીક છે", "ṭhīka chē", "theek chhay", "okay", "phrase", "ઠીક છે, ચાલો જઈએ.", "ṭhīka chē, cālō jaī'ē.", "Okay, let's go.", ["thik che", "theek chhe"]],
      ["understand", "હું સમજું છું", "huṁ samajuṁ chuṁ", "hoon suh-muh-joon chhoon", "I understand", "phrase", "હા, હું સમજું છું.", "hā, huṁ samajuṁ chuṁ.", "Yes, I understand.", ["hu samju chu", "hun samajun chhun"]],
      ["dont-understand", "મને સમજાતું નથી", "manē samajātuṁ nathī", "muh-nay sum-jaa-toon nuh-thee", "I do not understand", "phrase", "માફ કરશો, મને સમજાતું નથી.", "māpha karaśō, manē samajātuṁ nathī.", "Sorry, I do not understand.", ["mane samjatu nathi", "mane samajatu nathi"]],
    ],
  },
  {
    title: "Make plans with family",
    description: "Use short phrases in a family conversation.",
    unit: "Feelings and common conversations",
    category: "conversation",
    difficulty: "beginner_2",
    items: [
      ["come-here", "અહીં આવો", "ahīṁ āvō", "uh-heen aa-vo", "come here", "phrase", "મહેરબાની કરીને અહીં આવો.", "maherabānī karīnē ahīṁ āvō.", "Please come here.", ["ahin aavo", "ahi avo"]],
      ["sit", "બેસો", "bēsō", "bay-so", "sit", "verb", "અહીં બેસો.", "ahīṁ bēsō.", "Sit here.", ["beso", "baiso"]],
      ["wait", "રાહ જુઓ", "rāha ju'ō", "raah joo-o", "wait", "phrase", "બે મિનિટ રાહ જુઓ.", "bē miniṭa rāha ju'ō.", "Wait two minutes.", ["rah juo", "raah jovo"]],
      ["lets-go", "ચાલો જઈએ", "cālō jaī'ē", "chaa-lo juh-ee-ay", "let's go", "phrase", "ઠીક છે, ચાલો જઈએ.", "ṭhīka chē, cālō jaī'ē.", "Okay, let's go.", ["chalo jaiye", "chaalo jaie"]],
      ["call-later", "પછી ફોન કરજો", "pachī phōna karajō", "puh-chhee phone kuh-ruh-jo", "call later", "phrase", "તમે પછી ફોન કરજો.", "tamē pachī phōna karajō.", "Please call later.", ["pachi phone karjo", "pachhi fon karjo"]],
    ],
  },
];

const items: VocabularyItem[] = [];
const lessons: Lesson[] = lessonSeeds.map((lesson, index) => {
  const lessonNumber = String(index + 1).padStart(2, "0");
  const itemIds = lesson.items.map((seed) => {
    const [
      slug,
      gujarati,
      transliteration,
      pronunciation,
      english,
      partOfSpeech,
      exampleGujarati,
      exampleTransliteration,
      exampleEnglish,
      acceptedRomanVariants,
    ] = seed;
    const id = `gu-${lessonNumber}-${slug}`;
    items.push({
      id,
      gujarati,
      transliteration,
      pronunciation,
      english,
      partOfSpeech,
      exampleGujarati,
      exampleTransliteration,
      exampleEnglish,
      unit: lesson.unit,
      category: lesson.category,
      difficulty: lesson.difficulty,
      acceptedRomanVariants: [...acceptedRomanVariants],
      source: editorialSource,
      audio: syntheticAudio(id),
      reviewStatus: "needs_native_review",
    });
    return id;
  });

  return {
    id: `lesson-${lessonNumber}`,
    order: index + 1,
    unitId: `unit-foundation-${lesson.unit
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}`,
    unit: lesson.unit,
    category: lesson.category,
    title: lesson.title,
    description: lesson.description,
    difficulty: lesson.difficulty,
    objectives: [lesson.description],
    prerequisiteLessonIds:
      index > 0 ? [`lesson-${String(index).padStart(2, "0")}`] : [],
    itemIds,
    reviewItemIds: [],
    activities: itemIds.slice(0, 3).map((itemId, activityIndex) => {
      const seed = lesson.items[activityIndex];
      const kind = (["meaning", "listen", "typing"] as const)[activityIndex];
      return {
        id: `activity-${lessonNumber}-${activityIndex + 1}`,
        kind,
        itemId,
        prompt:
          kind === "typing"
            ? `Type “${seed[4]}” in Romanized Gujarati.`
            : kind === "listen"
              ? `Listen and choose the meaning of “${seed[1]}”.`
              : `What does “${seed[1]}” mean?`,
        answer: kind === "typing" ? seed[9][0] : seed[4],
      };
    }),
    dialogue: null,
    rolePlay: null,
    reviewStatus: "needs_native_review" as const,
  };
});

const units = [...new Set(lessons.map((lesson) => lesson.unitId))].map(
  (unitId, index) => {
    const unitLessons = lessons.filter((lesson) => lesson.unitId === unitId);
    return {
      id: unitId,
      order: index + 1,
      title: unitLessons[0].unit,
      description: `Build a practical foundation in ${unitLessons[0].unit.toLowerCase()}.`,
      outcome: unitLessons.at(-1)!.description,
      lessonIds: unitLessons.map((lesson) => lesson.id),
      finalRolePlayLessonId: null,
    };
  },
);

const conversationContent = buildConversationUnits([
  ...conversationUnitsA,
  ...conversationUnitsB,
]);
const allUnits = [...units, ...conversationContent.units];
const allLessons = [...lessons, ...conversationContent.lessons];
const allItems = [...items, ...conversationContent.items];

export const curriculum = {
  version: "2.0.0",
  locale: "gu-IN",
  transliterationStandard: "ISO 15919-style",
  units: allUnits,
  lessons: allLessons,
  items: allItems,
} satisfies Curriculum;

export const vocabularyById = new Map(
  curriculum.items.map((item) => [item.id, item]),
);

export const lessonsWithItems = curriculum.lessons.map((lesson) => ({
  ...lesson,
  items: lesson.itemIds.map((id) => vocabularyById.get(id)!),
}));
