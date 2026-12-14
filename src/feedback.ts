import type { Q } from "./study";
import { label, title } from "./ui";

export const contact = "ccwangtakala@gmail.com";

export function suggestionLink(q: Q, explanation: string) {
  const subject = "【教檢日常】詳解修改建議 · " + title(q);
  const body = [
    "建議修改的地方：",
    "",
    "建議內容或參考來源：",
    "",
    "——",
    label(q.p) + " · " + title(q),
    "題目 ID：" + q.id,
    "目前解析：" + explanation,
  ].join("\r\n");
  return `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
