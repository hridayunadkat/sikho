"use client";

import { useCallback, useEffect, useState } from "react";
import { Gauge, LoaderCircle, Volume2, VolumeX } from "lucide-react";

type AudioState = "idle" | "loading" | "playing" | "unavailable";

function findGujaratiVoice() {
  if (!("speechSynthesis" in window)) return undefined;
  return speechSynthesis
    .getVoices()
    .find((voice) => voice.lang.toLowerCase().startsWith("gu"));
}

export function AudioButton({
  text,
  label,
  src,
  showSlow = false,
}: {
  text: string;
  label: string;
  src?: string | null;
  showSlow?: boolean;
}) {
  const [state, setState] = useState<AudioState>("idle");
  const [source, setSource] = useState<"synthetic" | "device" | null>(null);
  const [hasBrowserVoice, setHasBrowserVoice] = useState(false);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const refresh = () => setHasBrowserVoice(Boolean(findGujaratiVoice()));
    refresh();
    speechSynthesis.addEventListener("voiceschanged", refresh);
    return () => speechSynthesis.removeEventListener("voiceschanged", refresh);
  }, []);

  const play = useCallback(
    async (slow = false) => {
      setState("loading");
      setSource(null);
      if (src) {
        try {
          const bundledAudio = new Audio(src);
          bundledAudio.playbackRate = slow ? 0.75 : 1;
          bundledAudio.onended = () => setState("idle");
          bundledAudio.onerror = () => setState("unavailable");
          await bundledAudio.play();
          setSource("synthetic");
          setState("playing");
          return;
        } catch {
          // Continue to configured or device voices if the bundled file is missing.
        }
      }
      try {
        const response = await fetch(
          `/api/audio?text=${encodeURIComponent(text)}&speed=${slow ? "slow" : "normal"}`,
        );
        if (response.ok) {
          setSource("synthetic");
          const url = URL.createObjectURL(await response.blob());
          const audio = new Audio(url);
          audio.playbackRate = slow ? 0.75 : 1;
          audio.onended = () => {
            setState("idle");
            URL.revokeObjectURL(url);
          };
          audio.onerror = () => setState("unavailable");
          await audio.play();
          setState("playing");
          return;
        }
      } catch {
        // A configured server voice is optional; try a verified local gu-* voice.
      }

      const voice = findGujaratiVoice();
      if (voice) {
        setSource("device");
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "gu-IN";
        utterance.voice = voice;
        utterance.rate = slow ? 0.72 : 0.92;
        utterance.onend = () => setState("idle");
        utterance.onerror = () => setState("unavailable");
        speechSynthesis.speak(utterance);
        setState("playing");
      } else {
        setState("unavailable");
      }
    },
    [src, text],
  );

  const Icon =
    state === "loading" ? LoaderCircle : state === "unavailable" ? VolumeX : Volume2;

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        className="grid size-11 place-items-center rounded-full border bg-[var(--surface)] text-teal"
        style={{ borderColor: "var(--border)" }}
        onClick={() => void play(false)}
        aria-label={state === "unavailable" ? `${label}; audio unavailable` : label}
        title={
          state === "unavailable" && !hasBrowserVoice
            ? "Gujarati audio is not configured and no Gujarati device voice was found."
            : "Synthetic audio when configured"
        }
      >
        <Icon className={state === "loading" ? "animate-spin" : ""} size={20} />
      </button>
      {showSlow && (
        <button
          type="button"
          className="grid size-11 place-items-center rounded-full text-muted"
          onClick={() => void play(true)}
          aria-label={`${label} slowly`}
          title="Play slowly"
        >
          <Gauge size={20} />
        </button>
      )}
      {source && (
        <span className="text-[.6rem] font-bold uppercase text-muted">
          {source === "synthetic" ? "Synthetic" : "Device voice"}
        </span>
      )}
      {state === "unavailable" && (
        <span className="text-[.6rem] font-bold uppercase text-brand">
          Audio unavailable
        </span>
      )}
    </span>
  );
}
