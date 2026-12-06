from argparse import ArgumentParser
from base64 import b64encode
from collections import Counter
from io import BytesIO
import json
from pathlib import Path
import re

from PIL import Image

parser = ArgumentParser()
parser.add_argument("source", type=Path, help="food-icons directory containing foods.json and transparent/")
source = parser.parse_args().source
public = Path(__file__).resolve().parents[1] / "public"
manifest = json.loads((source / "foods.json").read_text(encoding="utf-8-sig"))
names = Counter(item["zh"] for item in manifest)
by_name = {item["zh"]: item["file"] for item in manifest}
foods = re.findall(r'^\s*\["([a-z0-9-]+)","([^"]+)",', (public / "foods.mjs").read_text(encoding="utf-8"), re.M)
if len(foods) != 61 or len({food_id for food_id, _ in foods}) != 61:
    raise SystemExit(f"Expected 61 distinct food records, found {len(foods)}")
missing = [(food_id, name) for food_id, name in foods if names[name] != 1]
if missing:
    raise SystemExit(f"Expected one exact Chinese name match for each food: {missing}")

mapping = {food_id: Path(by_name[name]).with_suffix(".png").name for food_id, name in foods}
expected = {
    "white-rice": "white_rice_cooked.png", "brown-rice": "brown_rice_cooked.png",
    "hard-boiled-egg": "egg_boiled.png", "broccoli-cooked": "broccoli_boiled.png",
    "cooked-oatmeal": "oatmeal.png", "cooked-salmon": "salmon_cooked.png",
    "carrot": "carrot_raw.png", "cheddar-cheese": "cheddar_cheese.png",
}
if any(mapping.get(food_id) != filename for food_id, filename in expected.items()):
    raise SystemExit("A known food image mapping did not match")
objects = {"PLATE": "white_plate.png", "BASKET": "vegetable_basket.png"}
source_paths = {key: source / "transparent" / filename for key, filename in (mapping | objects).items()}
for path in source_paths.values():
    if not path.is_file():
        raise SystemExit(f"Missing {path}")

def compress(path, size, quality):
    with Image.open(path) as original:
        image = original.convert("RGBA")
        image.thumbnail((size, size), Image.Resampling.LANCZOS)
        centered = Image.new("RGBA", (size, size))
        centered.paste(image, ((size-image.width)//2, (size-image.height)//2))
        output = BytesIO()
        centered.save(output, format="WEBP", quality=quality, method=6)
        return output.getvalue()

encoded = {key: compress(path, 512, 82) if key in objects else compress(path, 160, 78)
           for key, path in source_paths.items()}
folder = public / "assets" / "icons"
folder.mkdir(parents=True, exist_ok=True)
for key, data in encoded.items():
    (folder / source_paths[key].with_suffix(".webp").name).write_bytes(data)

def uri(key):
    return "data:image/webp;base64," + b64encode(encoded[key]).decode("ascii")

lines = [
    '// Generated with scripts/build-food-images.py.',
    'import {foodById} from "./foods.mjs";',
    'import {foodIcon} from "./food-icons.mjs";',
    "",
    "export const ICONS = {",
]
lines.extend(f'  "{food_id}": "{uri(food_id)}",' for food_id, _ in foods)
lines.extend([
    "};",
    f'export const PLATE = "{uri("PLATE")}";',
    f'export const BASKET = "{uri("BASKET")}";',
    "",
    "export function iconFor(id) {",
    "  if (!Object.hasOwn(ICONS,id)) return foodById[id] ? foodIcon(foodById[id]) : document.createTextNode(\"\");",
    '  const image=document.createElement("img");',
    "  image.src=ICONS[id];",
    "  image.alt=foodById[id].name;",
    "  image.draggable=false;",
    "  return image;",
    "}",
])
(public / "food-images.mjs").write_text("\n".join(lines)+"\n", encoding="utf-8")
print(f"{len(mapping)}/61 matched + {len(objects)} props; {sum(map(len, encoded.values())):,} compressed bytes")

