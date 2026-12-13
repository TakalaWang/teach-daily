import { expect, it } from "vitest";
import { recordTime, duration } from "./timing";
import type { Round } from "./study";
const exam: Round = {
  id: "r",
  ids: ["a", "b"],
  i: 0,
  title: "模擬考",
  start: 1000,
  deadline: 61000,
  seconds: {},
  picks: {},
  checked: {},
};
it("切題、跳過、重返、還原進度都不重複累計", () => {
  const a = recordTime(exam, 11700);
  const b = recordTime({ ...a, i: 1 }, 21400);
  const again = recordTime({ ...structuredClone(b), i: 0 }, 26000);
  expect(again.seconds).toEqual({ a: 15, b: 10 });
  expect(recordTime(again, 26000).seconds).toEqual(again.seconds);
});
it("倒數結束後不追加背景時間", () => {
  expect(recordTime(exam, 92000).seconds).toEqual({ a: 60 });
  expect(duration(6001)).toBe("100:01");
  expect(duration(8)).toBe("00:08");
});
