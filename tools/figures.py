"""Locate the source page and column for questions requiring visual context."""
import json
import os
import re
import unicodedata
from pathlib import Path
import pymupdf


def clean(text):
    return re.sub(r"[^\w]", "", unicodedata.normalize("NFKC", text))


def locate(paper):
    with pymupdf.open(Path(os.environ["DATA"]) / (paper["source"] + ".pdf")) as doc:
        for page in doc:
            w, h = page.rect.width, page.rect.height
            cols = 2 if w > 790 and w > h else 1
            words = [(pymupdf.Rect(wd[:4]) * page.rotation_matrix, wd[4])
                     for wd in page.get_text("words")]
            for col in range(cols):
                parts = [(box.x0,box.y0,word) for box,word in words if int(box.x0*cols/w)==col]
                text = clean("".join(word[2] for word in parts))
                nums = set()
                for x,y,word,*_ in parts:
                    m = re.match(r"^(\d{1,2})[.、]", unicodedata.normalize("NFKC",word))
                    if m and (x*cols/w-col)<0.22:
                        nums.add(int(m[1]))
                yield (page.number, col, cols, text, nums)


# Missing number glyphs in the text layer, checked against adjacent numbers.
verified = {"104-e646dbe7025c5013-4":[1,0,1], "096-8a9090aa8a054427-25":[4,0,1],
            "095-f76825ef1cef937c-5":[0,0,2],"095-f76825ef1cef937c-6":[0,0,2]}
figures = {}
for paper in json.loads(Path("public/bank.json").read_text()):
    pages = None
    for i, question in enumerate(paper["qs"]):
        t = question["t"]
        if not (not question["simple"] and (question["o"] or "數學" in paper["sub"]) or re.search("下圖|下表|如圖|右圖|原卷",t)):
            continue
        key = f'{paper["id"]}-{i}'
        if key in verified:
            figures[key] = verified[key]
            continue
        if pages is None:
            pages = list(locate(paper))
        n = question["n"]
        query = clean(t)
        def score(page):
            return (sum(query[j:j+5] in page[3] for j in range(0,len(query)-4,5)) + (n in page[4] if question["o"] else 0))
        best = max(pages,key=score)
        if not score(best):
            raise ValueError(key)
        page,col,cols,_,nums=best
        figures[key] = [page,col,cols]
Path("src/figures.json").write_text(json.dumps(figures, separators=(",",":")))
print(len(figures))
