"""Build the offline P6 lesson assets from upstream data snapshots."""
import argparse
import gzip
import json
from pathlib import Path
import re
import shutil
import tarfile
import zipfile


def write_json(output, name, data):
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    (output / f"{name}.json.gz").write_bytes(gzip.compress(text.encode(), mtime=0))


def build_strokes(output, archive_path):
    groups = {}
    with tarfile.open(archive_path) as archive:
        license_file = archive.extractfile("package/APL/english/ARPHICPL.TXT")
        (output / "ARPHICPL.TXT").write_bytes(license_file.read())
        for member in archive:
            char = Path(member.name).stem
            if not (len(char) == 1 and member.name.endswith(".json") and member.isfile()):
                continue
            model = json.load(archive.extractfile(member))
            groups.setdefault(f"draw-{len(model['medians'])}", {})[char] = model["medians"]
            groups.setdefault(f"write-{ord(char) // 512}", {})[char] = model
    for name, models in groups.items():
        write_json(output, name, models)
    return sorted(groups)


def build_readings(output, archive_path):
    with zipfile.ZipFile(archive_path) as archive:
        readings = {}
        for line in archive.read("Unihan_Readings.txt").decode().splitlines():
            if "\tkVietnamese\t" in line:
                code, _, value = line.split("\t")
                readings[chr(int(code[2:], 16))] = value
        original = readings.copy()
        for line in archive.read("Unihan_Variants.txt").decode().splitlines():
            if "\tkTraditionalVariant\t" in line:
                code, _, variants = line.split("\t")
                char = chr(int(code[2:], 16))
                if char in original:
                    continue
                alternatives = {original.get(chr(int(match, 16))) for match in re.findall(r"U\+([0-9A-F]+)", variants)}
                alternatives.discard(None)
                if len(alternatives) == 1:
                    readings[char] = alternatives.pop()
    write_json(output, "han-viet", readings)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for source in ("strokes", "unihan", "cedict", "characters", "unicode-license", "character-license"):
        parser.add_argument(f"--{source}", required=True, type=Path)
    parser.add_argument("--output", default=Path("public/p6"), type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    groups = build_strokes(args.output, args.strokes)
    write_json(args.output, "stroke-index", groups)
    build_readings(args.output, args.unihan)
    character_info = {}
    with args.characters.open(encoding="utf-8") as rows:
        for line in rows:
            entry = json.loads(line)
            character_info[entry["character"]] = [entry["radical"], entry["decomposition"]]
    write_json(args.output, "character-info", character_info)
    shutil.copyfile(args.cedict, args.output / "cedict.txt.gz")
    shutil.copyfile(args.unicode_license, args.output / "UNICODE-LICENSE.txt")
    shutil.copyfile(args.character_license, args.output / "MAKEMEAHANZI-COPYING.txt")


if __name__ == "__main__":
    main()
