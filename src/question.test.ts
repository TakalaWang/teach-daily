import { expect, it } from "vitest";
import { questionParts } from "./question";
it("小題各自分段，配分和字數限制留在小題末尾", () => {
  expect(
    questionParts("請回答：(1)說明原因。(4分)(100字以內)(2)舉例。(6分)"),
  ).toEqual([
    { marker: "", body: "請回答：" },
    { marker: "(1)", body: "說明原因。(4分)(100字以內)" },
    { marker: "(2)", body: "舉例。(6分)" },
  ]);
  expect(questionParts("（１）甲（２）乙（３）丙")).toHaveLength(3);
  expect(questionParts("參照第(1)題作答。(10分)")).toHaveLength(1);
});
