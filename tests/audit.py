"""Lightweight static audit for SpendSmart. Run with: python tests/audit.py
No third-party packages required. JavaScript syntax is checked when Node.js is installed.
"""
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "index.html"

class MarkupAudit(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.scripts = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.ids.append(attrs["id"])
        if tag == "script" and attrs.get("src"):
            self.scripts.append(attrs["src"])

issues = []
parser = MarkupAudit()
parser.feed(HTML.read_text(encoding="utf-8"))

for item in sorted({x for x in parser.ids if parser.ids.count(x) > 1}):
    issues.append(f"Duplicate HTML id: {item}")

for src in parser.scripts:
    if not (ROOT / src).is_file():
        issues.append(f"Missing script referenced by index.html: {src}")

ids = set(parser.ids)
for js in sorted((ROOT / "js").glob("*.js")):
    source = js.read_text(encoding="utf-8")
    # Literal ID lookups can be checked statically; computed IDs are intentionally skipped.
    refs = set(re.findall(r"(?:U\.)?\$\(['\"]([^'\"]+)['\"]\)", source))
    for ref in sorted(refs - ids):
        issues.append(f"{js.relative_to(ROOT)} references missing HTML id: {ref}")

node = shutil.which("node")
if node:
    for js in sorted((ROOT / "js").glob("*.js")):
        result = subprocess.run([node, "--check", str(js)], capture_output=True, text=True)
        if result.returncode:
            issues.append(f"JavaScript syntax error in {js.relative_to(ROOT)}: {(result.stderr or result.stdout).strip()}")
else:
    print("NOTE: Node.js not found; JavaScript syntax checks were skipped.")

if issues:
    print(f"SpendSmart audit failed: {len(issues)} issue(s)")
    for issue in issues:
        print(" -", issue)
    sys.exit(1)

print(f"SpendSmart static audit passed: {len(parser.ids)} HTML IDs checked, {len(parser.scripts)} script paths checked, {len(list((ROOT / 'js').glob('*.js')))} JavaScript files inspected.")
print("Note: static checks do not replace interactive browser testing across devices and browsers.")
