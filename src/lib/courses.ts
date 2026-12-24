/**
 * "MATH& 151" and "math 151" both become "MATH 151". Washington colleges add
 * "&" to common-numbered courses, but degree worksheets often leave it out.
 */
export function normalizeCode(code: string) {
  return code.replace(/&/g, "").replace(/\s+/g, " ").trim().toUpperCase();
}

export function subjectOf(code: string) {
  return normalizeCode(code).split(" ")[0] ?? "";
}

/**
 * Parses worksheet-style lists: "ANTH 205, 215(L); ART 110*, 201".
 * Subjects are separated by ";". "(L)" marks a lab, "*" a performance course.
 */
export function parseCourseList(text: string) {
  const codes: string[] = [];
  const labs: string[] = [];
  const starred: string[] = [];
  for (const chunk of text.split(";")) {
    const match = chunk.trim().match(/^([A-Z]+)\s+([\s\S]+)$/);
    if (!match) continue;
    const [, subject, numbers] = match;
    for (const raw of numbers.split(",")) {
      const item = raw.trim();
      const num = item.match(/\d{2,3}/)?.[0];
      if (!num) continue;
      const code = `${subject} ${num}`;
      codes.push(code);
      if (/\(L\)/.test(item)) labs.push(code);
      if (item.includes("*")) starred.push(code);
    }
  }
  return { codes, labs, starred };
}
