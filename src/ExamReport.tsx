import type { Round, Q, Data } from "./study";
import { duration } from "./timing";

export function ExamReport({
  round: r,
  bank,
  data,
}: {
  round: Round;
  bank: Map<string, Q>;
  data: Data;
}) {
  const questions = r.ids
    .map((id) => bank.get(id))
    .filter((q) => q !== undefined);
  if (!r.end || !questions.length) return null;
  const paper = questions[0].p;
  const answers = questions
    .map((q) => data.attempts[r.id + ":" + q.id])
    .filter(Boolean);
  const correct = answers.filter((a) => a.ok === true).length;
  const wrong = answers.filter((a) => a.ok === false).length;
  const graded = questions.filter(
    (q) => q.o.length && q.a && q.a !== "*",
  ).length;
  const total = Math.floor((r.end - r.start) / 1000);
  return (
    <div className="exam-report">
      <p>
        {paper.year} · {paper.sub}
      </p>
      <div className="scoreline">
        <div>
          <small>可計分題答對率</small>
          <strong>
            {graded ? Math.round((correct * 100) / graded) + "%" : "—"}
          </strong>
        </div>
        <div>
          <small>總用時</small>
          <strong>{duration(total)}</strong>
        </div>
      </div>
      <p>
        答對 {correct} · 答錯 {wrong} · 未答 {r.ids.length - answers.length} ·
        不計分 {answers.length - correct - wrong}
      </p>
      {r.seconds && (
        <table className="section-times">
          <thead>
            <tr>
              <th>大題</th>
              <th>已答 / 題數</th>
              <th>用時</th>
            </tr>
          </thead>
          <tbody>
            {[...Map.groupBy(questions, (q) => q.part)].map(([part, qs]) => {
              const used = qs.reduce(
                (sum, q) => sum + (r.seconds?.[q.id] || 0),
                0,
              );
              return (
                <tr key={part}>
                  <th scope="row">{part}</th>
                  <td>
                    {qs.filter((q) => r.checked[q.id]).length} / {qs.length}
                  </td>
                  <td>
                    {duration(used)}
                    <span className="time-bar">
                      <span
                        style={{
                          width: (100 * used) / Math.max(total, 1) + "%",
                        }}
                      />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
