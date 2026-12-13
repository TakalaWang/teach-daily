import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { groups, type Q } from "./study";

export function Setup({
  all,
  begin,
}: {
  all: Q[];
  begin: (group: string, subject: string) => void;
}) {
  const [category, select] = useState<string | null>(null);
  if (category === null)
    return (
      <div className="setup">
        <h1>選擇類別</h1>
        <div className="categories">
          {["30", "40", "10", "21", "22", ""].map((id) => (
            <button key={id} onClick={() => select(id)}>
              {groups[id] || "全部類別"}
            </button>
          ))}
        </div>
      </div>
    );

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
      <div className="row">
        <button aria-label="返回選擇類別" onClick={() => select(null)}>
          <ChevronLeft size={18} />
          {groups[category] || "全部類別"}
        </button>
        <h1>選擇科目</h1>
      </div>
      <div className="subjects">
        {["", ...subjects].map((s) => (
          <button key={s} onClick={() => begin(category, s)}>
            {s || "全部科目"}
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
    </div>
  );
}
