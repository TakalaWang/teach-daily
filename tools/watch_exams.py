"""Compare the official PDF files with the bank. Only --publish creates issues."""

import argparse
import html
import json
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import urljoin, urlsplit

import official


def sessions(page, latest):
    codes = re.findall(r'<option\b[^>]*\bvalue="(\d{3,4})"', page)
    if not codes or max(int(code[:3]) for code in codes) < latest:
        raise ValueError("官方年度選單缺漏，請確認網站格式")
    # Include both sittings and late additions from the previous year.
    return sorted({code for code in codes if int(code[:3]) >= latest - 1})


def papers(page):
    rows = re.findall(r'<span id="[^"]*_sbid[^"]*">(.*?)</span>', page, re.S)
    rows = [row for row in rows if row.strip()]
    if not rows:
        raise ValueError("找不到官方試卷清單")
    for row in rows:
        links = re.findall(
            r"""href=['"]([^'"]+ShowPic[^'"]+)['"][^>]*title=['"]([^'"]+)['"]""", row
        )
        for link, title in links:
            if "考題" not in title and "試題" not in title:
                continue
            if "答案" in title:
                continue
            url = urljoin(official.url, html.unescape(link))
            if (
                urlsplit(url).netloc != urlsplit(official.url).netloc
                or urlsplit(url).scheme != "https"
            ):
                raise ValueError("非官方試卷網址")
            yield row.split("<")[0].strip(), url
            break
        else:
            raise ValueError("試卷連結或標題格式異常")


def scan(bank):
    known = {p["source"] for p in bank}
    latest = max(int(p["id"][:3]) for p in bank)
    page = official.page()
    results = {}
    for code in sessions(page, latest):
        form = official.post(page, code)
        groups = [(g, name) for g, name in official.opts(form) if g != "99"]
        if not groups:
            raise ValueError(f"{code} 找不到類科")
        for group, name in groups:
            listing = official.post(form, code, group)
            for subject, url in papers(listing):
                digest = official.get(url)
                if not digest:
                    raise ValueError(f"{code} {name} {subject} 無法下載試卷")
                if digest not in known:
                    results.setdefault(digest, []).append((code, name, subject))
            time.sleep(0.3)
        print(f"{code} 已檢查 {len(groups)} 個類科")
    return results


def issue_payload(found, issues, owner):
    seen = set()
    for issue in issues:
        if (
            issue["user"]["login"] == "github-actions[bot]"
            and "pull_request" not in issue
        ):
            seen.update(
                re.findall(r"<!-- exam:([a-f0-9]{16}) -->", issue["body"] or "")
            )
    fresh = {k: rows for k, rows in found.items() if k not in seen}
    if not fresh:
        return None
    lines = []
    for digest, rows in fresh.items():
        details = "、".join(
            f"{code} {group} {subject}" for code, group, subject in rows
        )
        # Do not let remote labels create mentions or Markdown links.
        details = re.sub(r"[^\w 、（）]", "", details)[:350]
        lines.append(f"- [ ] {details} （{digest}） <!-- exam:{digest} -->")
    codes = "、".join(sorted({row[0] for rows in fresh.values() for row in rows}))
    return {
        "title": f"[題庫] {codes} 發現 {len(fresh)} 份新增或修訂試卷",
        "assignees": [owner],
        "body": f"[官方歷屆試題]({official.url}) 有題庫尚未收錄的 PDF，請核對是否為新場次或修訂版。\n\n"
        + "\n".join(lines)
        + "\n\n請依[題庫更新手冊](https://github.com/TakalaWang/teach-daily/blob/main/docs/maintenance.md#題庫更新)核對答案、釋復、題圖與解析，完成測試後再發布。",
    }


def publish(found):
    repo = os.environ["GITHUB_REPOSITORY"]
    if repo != "TakalaWang/teach-daily":
        raise ValueError("Only the upstream repository can publish alerts")
    api = ["gh", "api", f"repos/{repo}/issues"]
    pages = subprocess.check_output(
        [
            *api,
            "--method",
            "GET",
            "--paginate",
            "--slurp",
            "-f",
            "state=all",
            "-f",
            "per_page=100",
        ]
    )
    payload = issue_payload(
        found, (i for page in json.loads(pages) for i in page), repo.split("/")[0]
    )
    if payload:
        created = json.loads(
            subprocess.check_output(
                [*api, "--input", "-"], input=json.dumps(payload).encode()
            )
        )
        print(created["html_url"])
        if not any(
            user["login"] == payload["assignees"][0] for user in created["assignees"]
        ):
            raise RuntimeError("Issue 已建立但未指派，請檢查權限")
    else:
        print("所有差異均已有通知")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    found = scan(json.loads(Path("public/bank.json").read_text()))
    print(f"未收錄的試卷檔案共 {len(found)} 份")
    if found and args.publish:
        publish(found)
