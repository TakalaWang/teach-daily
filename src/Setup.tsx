import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { groups, type Q } from "./study";

export function Setup({
  all,
  group,
  subject,
  begin,
}: {
  all: Q[];
  group: string;
  subject: string;
  begin: (group: string, subject: string) => void;
}) {
  const [category, select] = useState(group);
  const [course, pick] = useState(subject);
  const subjects = new Set(
    all
      .filter(
        (q) =>
          q.o.length &&
          q.a &&
          q.a !== "*" &&
          (!category || q.p.groups.includes(category)),
      )
      .map((q) => q.p.sub),
  );
  return (
    <div className="setup">
      <fieldset>
        <legend>報考類別</legend>
        <div className="categories">
          {["30", "40", "10", "21", "22", ""].map((id) => (
            <button
              key={id}
              aria-pressed={category === id}
              onClick={() => {
                if (category !== id) {
                  select(id);
                  pick("");
                }
              }}
            >
              {category === id && <Check size={15} />}
              {groups[id] || "全部類別"}
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        練習科目
        <select value={course} onChange={(e) => pick(e.target.value)}>
          <option value="">全部科目</option>
          {[...subjects].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <p>每回 10 題，先複習範圍內的到期錯題，再補新題。</p>
      <button className="primary" onClick={() => begin(category, course)}>
        開始練習 <ArrowRight size={19} />
      </button>
    </div>
  );
}
