"""Generate packaged MP3s for repository-authored lessons with Edge TTS."""
import argparse
import asyncio
import json
from pathlib import Path
import re
import subprocess

import edge_tts


async def generate(only, workers):
    command = ["node", "--disable-warning=ExperimentalWarning", "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
               "--experimental-strip-types", "scripts/p8-audio-jobs.mjs"]
    result = subprocess.run(command, capture_output=True, check=True)
    # Older lesson data may log counts during import, before the jobs JSON.
    jobs = json.loads(result.stdout.decode("utf-8").splitlines()[-1])
    destination = Path("public/p8")
    destination.mkdir(exist_ok=True)
    manifest_path = Path("src/lib/content/study-audio.json")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8-sig"))
    semaphore = asyncio.Semaphore(workers)
    failures = []

    async def one(key, clip):
        if not re.fullmatch(r"[a-zA-Z0-9_-]+", key) or not clip["text"].strip():
            return
        path = destination / f"{key}.mp3"
        if manifest.get(key) == clip and path.is_file() and path.stat().st_size > 100:
            return
        temporary = path.with_suffix(".tmp")
        async with semaphore:
            for retry in range(2):
                try:
                    await edge_tts.Communicate(clip["text"], clip["voice"], receive_timeout=20).save(str(temporary))
                    if temporary.stat().st_size <= 100:
                        raise ValueError("Empty audio")
                    temporary.replace(path)
                    manifest[key] = clip
                    return
                except Exception as error:
                    if not retry:
                        await asyncio.sleep(1)
                    else:
                        failures.append((key, type(error).__name__))
                finally:
                    temporary.unlink(missing_ok=True)

    await asyncio.gather(*(one(key, clip) for key, clip in jobs.items() if not only or only.search(key)))
    pending = manifest_path.with_suffix(".tmp")
    pending.write_text(json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    pending.replace(manifest_path)
    print(f"Packaged {len(manifest)} clips. Failed: {len(failures)}")
    if failures:
        print(failures[:10])
        raise SystemExit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", type=re.compile)
    parser.add_argument("--workers", type=int, default=4, choices=range(1, 9))
    arguments = parser.parse_args()
    asyncio.run(generate(arguments.only, arguments.workers))
