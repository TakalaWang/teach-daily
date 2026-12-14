import json
import os
import unittest
from unittest.mock import patch

import watch_exams as watch


ROW = """<span id="x_sbid_1">數學<br>
<a href='https://tqa.rcpet.edu.tw/TEA_Exam/ShowPicOut2.aspx?p=1' title='數學考題'>PDF</a>
<a href='https://tqa.rcpet.edu.tw/TEA_Exam/ShowPicOut2.aspx?p=2' title='數學參考答案'>PDF</a>
</span><span id="x_sbid_2"></span>"""
NEW = "0123456789abcdef"
FOUND = {NEW: [("1162", "國小", "數學")]}


class ExamWatch(unittest.TestCase):
    def test_both_sessions_and_previous_year(self):
        page = "".join(
            f'<option value="{c}">' for c in ("113", "114", "1151", "1152", "116")
        )
        self.assertEqual(watch.sessions(page, 115), ["114", "1151", "1152", "116"])

    def test_reject_missing_or_broken_catalogue(self):
        with self.assertRaises(ValueError):
            watch.sessions("", 115)
        for listing in (
            "",
            ROW.replace("數學考題", "答案"),
            ROW.replace("tqa.rcpet.edu.tw", "example.com"),
        ):
            with self.assertRaises(ValueError):
                list(watch.papers(listing))

    def test_only_paper_link(self):
        self.assertEqual(
            list(watch.papers(ROW)),
            [("數學", "https://tqa.rcpet.edu.tw/TEA_Exam/ShowPicOut2.aspx?p=1")],
        )

    def test_same_year_shared_pdf_and_revised_file(self):
        bank = [{"source": "known", "id": "115-known"}]
        with (
            patch.object(watch.official, "page", return_value='<option value="115">'),
            patch.object(
                watch.official,
                "opts",
                return_value=[("10", "幼兒園"), ("30", "國小"), ("99", "全部")],
            ),
            patch.object(watch.official, "post", return_value=ROW),
            patch.object(
                watch.official, "get", side_effect=["known", "known", NEW, NEW]
            ),
            patch.object(watch.time, "sleep"),
        ):
            self.assertEqual(watch.scan(bank), {})
            self.assertEqual(
                watch.scan(bank),
                {NEW: [("115", "幼兒園", "數學"), ("115", "國小", "數學")]},
            )

    def test_closed_issue_deduplication_and_later_additions(self):
        old = watch.issue_payload(FOUND, [], "TakalaWang")
        issue = {
            "user": {"login": "github-actions[bot]"},
            "state": "closed",
            "body": old["body"],
        }
        self.assertIsNone(watch.issue_payload(FOUND, [issue], "TakalaWang"))
        later = watch.issue_payload(
            {**FOUND, "fedcba9876543210": [("1162", "中等", "國文")]},
            [issue],
            "TakalaWang",
        )
        self.assertNotIn(NEW, later["body"])
        self.assertIn("國文", later["body"])
        issue["user"]["login"] = "someone"
        self.assertEqual(watch.issue_payload(FOUND, [issue], "TakalaWang"), old)

    @patch.dict(os.environ, GITHUB_REPOSITORY="TakalaWang/teach-daily")
    @patch("watch_exams.subprocess.check_output")
    def test_assign_issue_to_owner(self, gh):
        gh.side_effect = [
            b"[[]]",
            b'{"assignees":[{"login":"TakalaWang"}],"html_url":"test"}',
        ]
        watch.publish(FOUND)
        self.assertEqual(
            json.loads(gh.call_args.kwargs["input"])["assignees"], ["TakalaWang"]
        )
