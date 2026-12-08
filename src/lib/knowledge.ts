export const categories = [
  "Overview",
  "Admissions",
  "Programs",
  "Academic Calendar",
  "Campus",
  "Library",
  "Dormitories",
  "Student Services",
  "Events",
  "Announcements",
  "FAQs",
  "Contact",
];

export function cosineSimilarity(a: number[], b: number[]) {
  if (a.length !== b.length || !a.length) return 0;
  let dot = 0,
    aa = 0,
    bb = 0;
  for (let i = 0; i < a.length; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    dot += av * bv;
    aa += av ** 2;
    bb += bv ** 2;
  }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}

export function canManageKnowledge(
  roles: { role: string; university_id: string | null }[],
  universityId: string,
) {
  return roles.some((r) => r.role === "university_admin" && r.university_id === universityId);
}

export function publishedForUniversity<T extends { status: string; university_id: string }>(
  records: T[],
  universityId: string | null,
) {
  return records.filter(
    (r) => r.status === "published" && (!universityId || r.university_id === universityId),
  );
}
