import { describe, expect, it } from "vitest";
import { canManageKnowledge, publishedForUniversity, cosineSimilarity } from "@/lib/knowledge";
describe("University information rules", () => {
  it("university admins can edit only their assigned university", () => {
    const roles = [{ role: "university_admin", university_id: "kenyatta" }];
    expect(canManageKnowledge(roles, "kenyatta")).toBe(true);
    expect(canManageKnowledge(roles, "nairobi")).toBe(false);
  });
  it("super admins do not automatically gain content editing rights", () => {
    expect(canManageKnowledge([{ role: "super_admin", university_id: null }], "kenyatta")).toBe(
      false,
    );
  });
  it("retrieves only published information from the selected university", () => {
    const rows = [
      { status: "published", university_id: "kenyatta" },
      { status: "draft", university_id: "kenyatta" },
      { status: "archived", university_id: "kenyatta" },
      { status: "published", university_id: "nairobi" },
    ];
    expect(publishedForUniversity(rows, "kenyatta")).toEqual([rows[0]]);
    expect(publishedForUniversity(rows, null)).toEqual([rows[0], rows[3]]);
  });
  it("compares embeddings without reducing their native dimensions", () => {
    expect(cosineSimilarity([1, 0, 1], [1, 0, 1])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
  });
});
