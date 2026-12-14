import { useEffect, useState } from "react";
import { Lightbulb } from "lucide-react";
import { QuestionText } from "./question";
import type { Q } from "./study";

type Explanations = Record<string, string>;
let request: Promise<Explanations> | undefined;
function load() {
  return (request ??= fetch("/explanations.json")
    .then((res) => {
      if (!res.ok) throw Error("無法讀取詳解");
      return res.json() as Promise<Explanations>;
    })
    .catch((e) => {
      request = undefined;
      throw e;
    }));
}

export function Explanation({ q }: { q: Q }) {
  const [data, set] = useState<Explanations | null>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    load().then(
      (value) => {
        if (active) set(value);
      },
      () => {
        if (active) set(null);
      },
    );
    return () => {
      active = false;
    };
  }, [attempt]);
  const text = data?.[q.id];
  if (data === null)
    return (
      <button
        className="outline"
        onClick={() => {
          set(undefined);
          retry(attempt + 1);
        }}
      >
        重新載入詳解
      </button>
    );
  if (!text) return <small>{data ? "本題解析待核對" : "載入詳解中…"}</small>;
  return (
    <div className="explanation">
      <h3>
        <Lightbulb aria-hidden="true" />
        {q.o.length ? "解題思路" : "參考作答方向"}
        <span>AI 解析</span>
      </h3>
      <p>
        <QuestionText text={text} />
      </p>
    </div>
  );
}
