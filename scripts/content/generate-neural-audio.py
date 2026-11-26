"""Generate bundled Gujarati MP3s with the Indic Tiny TTS neural model."""

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

os.environ.setdefault("HF_HUB_DISABLE_IMPLICIT_TOKEN", "1")

from huggingface_hub import snapshot_download

MODEL_ID = "sulabhkatiyar/indic-tiny-tts-gujarati"


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: generate-neural-audio.py INPUT_JSON OUTPUT_DIR")

    input_path = Path(sys.argv[1])
    output_directory = Path(sys.argv[2])
    output_directory.mkdir(parents=True, exist_ok=True)
    items = json.loads(input_path.read_text(encoding="utf-8"))

    model_directory = snapshot_download(
        MODEL_ID,
        ignore_patterns=["*.safetensors", "samples/*"],
    )
    sys.path.insert(0, model_directory)
    from indic_tiny_tts import TinyTTSOnnx

    tts = TinyTTSOnnx.from_pretrained(model_directory, threads=1)

    with tempfile.TemporaryDirectory() as temporary_directory:
        temporary_path = Path(temporary_directory)
        for index, item in enumerate(items, start=1):
            for kind in ("word", "example"):
                wav_path = temporary_path / f"{item['id']}-{kind}.wav"
                mp3_path = output_directory / f"{item['id']}-{kind}.mp3"
                waveform = tts.synthesize(
                    item[kind],
                    voice="female",
                    seed=0,
                )
                tts.save_wav(waveform, str(wav_path))
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-loglevel",
                        "error",
                        "-i",
                        str(wav_path),
                        "-af",
                        "loudnorm=I=-18:TP=-2:LRA=7",
                        "-codec:a",
                        "libmp3lame",
                        "-b:a",
                        "64k",
                        str(mp3_path),
                    ],
                    check=True,
                )
            print(f"Generated {index}/{len(items)} neural entries", flush=True)

    manifest = {
        "engine": "Indic Tiny TTS: Gujarati",
        "model": MODEL_ID,
        "voice": "female",
        "kind": "synthetic_neural",
        "modelLicense": "CC-BY-4.0",
        "codeLicense": "MIT",
        "trainingData": "AI4Bharat Rasa Gujarati voices (CC-BY-4.0)",
        "itemCount": len(items),
    }
    (output_directory / "manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
