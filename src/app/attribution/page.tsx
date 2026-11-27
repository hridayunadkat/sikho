import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

const sources = [
  {
    name: "VocabFreq Gujarati frequency list",
    url: "https://huggingface.co/datasets/vocabradar/VocabFreq",
    license: "MIT",
    use: "Evaluated for vocabulary prioritization; raw data is not shipped.",
  },
  {
    name: "Kaikki Gujarati / Wiktionary",
    url: "https://kaikki.org/dictionary/Gujarati/index.html",
    license: "CC BY-SA (verify the current dump terms before importing)",
    use: "Reference source evaluated for meanings and inflections; no bulk dump is bundled.",
  },
  {
    name: "Gujarati Lexicon MCP",
    url: "https://github.com/aarshbharat/gujarati-lexicon-mcp",
    license: "MIT code; Wiktionary-derived data is CC BY-SA",
    use: "Evaluated as a cleaned dictionary pipeline.",
  },
  {
    name: "OpenSLR 78 Gujarati speech",
    url: "https://openslr.org/78/",
    license: "CC BY-SA 4.0",
    use: "Not bundled. Recordings require exact transcript matching and attribution.",
  },
  {
    name: "AI4Bharat IndicVoices",
    url: "https://huggingface.co/datasets/ai4bharat/IndicVoices",
    license: "CC BY 4.0 with gated access conditions",
    use: "Not bundled. Access requires accepting the repository conditions.",
  },
  {
    name: "AI4Bharat Rasa",
    url: "https://huggingface.co/datasets/ai4bharat/Rasa",
    license: "CC BY 4.0",
    use: "Gujarati female and male recordings used to train the bundled neural speech model.",
  },
  {
    name: "Indic Tiny TTS: Gujarati",
    url: "https://huggingface.co/sulabhkatiyar/indic-tiny-tts-gujarati",
    license: "CC BY 4.0 model, MIT code and vocoder",
    use: "Used locally to generate bundled neural Gujarati speech with the female learner voice and male dialogue-partner voice. The output is synthetic, not a native-speaker recording.",
  },
];

export default function AttributionPage() {
  return (
    <main className="page">
      <header className="mb-7 flex items-center gap-3">
        <Link href="/profile" className="grid size-11 place-items-center rounded-full"><ArrowLeft /></Link>
        <div>
          <p className="eyebrow">Transparency</p>
          <h1 className="text-3xl font-black">Sources & licenses</h1>
        </div>
      </header>
      <div className="mb-6 rounded-2xl bg-[color-mix(in_srgb,var(--yellow)_20%,var(--surface))] p-4 text-sm leading-6">
        The initial lesson text is project-authored under CC0 and is marked as needing
        native-speaker review. No native review or pronunciation assessment is claimed.
      </div>
      <div className="grid gap-4">
        {sources.map((source) => (
          <article className="card p-5" key={source.name}>
            <h2 className="font-black">{source.name}</h2>
            <p className="mt-1 text-xs font-bold text-teal">{source.license}</p>
            <p className="mt-3 text-sm leading-6 text-muted">{source.use}</p>
            <a className="mt-3 inline-flex items-center gap-1 text-sm font-black text-teal" href={source.url} target="_blank" rel="noreferrer">
              View source <ExternalLink size={14} />
            </a>
          </article>
        ))}
      </div>
      <section className="mt-8 text-sm leading-6 text-muted">
        <h2 className="mb-2 font-black text-foreground">Pronunciation note</h2>
        <p>
          Beginner-friendly English spellings are approximations. Gujarati contrasts
          such as dental versus retroflex consonants do not have exact English
          equivalents. ISO-style transliteration is shown separately.
        </p>
      </section>
    </main>
  );
}
