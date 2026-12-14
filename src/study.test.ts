import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import {
  indexBank,
  mark,
  daily,
  review,
  empty,
  prompt,
  type Paper,
  type Attempt,
} from "./study";
import locations from "./figures.json";
import { apply } from "./sync";
const papers: Paper[] = JSON.parse(readFileSync("./public/bank.json", "utf8"));
const qs = indexBank(papers);
describe("官方題庫", () => {
  it("全部場次與唯一題號", () => {
    expect(new Set(papers.map((p) => p.year)).size).toBeGreaterThanOrEqual(23);
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
    expect(
      qs.every(
        (q) =>
          q.t &&
          (!q.o.length || (q.o.length === 4 && q.o.every(Boolean))) &&
          /^(?:[ABCD]+|\*|)$/.test(q.a),
      ),
    ).toBe(true);
    for (const p of papers) {
      for (const [key, count] of [
        [p.source, p.pages],
        [p.key, p.keys],
      ] as const) {
        for (let i = 0; i < count; i++)
          expect(existsSync("public/original/" + key + "/" + i + ".webp")).toBe(
            true,
          );
      }
    }
  });
  it("每題對應一則完整解析，沒有遺漏或失效的題號", () => {
    const explanations: Record<string, string> = JSON.parse(
      readFileSync("./public/explanations.json", "utf8"),
    );
    expect(Object.keys(explanations)).toHaveLength(qs.length);
    const invalid = qs.filter(({ id }) => {
      const text = explanations[id];
      return (
        typeof text !== "string" ||
        text.trim().length < 25 ||
        /待核對|待補充|^問題待解|^TODO|^[?？]|�/.test(text)
      );
    });
    expect(invalid.map((q) => q.id)).toEqual([]);
  });
  it("107 年範例選擇題的題圖都有遮住印刷答案的位置", () => {
    const figures: Record<string, number[]> = locations;
    const samples = qs.filter((q) => q.o.length && q.id.startsWith("107-"));
    expect(samples.length).toBeGreaterThan(0);
    for (const q of samples) {
      const [, , cols, ...coords] = figures[q.id];
      expect(cols).toBe(1);
      expect(coords.length).toBeGreaterThanOrEqual(2);
      expect(coords.length % 2).toBe(0);
      expect(coords.every((n) => n > 0 && n < 100)).toBe(true);
    }
  });
  it("核對雙解與送分", () => {
    const fire = qs.find(
      (q) =>
        q.p.year === "115 年" &&
        q.p.groups.includes("10") &&
        q.p.sub.startsWith("學習者") &&
        q.n === 5,
    )!;
    expect(fire.t).toContain("火災");
    expect(["A", "B", "C", "D"].map((x) => mark(fire, x))).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect(
      mark(
        qs.find((q) => q.a === "*")!,
        "D",
      ),
    ).toBe(true);
  });
  it("選擇題皆有答案，110 年國語文兩卷綜合題依各自題序計分", () => {
    expect(qs.filter((q) => q.o.length && !q.a).map((q) => q.id)).toEqual([]);
    for (const [paper, answers] of [
      ["110-ad8ef3ac64eed4ab", "CACDBCDADB"],
      ["110-233775fe72cc0067", "DBCABCACDB"],
    ]) {
      const items = qs.filter((q) => q.p.id === paper && q.part === "綜合題");
      expect(items).toHaveLength(10);
      items.forEach((q, i) => {
        expect(q.n).toBe(i + 26);
        for (const option of "ABCD")
          expect(mark(q, option)).toBe(option === answers[i]);
      });
    }
  });
});
describe("個人化學習", () => {
  it("預設涵蓋各年度、各類科與非選擇題", () => {
    const a = daily(qs, empty(), "");
    const mixed = [
      qs.find((q) => !q.o.length)!,
      qs.find((q) => parseInt(q.p.year) < 100 && q.o.length)!,
      qs.find((q) => q.p.groups.includes("40"))!,
    ];
    expect(new Set(daily(mixed, empty(), ""))).toEqual(new Set(mixed));
    expect(new Set(a).size).toBe(10);
    expect(
      daily(qs, empty(), "30").every((q) => q.p.groups.includes("30")),
    ).toBe(true);
  });
  it("到期錯題排在新題前面、重送不重複", () => {
    const x = qs[5],
      a: Attempt = {
        v: "B",
        id: "r:q",
        at: Date.now() - 86400000,
        r: "r",
        q: x.id,
        ok: false,
      };
    const card = review(x, a)!;
    let d = apply(empty(), [
      ["attempts", a.id, a],
      ["review_cards", x.id, card],
    ]);
    d = apply(d, [["attempts", a.id, a]]);
    expect(Object.keys(d.attempts)).toHaveLength(1);
    expect(daily(qs, d, "")[0]).toBe(x);
    expect(
      review(
        x,
        { ...a, at: Date.now(), ok: true },
        JSON.parse(JSON.stringify(card)),
      )?.reps,
    ).toBe(2);
  });
  it("申論只記錄且可組合提示", () => {
    const x = qs.find((q) => !q.o.length)!;
    expect(mark(x, "作答")).toBeNull();
    expect(prompt(x, "我的回覆", "模擬閱卷")).toContain("我的回覆");
  });
});
it("官方示例只配對 112 年國小及中等同題，附上來源且不計分", () => {
  const matched = qs.filter(
    (q) => !q.o.length && prompt(q, "回覆", "改善答案").includes("試題研發組"),
  );
  expect(matched.map((q) => q.p.groups[0]).sort()).toEqual(["30", "40"]);
  expect(matched[0].t).toBe(matched[1].t);
  expect(mark(matched[0], "測試")).toBeNull();
});
it("所有類科的每日練習都遵守選定科目，包括各類科共用的試卷", () => {
  for (const group of ["10", "21", "22", "30", "40"]) {
    const subjects = new Set(
      qs
        .filter(
          (q) => q.p.groups.includes(group) && q.o.length && q.a && q.a !== "*",
        )
        .map((q) => q.p.sub),
    );
    for (const subject of subjects) {
      const batch = daily(qs, empty(), group, subject);
      expect(batch).toHaveLength(10);
      expect(
        batch.every((q) => q.p.groups.includes(group) && q.p.sub === subject),
      ).toBe(true);
    }
  }
});

it("移除紙本用筆須知並保留演算要求", () => {
  expect(qs.some((q) => q.c.includes("不可使用擦擦筆"))).toBe(false);
  expect(qs.some((q) => q.c === "普通數學(須寫出演算過程或理由)")).toBe(true);
  expect(qs.every((q) => q.t.trim().length > 0)).toBe(true);
});
it("依試卷區分綜合題、寫作及非選擇題，題號重複仍可分辨", () => {
  expect(papers.every((p) => p.qs.every((q) => q.part))).toBe(true);
  const lang = papers.find(
    (p) => p.year === "115 年" && p.sub === "國語文能力測驗",
  )!;
  expect(lang.qs[25].part).toBe("綜合題");
  expect(lang.qs.at(-1)?.part).toBe("寫作");
  const mixed = papers.find(
    (p) => p.year === "110 年" && p.sub === "國語文能力測驗",
  )!;
  expect(mixed.qs[25].part).toBe("綜合題");
  expect(mixed.qs[25].o.length).toBe(4);
});
