import re
import os
import time
import json
from official import page, post, opts, get, root

s = page()
for year in re.findall(r'<option value="(\d+)">', s)[:: int(os.getenv("STEP", "1"))]:
    if len(list(root.glob(year + "-*.json"))) == 5:
        continue
    t = post(s, year)
    for group, name in opts(t):
        dest = root / f"{year}-{group}.json"
        if group == "99" or dest.exists():
            continue
        v = post(t, year, group)
        rows = []
        for span in re.findall(r'<span id="[^"]*_sbid[^"]*">(.*?)</span>', v, re.S):
            links = re.findall("href='([^']+ShowPic[^']+)'", span)
            if not links:
                continue
            rows.append([span.split("<")[0].strip(), *[get(a) for a in links]])
        print(year, group, len(rows), flush=True)
        if rows and all(all(row) for row in rows):
            dest.write_text(json.dumps(rows, ensure_ascii=False))
        time.sleep(0.3)
