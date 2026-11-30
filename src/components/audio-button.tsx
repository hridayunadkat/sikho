"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  autoPlay = false,
}: {
  text: string;
  label: string;
  src?: string | null;
  showSlow?: boolean;
  autoPlay?: boolean;
}) {
  const [state, setState] = useState<AudioState>("idle");
  const [source, setSource] = useState<"synthetic" | "device" | null>(null);
  const [hasBrowserVoice, setHasBrowserVoice] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const stopCurrent = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  }, []);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const refresh = () => setHasBrowserVoice(Boolean(findGujaratiVoice()));
    refresh();
    speechSynthesis.addEventListener("voiceschanged", refresh);
    return () => speechSynthesis.removeEventListener("voiceschanged", refresh);
  }, []);

  useEffect(() => stopCurrent, [stopCurrent]);

  const play = useCallback(
    async (slow = false) => {
      stopCurrent();
      setState("loading");
      setSource(null);
      if (src) {
        try {
          const bundledAudio = new Audio(src);
          audioRef.current = bundledAudio;
          bundledAudio.playbackRate = slow ? 0.75 : 1;
          bundledAudio.onended = () => {
            audioRef.current = null;
            setState("idle");
          };
          bundledAudio.onerror = () => {
            audioRef.current = null;
            setState("unavailable");
          };
          await bundledAudio.play();
          setSource("synthetic");
          setState("playing");
          return;
        } catch {
          audioRef.current = null;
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
          audioRef.current = audio;
          objectUrlRef.current = url;
          audio.playbackRate = slow ? 0.75 : 1;
          audio.onended = () => {
            audioRef.current = null;
            objectUrlRef.current = null;
            setState("idle");
            URL.revokeObjectURL(url);
          };
          audio.onerror = () => {
            audioRef.current = null;
            objectUrlRef.current = null;
            URL.revokeObjectURL(url);
            setState("unavailable");
          };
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
    [src, stopCurrent, text],
  );

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setTimeout(() => void play(false), 0);
    return () => window.clearTimeout(timer);
  }, [autoPlay, play]);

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
