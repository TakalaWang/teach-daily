"""Build a searchable catalog from official question and answer sheets."""

import os
import re
import json
import subprocess
import pathlib
import pymupdf as pdf
from PIL import Image

P = pathlib.Path
root = P(os.environ["DATA"])
out = P("public")
(out / "original").mkdir(exist_ok=True)


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))


def text(h):
    path = root / (h + ".layout.txt")
    if not path.exists():
        doc = pdf.open(root / (h + ".pdf"))
        w = doc[0].rect.width
        args = (
            [
                ["-x", str(int(x)), "-W", str(int(w / 2)), "-y", "0", "-H", "2000"]
                for x in [0, w / 2]
            ]
            if w > 790 and w > doc[0].rect.height
            else [[]]
        )
        cols = [
            subprocess.check_output(
                ["pdftotext", "-layout", *arg, str(root / (h + ".pdf")), "-"],
                stderr=subprocess.DEVNULL,
            )
            .decode()
            .split("\f")
            for arg in args
        ]
        raw = "\n".join("\n".join(page) for page in zip(*cols))
        raw = raw.translate(
            str.maketrans("０１２３４５６７８９ＡＢＣＤ（）．", "0123456789ABCD().")
        )
        raw = re.sub(r"(?m)^\s*(?:[▽△]|\d{1,2})\s*$", "\n", raw)
        path.write_text(re.sub(r"\n\s*", "\n", raw).strip())
    return path.read_text()


def compact(s):
    return re.sub(r"(?<![a-zA-Z])\s+|\s+(?![a-zA-Z])", "", s).strip("▽△")


def images(h):
    path = root / (h + ".pdf")
    doc = pdf.open(path)
    folder = out / "original" / h
    folder.mkdir(exist_ok=True)
    for i, p in enumerate(doc):
        dest = folder / f"{i}.webp"
        if not dest.exists() and os.getenv("RENDER"):
            px = p.get_pixmap(matrix=pdf.Matrix(2, 2))
            Image.frombytes("RGB", (px.width, px.height), px.samples).save(
                dest, quality=80, method=2
            )
    return len(doc)


def answers(h):
    if not h:
        return []
    s = text(h)
    rows = re.findall(r"(?m)^答\s*案[ \t]*(.+)", s)
    a = []
    for line in rows:
        parts = re.sub(r"\s*([/、])\s*", r"\1", line).strip().split()
        a += [
            "".join(re.findall("[ABCD]", x)) or ("*" if "送" in x else "")
            for x in parts
        ]
    numbers = [
        int(n)
        for row in s.splitlines()
        if "題號" in row
        for n in re.findall(r"\d+", row)
    ]
    if numbers != list(range(1, len(a) + 1)):
        raise ValueError("題號與答案不符 " + h)
    return a


def questions(h, a, sub):
    s = text(h).replace("5 承上題", "5.承上題")
    s = re.sub(r"(?m)^[▲△▽▼◇★◆◎○\ue000-\uf8ff]$","",s)
    time = re.search(r"考試時間[：:]\s*(\d+)", s)
    mins = int(time[1]) if time else 100 if "國語" in sub else 80
    q = []

    def add(n, t, choices, ans, ctx="", simple=False, part=None):
        q.append(
            dict(
                n=n,
                part=part or ("選擇題" if choices else "非選擇題"),
                t=compact(t) or "請參閱原卷",
                o=choices if all(choices) else list("ABCD"),
                a=ans,
                c=compact(ctx),
                simple=simple,
            )
        )

    marks = list(re.finditer(r"(?m)^(\d{1,2})[.、](?!\d{2,}\s)", s))
    end = len(s)
    for m in re.finditer(
        r"(?m)^(?:第?[二三四貳參肆](?:部分)?[、.．]\s*)?(?:非選擇題|問答題|問答|非選擇|綜合題|寫作|作文|申論題)(?=[ (（：:、每共，])",
        s,
    ):
        if "綜合題" in m[0] and "皆為單選題" in s[m.start() : m.start() + 100]:
            continue
        if any(
            x.start() < m.start() and int(x[1]) >= max(3, len(a) - 2) for x in marks
        ):
            end = m.start()
            break
    by = {}
    for m in marks:
        if m.start() < end:
            by.setdefault(int(m[1]), m)
    mixed_choices = "國語文" in sub and "題號 26-35" in s
    if mixed_choices and len(a) == 25:
        a += [""] * 10
    if "試題舉例" in s[:130] or "例題 1." in s[:200]:
        for part in re.split(r"(?m)^例題 *[0-9]*[.]?", s)[1:]:
            ctx = ""
            if "(二)問答題\n命題內容參照" in part:
                part = part.replace("(二)問答題\n命題內容參照", "命題內容參照")
            for raw in re.split(r"(?m)(?=^命題內容參照)", part):
                if not raw.strip() or len(compact(raw)) < 24:
                    continue
                answer = re.search(r"正確答案 *([ABCD])", raw)
                main = re.split(r"認知層次|正確答案|評量目標|作文為涵蓋", raw)[0]
                if not main.strip():
                    continue
                main = re.sub(r"(?m)^題目[ \n]+", "", main)
                if "閱讀下文" in main:
                    ctx = ""
                bits = re.split(r"\([ABCD]\)", main)
                opts = (
                    [compact(x) for x in bits[1:5]]
                    if answer and len(bits) == 5
                    else (list("ABCD") if answer else [])
                )
                add(len(q) + 1, bits[0], opts, answer[1] if answer else "", ctx)
                ctx = bits[0]
        return mins, q
    if not a:
        raise ValueError("未能擷取答案 " + h)
    if end == len(s) and len(a) in by:
        for m in marks:
            if m.start() > by[len(a)].start() and int(m[1]) == 1:
                end = m.start()
                break
    ctx = {}
    for m in re.finditer(
        r"(?m)^([^\n]{0,50}?(?:閱讀|根據|依據|回答|請讀|下文|下列|題組|第|請依)[^\n]{0,40}?)?(\d{1,2})\s*[-~～至－─—]\s*(\d{1,2})\s*題[^\n]*",
        s[:end],
    ):
        x, y = int(m[2]), int(m[3])
        if x in by and x < y <= x + 10 and m.start() < by[x].start():
            for i in range(x, y + 1):
                ctx[i] = s[m.start() : by[x].start()]
    for n, ans in enumerate(a, 1):
        m = by.get(n)
        cut = by[n + 1].start() if n + 1 in by else end
        raw = s[m.end() : cut] if m and cut > m.start() else ""
        if n + 1 in ctx:
            raw = raw.split(ctx[n + 1])[0]
        raw = re.split(r"\n(?:閱讀下文|請閱讀|閱讀以下|依據下列情境|下列題組)", raw)[0]
        raw = re.split(r"\n(?:第貳部分、綜合題|二、(?:問答題|作文|非選擇題))",raw)[0]
        parts = re.split(r"\(\s*([ABCD])\s*\)", raw)
        complete = len(parts) == 9 and "".join(parts[1::2]) == "ABCD"
        opts = [compact(x) for x in parts[2::2]] if complete else ["A", "B", "C", "D"]
        safe = bool(
            complete
            and all(opts)
            and len(raw) < 650
            and not re.search(
                "下圖|附圖|右圖|圖中|下表|如圖|右表|�|[\ue000-\uf8ff]", raw
            )
            and "數學" not in sub
        )
        if (
            not ctx.get(n)
            and len(parts[0]) < 75
            and re.search("本文|文中|上文|承上|上述情境|上述案例", parts[0])
        ):
            safe = False
        if not all(opts):
            opts = list("ABCD")
        add(
            n,
            parts[0] if complete else "請開啟原卷，閱讀選擇題第 " + str(n) + " 題。",
            opts,
            ans,
            ctx.get(n, ""),
            safe,
            "綜合題" if mixed_choices and 26 <= n <= 35 else "選擇題",
        )
    essay = s[end:]
    writing = re.search(
        r"(?m)^(?:第?[二三四貳參肆](?:部分)?[、.．]\s*)?(?:寫作|作文)(?=[ (（：:、每共，])",
        essay,
    )
    if writing:
        essay = essay[: writing.start()]
    sections = re.split(
        r"(?m)(?=^(?:第?[二三四貳參肆](?:部分)?[、.．]\s*)?綜合題[ (（])", essay
    )
    for section in sections:
        part = "綜合題" if "綜合題" in section.split("\n", 1)[0] else "非選擇題"
        ms = list(re.finditer(r"(?m)^(\d{1,2})[.、]", section))
        bounds = re.search(r"題號\s*(\d+)\s*[-－~至]\s*(\d+)", section[:130])
        if bounds:
            chosen = {}
            for m in ms:
                if int(bounds[1]) <= int(m[1]) <= int(bounds[2]):
                    chosen.setdefault(m[1], m)
            ms = list(chosen.values())
        else:
            ordered = []
            for mark in ms:
                if int(mark[1]) == (
                    int(ordered[-1][1]) + 1
                    if ordered
                    else 1 + sum(not x["o"] for x in q)
                ):
                    ordered.append(mark)
            if ordered:
                ms = ordered
        if not ms and len(section) > 60:
            add(1, section, [], "", part=part)
        for i, m in enumerate(ms):
            block = section[
                m.end() : ms[i + 1].start() if i + 1 < len(ms) else len(section)
            ]
            context = section[: ms[0].start()]
            for z in re.finditer(r"閱讀下文後，回答 *(\d+)[-至](\d+) *題", section):
                if int(z[1]) <= int(m[1]) <= int(z[2]):
                    context = section[
                        z.start() : next(
                            (k.start() for k in ms if k[1] == z[1]), m.start()
                        )
                    ]
            add(int(m[1]), block.split("閱讀下文後，回答")[0], [], "", context, part=part)
    if writing:
        add(1, s[end + writing.start() :], [], "", part="寫作")
    return mins, q


papers = {}
for f in sorted(
    root.glob("*-*.json"),
    key=lambda f: int(f.stem.split("-")[0].ljust(4, "0")),
    reverse=True,
):
    y, g = f.stem.split("-")
    rows = json.loads(f.read_text())
    if y == "095" and g == "10" and not any("幼兒發展" in x[0] for x in rows):
        rows.append(["幼兒發展與輔導", "b8d1742e4f82bad5", "96b1bc8d1af85d23"])
    for row in rows:
        sub, h, *ans = row
        if h == "c635fb09910f8a9d" and y == "100":
            h, ans = "4ff9b442a255df9d", ["82e0a392a239d08b"]
        if h == "ed84b5f41d6105ac" and y == "102" and g == "10":
            h = "8ac782a6523fab5c"
        pid = y + "-" + h
        if pid in papers:
            if g not in papers[pid]["groups"]:
                papers[pid]["groups"].append(g)
            continue
        key = ans[0] if ans else ""
        a = answers(key)
        mins, qs = questions(h, a, sub)
        year = str(int(y[:3])) + " 年" + ("第" + y[3] + "次" if len(y) > 3 else "")
        papers[pid] = dict(
            id=pid,
            source=h,
            year=year,
            sub=sub,
            groups=[g],
            mins=mins,
            qs=qs,
            pages=images(h),
            key=key,
            keys=images(key) if key else 0,
        )
        print(
            y,
            g,
            sub,
            h,
            len(a),
            sum(x["simple"] for x in qs),
            sum(not x["o"] for x in qs),
            key,
            flush=True,
        )
for y, g, subject, n, a in json.loads(P("tools/rulings.json").read_text()):
    for p in papers.values():
        if (
            p["id"].startswith(y + "-")
            and (not g or g in p["groups"])
            and subject in p["sub"]
            and n <= len(p["qs"])
        ):
            q = p["qs"][n - 1]
            if q["o"]:
                q["a"] = a
                q["ruling"] = True
by_id = {p["id"]: p for p in papers.values()}
for key, changes in json.loads(P("tools/errata.json").read_text()).items():
    paper_id, index = key.rsplit("-", 1)
    questions = by_id[paper_id]["qs"]
    if int(index) == len(questions):
        questions.append(changes)
    else:
        questions[int(index)].update(changes)
save(out / "bank.json", list(papers.values()))
import csv

with open(out / "coverage.csv", "w", encoding="utf-8-sig", newline="") as fp:
    writer = csv.writer(fp)
    writer.writerow(
        [
            "場次",
            "科目",
            "類科",
            "版本",
            "選擇題",
            "有答案",
            "非選及綜合題作答欄",
            "釋復修正題號",
            "需對照原卷題號",
            "無答案題號",
            "試卷頁數",
            "答案檔",
        ]
    )
    for p in papers.values():
        qs = p["qs"]
        writer.writerow(
            [
                p["year"],
                p["sub"],
                "、".join(
                    {
                        "10": "幼兒園",
                        "21": "身障",
                        "22": "資優",
                        "30": "國小",
                        "40": "中等",
                    }[g]
                    for g in p["groups"]
                ),
                p["id"],
                sum(bool(x["o"]) for x in qs),
                sum(bool(x["a"]) for x in qs),
                sum(not x["o"] for x in qs),
                ",".join(str(x["n"]) for x in qs if x.get("ruling")),
                ",".join(str(x["n"]) for x in qs if x["o"] and not x["simple"]),
                ",".join(str(x["n"]) for x in qs if x["o"] and not x["a"]),
                p["pages"],
                p["key"],
            ]
        )
