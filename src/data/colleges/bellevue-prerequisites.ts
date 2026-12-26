// Course sequences at Bellevue College, simplified: each course needs the
// courses listed for it to be passed first. Only well-known sequences are
// listed; the planner tells students to confirm prerequisites in the catalog.
// Codes are normalized (no "&").

export const BELLEVUE_PREREQUISITES: Record<string, string[]> = {
  "CS 211": ["CS 210"],
  "CS 212": ["CS 211"],
  "MATH 152": ["MATH 151"],
  "MATH 153": ["MATH 152"],
  "MATH 208": ["MATH 152"],
  "MATH 238": ["MATH 152"],
  "MATH 254": ["MATH 153"],
  "PHYS 122": ["PHYS 121"],
  "PHYS 123": ["PHYS 122"],
  "CHEM 162": ["CHEM 161"],
  "CHEM 163": ["CHEM 162"],
  "BIOL 212": ["BIOL 211"],
  "BIOL 213": ["BIOL 212"],
  "ENGL 201": ["ENGL 101"],
  "ENGL 235": ["ENGL 101"],
  "ECON 202": ["ECON 201"],
};
