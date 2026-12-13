import re
import json
from official import page, post, root, get, url
import official

official.url = url.replace("TEA03", "TEA04")
s = page()
for y in re.findall(r'value="(\d{3})">', s):
    if (root / f"ap{y}.json").exists():
        continue
    v = post(s, y)
    links = re.findall("href=['\"]([^'\"]+ShowPic[^'\"]+)['\"]", v)
    print(y, len(links), flush=True)
    if links:
        ids = [get(a) for a in links]
        if all(ids):
            (root / f"ap{y}.json").write_text(json.dumps(ids))
