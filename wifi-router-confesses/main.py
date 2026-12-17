import os
from pathlib import Path

LINE = "The 9:47 drop isn't a glitch; it's a grudge from buffering Cats twice."

output_dir = Path(os.environ.get("OUTPUT_DIR", "/output"))
output_dir.mkdir(parents=True, exist_ok=True)
(output_dir / "entry.txt").write_text(LINE + "\n", encoding="utf-8")
