"""Find files missing from the individual paper links."""

import re
import json
import hashlib
from official import page, post, root, o

import zipfile

s = page()

for f in sorted(root.glob("*-10.json")):
    year = f.stem.split("-")[0]
    dest = root / (year + ".zip")
    if not dest.exists():
        try:
            v = post(post(s, year), year, "99")
            links = re.findall("href='([^']+ShowPic[^']+)'", v)
            b = o.open(links[-1], timeout=60).read()
            if b[:2] == b"PK":
                dest.write_bytes(b)
        except Exception as e:
            print(year, type(e), flush=True)
            continue
    known = set(
        h
        for p in root.glob(year + "-*.json")
        for row in json.loads(p.read_text())
        for h in row[1:]
    )
    if not dest.exists():
        continue
    z = zipfile.ZipFile(dest)
    for name in z.namelist():
        b = z.read(name)
        if not b.startswith(b"%PDF"):
            continue
        h = hashlib.sha256(b).hexdigest()[:16]
        if h in known:
            continue
        (root / (h + ".pdf")).write_bytes(b)
        try:
            n = name.encode("cp437").decode("big5")
        except:
            n = name
        print(year, h, n, flush=True)
