// Split numbered lists for display only. Keep marks, word limits and isolated references inline.
export function questionParts(text: string) {
  const markers = [...text.matchAll(/[（(]\s*([0-9０-９]{1,2})\s*[)）]/gu)];
  const items = markers.filter((m, i) => {
    const n = Number(m[1].normalize("NFKC"));
    const numberAt = (j: number) => Number(markers[j]?.[1].normalize("NFKC"));
    return (
      n > 0 &&
      (numberAt(i + 1) === n + 1 || (n > 1 && numberAt(i - 1) === n - 1))
    );
  });
  if (!items.length) return [{ marker: "", body: text }];
  const intro = text.slice(0, items[0].index).trim();
  return [
    ...(intro ? [{ marker: "", body: intro }] : []),
    ...items.map((m, i) => ({
      marker: m[0],
      body: text.slice(m.index + m[0].length, items[i + 1]?.index).trim(),
    })),
  ];
}

export function QuestionText({ text }: { text: string }) {
  return (
    <span className="question-text">
      {questionParts(text).map(({ marker, body }, i) =>
        marker ? (
          <span key={i} className="subquestion">
            <span>{marker}</span>
            <span>{body}</span>
          </span>
        ) : (
          body
        ),
      )}
    </span>
  );
}
