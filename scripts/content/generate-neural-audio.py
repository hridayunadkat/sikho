"""Incrementally generate bundled Gujarati MP3s with Indic Tiny TTS."""

import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

os.environ.setdefault("HF_HUB_DISABLE_IMPLICIT_TOKEN", "1")

from huggingface_hub import snapshot_download

MODEL_ID = "sulabhkatiyar/indic-tiny-tts-gujarati"
GENERATION_VERSION = 2


def asset_hash(text: str, voice: str) -> str:
    source = f"{GENERATION_VERSION}\0{MODEL_ID}\0{voice}\0{text}"
    return hashlib.sha256(source.encode("utf-8")).hexdigest()


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: generate-neural-audio.py INPUT_JSON OUTPUT_DIR")

    input_path = Path(sys.argv[1])
    output_directory = Path(sys.argv[2])
    output_directory.mkdir(parents=True, exist_ok=True)
    assets = json.loads(input_path.read_text(encoding="utf-8"))["assets"]
    manifest_path = output_directory / "manifest.json"
    previous_manifest = (
        json.loads(manifest_path.read_text(encoding="utf-8"))
        if manifest_path.exists()
        else {}
    )
    previous_assets = previous_manifest.get("assets", {})

    pending = []
    manifest_assets = {}
    for asset in assets:
        filename = asset["filename"]
        digest = asset_hash(asset["text"], asset["voice"])
        mp3_path = output_directory / filename
        existing = previous_assets.get(filename, {})
        if (
            existing.get("hash") == digest
            and mp3_path.exists()
            and mp3_path.stat().st_size > 1_000
        ):
            manifest_assets[filename] = existing
        else:
            pending.append({**asset, "hash": digest})

    if pending:
        model_directory = snapshot_download(
            MODEL_ID,
            ignore_patterns=["*.safetensors", "samples/*"],
        )
        sys.path.insert(0, model_directory)
        from indic_tiny_tts import TinyTTSOnnx

        tts = TinyTTSOnnx.from_pretrained(model_directory, threads=1)
        with tempfile.TemporaryDirectory() as temporary_directory:
            temporary_path = Path(temporary_directory)
            for index, asset in enumerate(pending, start=1):
                wav_path = temporary_path / f"{index}.wav"
                mp3_path = output_directory / asset["filename"]
                waveform = tts.synthesize(
                    asset["text"],
                    voice=asset["voice"],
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
                manifest_assets[asset["filename"]] = {
                    "hash": asset["hash"],
                    "voice": asset["voice"],
                    "bytes": mp3_path.stat().st_size,
                }
                if index % 25 == 0 or index == len(pending):
                    print(
                        f"Generated {index}/{len(pending)} changed audio assets",
                        flush=True,
                    )

    manifest = {
        "generationVersion": GENERATION_VERSION,
        "engine": "Indic Tiny TTS: Gujarati",
        "model": MODEL_ID,
        "voices": ["female", "male"],
        "kind": "synthetic_neural",
        "modelLicense": "CC-BY-4.0",
        "codeLicense": "MIT",
        "trainingData": "AI4Bharat Rasa Gujarati voices (CC-BY-4.0)",
        "assetCount": len(assets),
        "assets": dict(sorted(manifest_assets.items())),
    }
    manifest_path.write_text(
        json.dumps(manifest, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"Audio ready: {len(assets) - len(pending)} unchanged, "
        f"{len(pending)} generated.",
        flush=True,
    )


if __name__ == "__main__":
    main()
