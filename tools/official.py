import urllib.request as u
import urllib.parse as p
import re
import http.cookiejar

o = u.build_opener(u.HTTPCookieProcessor(http.cookiejar.CookieJar()))
o.addheaders = [
    (
        "User-Agent",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36",
    )
]
url = "https://tqa.rcpet.edu.tw/TEA_Exam/TEA03.aspx"


def page():
    return o.open(url, timeout=12).read().decode()


def post(s, year, ex=""):
    d = dict(re.findall('<input type="hidden" name="(.*?)" id=".*?" value="(.*?)"', s))
    a = "ctl00$ContentPlaceHolder1$"
    d.update(
        {
            a + "schyy": year,
            a + "exid": ex,
            "__EVENTTARGET": a + ("exid" if ex else "schyy"),
            "__EVENTARGUMENT": "",
        }
    )
    return o.open(url, p.urlencode(d).encode(), timeout=12).read().decode()


def opts(s):
    return re.findall(
        'value="([^"]+)">([^<]+)</option>',
        s.split('id="ctl00_ContentPlaceHolder1_exid"')[-1],
    )


import time
import os
import pathlib
import hashlib

root = pathlib.Path(os.environ["DATA"])
root.mkdir(exist_ok=True, parents=True)


def get(link):
    for i in range(3):
        try:
            b = o.open(link, timeout=14).read()
            if not b.startswith(b"%PDF"):
                raise ValueError("not PDF")
            h = hashlib.sha256(b).hexdigest()[:16]
            (root / (h + ".pdf")).write_bytes(b)
            return h
        except Exception as e:
            print(type(e), flush=True)
            time.sleep(2)
    return ""
