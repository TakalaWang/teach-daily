import { useState } from "react";
import locations from "./figures.json";
import type { Q } from "./study";

const figures: Record<string, number[]> = locations;

export function QuestionFigure({ q }: { q: Q }) {
  const [failed, setFailed] = useState(false);
  const location = figures[q.id];
  if (!location) return null;
  const [page, col, cols, ...answers] = location;
  return (
    <details className="figure" open={q.t.startsWith("請依題圖")}>
      <summary>第 {q.n} 題圖文</summary>
      {failed ? (
        <p>
          題圖未載入，請確認網路後再試。
          <button onClick={() => setFailed(false)}>重試</button>
        </p>
      ) : (
        <div>
          <img
            loading="lazy"
            onError={() => setFailed(true)}
            style={{
              width: cols * 100 + "%",
              maxWidth: "none",
              marginLeft: -100 * col + "%",
            }}
            src={`/original/${q.p.source}/${page}.webp`}
            alt={`第 ${q.n} 題所在試卷頁面`}
          />
          {Array.from({ length: answers.length / 2 }, (_, i) => (
            <span
              key={i}
              className="answer-mask"
              aria-hidden="true"
              style={{
                left: answers[i * 2] + "%",
                top: answers[i * 2 + 1] + "%",
              }}
            />
          ))}
        </div>
      )}
    </details>
  );
}
