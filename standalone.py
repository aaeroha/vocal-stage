"""Compatibility command for the React + TypeScript offline build."""
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parent
subprocess.run(["node", str(root / "build.mjs"), "--standalone"], cwd=root, check=True)
generated = root / "Vocal-Stage-v3.0.html"
if len(sys.argv) > 1:
    output = Path(sys.argv[1]).resolve()
    if output != generated:
        shutil.copy2(generated, output)
