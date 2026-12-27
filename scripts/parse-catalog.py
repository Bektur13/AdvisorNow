"""Turns saved Bellevue College catalog pages (catalog/p<poid>.txt) into degree requirements.

Usage: python3 scripts/parse-catalog.py <poid> [<poid> ...]
Writes JSON to stdout: {poid: {totalCredits, diversity, requirements, warnings}}.
"""
import json, re, sys, pathlib

CAT = pathlib.Path(__file__).resolve().parent.parent / "catalog"
COURSE = re.compile(r"^([A-Z]{2,6})&?\s?(\d{3})[A-Z]?(\*?)\s+-\s+(.+?)\s+(\d+(?:\.\d+)?)(?:-(\d+))?\s*(?:CR\b|credits\b|$)(.*)$")
ALT = re.compile(r"\bor\s+([A-Z]{2,6})&?\s?(\d{3})\b")
HEAD = re.compile(r"^(.+?):\s*(\d+)(?:\*|-(\d+))?\s*CR\b\s*(?:-\s*(.+))?$|^(.+?)\s*\((\d+)\*?(?:\s*-\s*(\d+))?\s*(?:CR|credits)\)\s*$", re.I)
SKIP_LINE = re.compile(r"^(Print this Page|Course: _+|Courses Taken.*)$")
GEN_ED = [
    (re.compile(r"Humanities", re.I), "humanities", "Humanities"),
    (re.compile(r"Social Science", re.I), "social-sciences", "Social Sciences"),
    (re.compile(r"Natural Science|physical, biological|lab science", re.I), "natural-sciences", "Natural Sciences"),
]
LOOSE = re.compile(r"^([A-Z]{2,6})&?\s?(\d{3})[A-Z]?\*?\b(.*?)(\d+)(?:-(\d+))?\s*CR\b")
CHOOSE = re.compile(r"^(Choose|Select|Complete)\b.*?(?:(\d+)\s*credits|(\d+)\s*CR|\b(one|two|three|four|five)\b)", re.I)
WORDS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5}

def lines_of(poid):
    text = (CAT / f"p{poid}.txt").read_text().replace("\u200b", "")
    return [l.strip() for l in text.splitlines() if l.strip() and not SKIP_LINE.match(l.strip())]

def code(subject, num):
    return f"{subject} {num}"

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:40]

CODE_ANY = re.compile(r"\b([A-Z]{2,6})&?\s?(\d{3})\b")

def course_of(l):
    """A course line: returns (codes, credits, starred) or None."""
    one = re.match(r"^(?:Choose|Select) one:?\s+(.*?)(\d+)(?:-\d+)?\s*CR\b", l, re.I)
    if one and CODE_ANY.search(one.group(1)):
        codes = [code(*c.groups()) for c in CODE_ANY.finditer(one.group(1))]
        return list(dict.fromkeys(codes)), float(one.group(2)), False
    m = COURSE.match(l) or LOOSE.match(l)
    if not m:
        return None
    if m.re is COURSE:
        subj, num, star, _, cr, _, _ = m.groups()
    else:
        subj, num, _, cr, _ = m.groups()
        star = "*" if re.match(r"^[A-Z]+&?\s?\d{3}\*", l) else ""
    codes = [code(subj, num)] + [code(*a.groups()) for a in ALT.finditer(l)]
    if " or " in l:
        codes += [code(*c.groups()) for c in CODE_ANY.finditer(l.split(" or ", 1)[1])]
    return list(dict.fromkeys(codes)), float(cr), bool(star)

def gen_ed(l):
    """'Humanities course from the AAS-DTA list 5 CR' -> (list id, label, credits)."""
    if course_of(l):
        return None
    cr = re.search(r"(\d+)(?:-\d+)?\s*CR\b", l) or re.match(r"^(\d+)\s+credits", l)
    if not cr:
        return None
    hits = [(rid, label) for rx, rid, label in GEN_ED if rx.search(l)]
    if not hits:
        return None
    return "+".join(h[0] for h in hits), " or ".join(h[1] for h in hits), int(cr.group(1))

def parse_section(name, lo, hi, body, warnings):
    """One area of a program. Returns its requirements."""
    blocks = [{"kind": "fixed", "credits": None, "courses": [], "starred": [], "text": []}]
    groups = any(re.match(r"^Group [A-Z]:?$", l) for l in body)
    out = []
    for l in body:
        if re.match(r"^Group [A-Z]:?$", l):
            blocks.append({"kind": "fixed", "label": l.rstrip(":"), "credits": None, "courses": [], "starred": [], "text": []})
            continue
        c = course_of(l)
        if c:
            codes, cr, star = c
            b = blocks[-1]
            b["courses"].append((codes, cr))
            if star:
                b["starred"].extend(codes)
            continue
        if l.lower() == "or":
            blocks[-1]["either"] = True
            continue
        e = re.match(r"^Any college-level.*?(\d+)\s*CR\b", l, re.I)
        if e:
            out.append({"name": f"{name}: electives", "credits": int(e.group(1)), "courses": [], "note": l})
            continue
        g = gen_ed(l)
        if g:
            rid, label, cr = g
            out.append({"name": label, "credits": cr, "courses": f"@{rid}", "note": l})
            if blocks[-1]["kind"] == "choose" and blocks[-1]["courses"]:
                blocks.append({"kind": "fixed", "credits": None, "courses": [], "starred": [], "text": []})
            continue
        other = re.match(r"^(?!Choose|Select|Complete)(.{6,140}?)\s+(\d+)(?:-\d+)?\s*CR\*?$", l)
        if other:
            # e.g. "National Certification in radiologic technology 50 CR": credits the catalog counts, no course list.
            parts = [int(x) for x in re.findall(r"(\d+)(?:-\d+)?\s*CR\b", l)]
            out.append({"name": re.sub(r"\s+\d+(?:-\d+)?\s*CR.*$", "", other.group(1)).strip(), "credits": sum(parts), "courses": [], "note": l, "unlisted": True})
            continue
        m = CHOOSE.match(l) or CHOOSE.search(l[l.find("Choose"):] if "Choose" in l else "")
        if m and not re.search(r"both groups|all|different subjects", l, re.I):
            n = m.group(2) or m.group(3)
            count = WORDS.get((m.group(4) or "").lower())
            b = blocks[-1]
            if b["courses"] and not b.get("label"):
                blocks.append({"kind": "choose", "credits": None, "courses": [], "starred": [], "text": []})
                b = blocks[-1]
            b["kind"] = "choose"
            b["credits"] = float(n) if n else None
            b["count"] = count
        blocks[-1]["text"].append(l)

    fixed_total = 0.0
    for b in blocks:
        if not b["courses"]:
            continue
        codes = list(dict.fromkeys(c for cs, _ in b["courses"] for c in cs))
        listed = sum(cr for _, cr in b["courses"])
        rule = " ".join(b["text"])
        label = name + (f", {b['label']}" if b.get("label") else "")
        mode = max(set(cr for _, cr in b["courses"]), key=[cr for _, cr in b["courses"]].count)
        choosing = re.search(r"\b(choose|select)\b|different subjects|one from|one course", rule, re.I)
        count = None
        cm = re.search(r"\b(?:choose|select|complete)\s+(?:any\s+)?(one|two|three|four|five)\b(?!\s+(?:different\s+)?subjects)", rule, re.I)
        if cm:
            count = WORDS[cm.group(1).lower()]
        if b.get("either"):
            credits = None  # one of several sequences: the area's minimum
        elif b["credits"]:
            credits = b["credits"]
        elif count:
            credits = ("count", mode * count)
        elif choosing:
            credits = None
        else:
            credits = listed
        r = {"name": label, "courses": codes, "credits": credits, "note": re.sub(r"\(see note[^)]*\)", "", rule, flags=re.I).strip()[:300]}
        if re.search(r"two different subjects", rule, re.I):
            r["minSubjects"] = 2
        if b["starred"] and re.search(r"Maximum 5 credits", rule, re.I):
            r["limits"] = [{"label": "Performance / skills courses", "courses": b["starred"], "maxCredits": 5}]
        out.append(r)
    # A single block whose list is longer than the area needs is a "choose from" list.
    lists = [r for r in out if isinstance(r["courses"], list)]
    for r in out:
        if isinstance(r["credits"], tuple):
            # "Select four courses": four courses, or the area's minimum when it's the only list.
            r["credits"] = max(r["credits"][1], lo) if len(lists) == 1 else r["credits"][1]
    known = sum(r["credits"] for r in out if r["credits"] is not None)
    open_ = [r for r in out if r["credits"] is None]
    for r in open_:
        r["credits"] = max(lo - known, 0) / len(open_)
    if len(out) == 1 and isinstance(out[0]["courses"], list) and isinstance(out[0]["credits"], (int, float)) and out[0]["credits"] > hi:
        out[0]["credits"] = lo
    if not out:
        out.append({"name": name, "credits": lo, "courses": [], "note": " ".join(body)[:300]})
    total = sum(r["credits"] for r in out)
    if not (lo - 0.01 <= total <= hi + 1):
        warnings.append(f"{name}: parsed {total} credits, catalog says {lo}-{hi}")
    for r in out:
        if not r.get("note"):
            r.pop("note", None)
    return out

def parse_program(poid):
    warnings = []
    lines = lines_of(poid)
    full = "\n".join(lines)
    html = (CAT / f"p{poid}.html").read_text()
    links = {t.replace("\\/", "/").strip(): int(i) for i, t in re.findall(r"showCatalogData\('16', '1', '(\d+)', '([^']*)'", html)}
    m = (re.search(r"Total\s+(\d+)(?:-\d+)?\s+Applicable", full) or re.search(r"Total(?: Core Coursework| Credits)?:\s*(\d+)", full)
         or re.search(r"minimum of (\d+) college-level", full) or re.search(r"^(\d+) Applicable College Level", full, re.M))
    total = int(m.group(1)) if m else None
    ranged = re.search(r"Total\s+\d+-(\d+)\s+Applicable", full) or re.search(r"Total(?: Credits)?:\s*\d+\s*-\s*(\d+)", full)
    if not total:
        warnings.append("no total credits found")
    resident = re.search(r"At least (\d+) quarter credits for the degree must be completed in residence", full)

    areas, cur = [], None
    for l in lines[1:]:
        pq = re.match(r"^(.+?)\s*\((\d+) CR per quarter for (\d+) quarters\)", l)
        if pq:
            n = int(pq.group(2)) * int(pq.group(3))
            cur = {"name": pq.group(1).strip(), "lo": n, "hi": n, "body": [], "link": None, "repeat": True}
            areas.append(cur)
            continue
        h = HEAD.match(l)
        if h and not course_of(l) and not re.match(r"^(Choose|Select|[A-Z]{2,6}&? ?\d{3}\b)", l, re.I):
            if h.group(1):
                name, lo, hi = h.group(1), int(h.group(2)), int(h.group(3) or h.group(2))
            else:
                name, lo, hi = h.group(5), int(h.group(6)), int(h.group(7) or h.group(6))
            link = next((i for t, i in links.items() if l.startswith(t)), None)
            cur = {"name": name.strip(), "lo": lo, "hi": hi, "body": [], "link": link}
            areas.append(cur)
            continue
        if re.match(r"^(Degree Requirements|Diversity Degree Requirement|Academic Advising|Notes? \d|Important Notes|Total Credits|Application Process|Entry Requirements)", l):
            cur = None
            continue
        if cur is not None:
            cur["body"].append(l)

    # A heading with nothing under it that its sub-headings add up to ("Music Core: 44 CR") is a parent.
    areas = [a for i, a in enumerate(areas) if a["body"] or a["link"] or not (
        i + 1 < len(areas) and sum(x["lo"] for x in areas[i + 1:]) >= a["lo"])]
    reqs = []
    for a in areas:
        body = a["body"]
        if a["link"]:
            if not (CAT / f"p{a['link']}.txt").exists():
                warnings.append(f"missing sub-page {a['link']} for {a['name']}")
                continue
            body = [l for l in lines_of(a["link"])[1:] if not (HEAD.match(l) and not course_of(l))]
        if a.get("repeat"):
            # Taken once a quarter: the same courses repeat until the credits are met.
            w = []
            got = parse_section(a["name"], a["lo"], a["hi"], body, w)
            for r in got:
                r["credits"] = a["lo"] if len(got) == 1 else r["credits"]
                r["note"] = (r.get("note", "") + f" Repeat each quarter for {a['lo']} credits.").strip()
            reqs.extend(got)
            continue
        reqs.extend(parse_section(a["name"], a["lo"], a["hi"], body, warnings))

    used = sum(r["credits"] for r in reqs)
    if total and used > total + 20:
        warnings.append(f"requirements add to {used}, total is {total}")
    if total and used < total:
        reqs.append({"name": "Electives", "credits": total - used, "courses": [], "note": f"Any college-level credits up to {total}."})
    seen = set()
    for r in reqs:
        rid = slug(r["name"])
        while rid in seen:
            rid += "-2"
        seen.add(rid)
        r["id"] = rid
    # A range ("Total 90-106") grows with the courses chosen; a single total is the catalog's.
    out = {"totalCredits": (min(max(total, used), int(ranged.group(1))) if ranged and total else total), "diversity": "Diversity Degree Requirement" in full, "requirements": reqs, "warnings": warnings}
    if resident:
        out["minResidentCredits"] = int(resident.group(1))
    return out

if __name__ == "__main__":
    print(json.dumps({int(p): parse_program(int(p)) for p in sys.argv[1:]}, indent=1))
