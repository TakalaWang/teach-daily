import { useState } from "react";
import { ArrowRight, ChevronLeft, Minus, Plus, Timer } from "lucide-react";
import { label } from "./ui";
import type { Paper } from "./study";
import SmoothButton from "./smoothui/smooth-button";

export function ExamPrep({
  paper,
  back,
  begin,
}: {
  paper: Paper;
  back: () => void;
  begin: (minutes: number) => void;
}) {
  const [value, setValue] = useState(String(paper.mins));
  const mins = Number(value);
  const valid = Number.isInteger(mins) && mins >= 1 && mins <= 600;
  const parts = Map.groupBy(paper.qs, (q) => q.part);
  const step = (delta: number) =>
    setValue(
      String(Math.min(600, Math.max(1, (valid ? mins : paper.mins) + delta))),
    );
  return (
    <section className="exam-prep">
      <button className="prep-back" onClick={back}>
        <ChevronLeft />
        返回試卷列表
      </button>
      <small>
        {paper.year} · {label(paper)}
      </small>
      <h1>{paper.sub}</h1>
      <div className="prep-parts">
        {[...parts].map(([name, qs]) => (
          <div key={name}>
            <span>{name}</span>
            <b>{qs.length} 題</b>
          </div>
        ))}
      </div>
      <div className="prep-time">
        <div className="row">
          <label htmlFor="exam-minutes">
            <Timer />
            考試時間
          </label>
          <button
            onClick={() => setValue(String(paper.mins))}
            disabled={value === String(paper.mins)}
          >
            {value === String(paper.mins) ? "原訂" : "恢復"} {paper.mins} 分鐘
          </button>
        </div>
        <div className="minute-picker">
          <button
            aria-label="減少 5 分鐘"
            disabled={valid && mins <= 1}
            onClick={() => step(-5)}
          >
            <Minus />
          </button>
          <div>
            <input
              id="exam-minutes"
              inputMode="numeric"
              type="text"
              maxLength={3}
              value={value}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                if (/^\d*$/.test(e.target.value)) setValue(e.target.value);
              }}
              aria-invalid={!valid}
            />{" "}
            分鐘
          </div>
          <button
            aria-label="增加 5 分鐘"
            disabled={valid && mins >= 600}
            onClick={() => step(5)}
          >
            <Plus />
          </button>
        </div>
        {!valid && <small role="alert">請輸入 1 至 600 分鐘</small>}
      </div>
      <p>
        共 {paper.qs.length} 題，時間到自動交卷。
        {paper.qs.some((q) => !q.o.length) && "非選擇題不計分。"}
      </p>
      <SmoothButton
        variant="solid"
        className="primary"
        disabled={!valid}
        onClick={() => begin(mins)}
      >
        開始模擬考
        <ArrowRight />
      </SmoothButton>
    </section>
  );
}
