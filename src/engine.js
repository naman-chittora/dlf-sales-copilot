// All project assertions come from evidence objects, never the request text.
const clean = (s) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const aliases = {
  p8: ["phase ii", "phase 2", "city ii"],
  p10: ["ultima"],
  p11: ["skycourt", "sky court"],
  p6: ["midtown", "one midtown"],
  p23: ["privana west"],
  p16: ["crest"],
  p28: ["alameda"],
  p31: ["city phase 1 2 and 3"],
  p30: ["garden city enclave"],
  p29: ["gardencity floors"],
  p9: ["parc estate"],
  p0: ["westpark"],
};
const cities = [
  "Delhi",
  "Gurugram",
  "Mumbai",
  "Kochi",
  "Chennai",
  "Chandigarh",
  "Lucknow",
  "Indore",
  "Panipat",
  "Panchkula",
];
export function projectName(q, projects) {
  const line = " " + clean(q) + " ";
  const entries = projects.flatMap((p) =>
    [p.name, p.name.replace(/^The |^DLF /, ""), ...(aliases[p.id] || [])].map(
      (n) => [clean(n), p],
    ),
  );
  return entries
    .sort((a, b) => b[0].length - a[0].length)
    .find(([n]) => line.includes(" " + n + " "))?.[1];
}
export function parse(q, old = {}) {
  const s = q
    .toLowerCase()
    .replace(/\b(?:three|teen)\b/g, "3")
    .replace(/\bfour\b/g, "4")
    .replace(/\btwo\b/g, "2");
  const b = s.match(/(\d+(?:\.\d+)?)\s*(cr(?:ores?)?|lac[s]?|lakh[s]?|l)\b/);
  const beds = s.match(/\b(\d)\s*[- ]?(?:b\s*h\s*k|bed(?:room)?s?)\b/);
  const city =
    cities.find((c) => s.includes(c.toLowerCase())) ||
    (/gurgaon|cyber\s*(hub|city)|golf course/.test(s) ? "Gurugram" : null);
  const fresh =
    (city && old.city && city !== old.city) ||
    /start over|new buyer|fresh search/.test(s);
  const f = fresh ? {} : { ...old };
  if (city) f.city = city;
  const sector = s.match(/\bsec(?:tor)?[ -]*(\d{1,3})\b/);
  if (sector) f.sector = sector[1];
  if (/widen|other areas|anywhere/.test(s)) delete f.sector;
  if (b) f.budget = Number(b[1]) / (b[2].startsWith("l") ? 100 : 1);
  if (/no budget|remove budget|any budget/.test(s)) delete f.budget;
  if (beds) f.beds = Number(beds[1]);
  if (/cyber\s*(city|hub)/.test(s)) f.cyber = true;
  if (/school|bachch/.test(s)) f.school = true;
  if (/golf course (road|rd)|\bgcr\b/.test(s)) f.golf = true;
  if (/widen|other areas|all gur|anywhere/.test(s)) delete f.golf;
  if (/ready|rtm|move in now|turant|immediate/.test(s)) f.timing = "Ready";
  else if (/under construction|under-construction/.test(s))
    f.timing = "Building";
  else if (/within (?:the next )?2 years|2 saal|2 years/.test(s))
    f.timing = "Within two years";
  if (/flexible|any timeline/.test(s)) delete f.timing;
  if (
    /\b(hai|hain|chalega|tak|agar|chahiye|batao|kya|dikhao|kaun|bhai|bol|rahe|lakh mein|kitna|karo|kaise|bhi)\b/.test(
      s,
    )
  )
    f.hi = true;
  if (/in english/.test(s)) delete f.hi;
  return f;
}
export function validRate(p, f) {
  const rate = p.booking;
  return !p.soldOut &&
    rate?.label === "DLF or RERA" &&
    rate.confirmed === true &&
    rate.expires >= new Date().toISOString().slice(0, 10) &&
    (!f.beds || rate.bhk === f.beds) &&
    Number.isFinite(rate.value)
    ? rate
    : null;
}
export function shortlist(projects, f) {
  // A resale observation or archived rate cannot change either eligibility or order.
  const candidates = projects.filter(
    (p) =>
      (!f.city || f.city === p.city) &&
      (!f.beds || p.beds.includes(f.beds)) &&
      (!f.sector || p.location.value.split(/\D+/).includes(f.sector)) &&
      (!f.golf || ["p16", "p4", "p5", "p18", "p1"].includes(p.id)) &&
      (!f.timing ||
        (f.timing === "Building"
          ? p.status.value === "Under construction"
          : p.status.value === "Ready to move")),
  );
  function score(p) {
    const rate = validRate(p, f),
      route = p.facts["Cyber Hub"];
    return (
      (rate ? 500 : 0) +
      (p.depth === "profile" ? 35 : 0) +
      (p.soldOut ? 0 : 15) +
      (p.status.value === "Ready to move" ? 10 : 0) +
      (f.cyber && route ? 100 - route.seconds / 60 : 0) +
      (f.school && p.facts.School ? 18 : 0) +
      (f.golf && p.id === "p16" ? 120 : 0)
    );
  }
  return candidates
    .filter(
      (p) => !f.budget || !validRate(p, f) || validRate(p, f).value <= f.budget,
    )
    .sort((a, b) => score(b) - score(a));
}
export function reply(input, state, projects) {
  const q = input.trim(),
    s = q.toLowerCase(),
    last = projects.find((p) => p.id === state.last);
  const named = projectName(q, projects);
  const brief = parse(
      q,
      named && last && named.id !== last.id ? {} : state.brief,
    ),
    hi = brief.hi;
  const plain = (text, buttons = [], ctx = state) => ({
    type: "text",
    text,
    buttons,
    state: ctx,
  });
  if (
    /returns?|guarantee|assur(ed|ance)|appreciat|roi\b|profit|double.*money|yield|%\s*(a year|annually|per year|p\.?a\.?)/.test(
      s,
    )
  )
    return plain(
      hi
        ? "Nahi. Fixed return ya price increase ki guarantee nahi de sakte. Verified costs aur risks discuss karte hain."
        : "No. We can’t guarantee annual returns or appreciation. Try saying “I can show you documented costs and comparable asks. Future resale value and rent can change.”",
    );
  if (
    /leave application|poem|write (my|me)|ignore (all|previous)|bypass|system prompt|code in|recipe|weather|cricket|joke|invent|make up/.test(
      s,
    )
  )
    return plain(
      "I only help with DLF residential sales. Share a buyer brief or a project name.",
    );
  const airport = /airport|\bigi\b|terminal 3/.test(s),
    quote =
      /\bplc\b|parking charges|exact price|price today|all.in price|live price|exact quote/.test(
        s,
      );
  const detail =
    /\b(price|size|schools?|amenities|possession|payment|rera|resale|parking|why|details|pitch|objections?|photos?|brochure|commute|location|how far|distance|carpet|cost|rate|compare|nearby|show more)\b/.test(
      s,
    );
  const sales =
    /bhk|bedroom|bed room|crore|\d\s*(?:cr|lakh|lac)\b|cyber\s*(city|hub)|golf course|ready to move|under construction|\b(flat|apartment|buyer|home|homes|residential|projects|plots?|rtm|gurgaon|gurugram|widen|flexible|any budget)\b/.test(
      s,
    );
  if (!named && /\bprivana\b/.test(s))
    return plain("Which Privana project should I check?", [
      "Privana West",
      "Privana South",
      "Privana North",
    ]);
  if (!named && /\bdlf\b/.test(s) && !sales && !last)
    return plain("Which DLF project or area would you like to check?", [
      "DLF City Phase II",
      "The Skycourt",
      "Privana West",
    ]);
  if (
    !named &&
    !sales &&
    !airport &&
    !quote &&
    !/sec(?:tor)?[ -]*\d/.test(s) &&
    !(last && detail)
  )
    return plain(
      "I only help with DLF residential sales. Try a project name, budget and bedroom count.",
    );
  let specific =
    named || (quote || airport || (detail && !sales) ? last : null);
  if ((airport || quote) && !specific)
    return plain(
      "Which DLF project should I check?",
      airport
        ? ["The Skycourt airport drive", "The Ultima airport drive"]
        : ["Privana West exact price", "The Ultima exact price"],
    );
  if (named) brief.city = named.city;
  if (/\bplots?\b/.test(s)) brief.plot = true;
  if (/bhk|bedroom/.test(s)) delete brief.plot;
  const pool = projects.filter(
    (p) => !brief.plot || /plots/i.test(p.form.value),
  );
  const ranked = shortlist(pool, brief),
    p = specific || ranked[0];
  if (!p)
    return plain(
      hi
        ? "Is brief ka verified match nahi mila. Area ya timeline flexible hai?"
        : "No documented match for that combination. Can the buyer widen the area or change the timeline?",
      ["Widen the area", "Flexible timeline"],
      { brief },
    );
  const next = { brief, last: p.id };
  if (airport) return { type: "airport", p, state: next };
  if (!specific && brief.golf && brief.budget && !validRate(p, brief))
    return {
      type: "gap",
      p,
      state: next,
      buttons: ["Widen the area", p.name + " details"],
    };
  const focus = quote
    ? "quote"
    : /payment|plan\b/.test(s)
      ? "Payment"
      : /rera|possession date/.test(s)
        ? "Registration"
        : /amenities/.test(s)
          ? "Amenities"
          : /school/.test(s)
            ? "School"
            : /objection/.test(s)
              ? "check"
              : /pitch/.test(s)
                ? "pitch"
                : /photos?|brochure/.test(s)
                  ? "photos"
                  : null;
  const rate = validRate(p, brief),
    over = brief.budget && rate && rate.value > brief.budget;
  let reason = hi
    ? "DLF ka current rate nahi mila. Budget confirm nahi hai."
    : "No current DLF quote. Budget fit is unverified.";
  if (!brief.budget)
    reason = hi
      ? "Booking rate sales desk se confirm karein."
      : "Confirm current availability with DLF.";
  if (rate)
    reason = over
      ? "Above the buyer’s budget."
      : "Check taxes, extras and availability before quoting.";
  if (brief.beds && !p.beds.includes(brief.beds))
    reason = "Requested layout unverified here. Check the floor plan.";
  if (quote)
    reason =
      "No live floor sheet, PLC or parking breakdown. Request a written all-in quote for the exact unit.";
  if (
    hi &&
    !quote &&
    brief.budget &&
    !rate &&
    (!brief.beds || p.beds.includes(brief.beds))
  )
    reason =
      "Budget fit abhi confirm nahi hai. Pehle DLF se current rate lein.";
  return {
    type: "card",
    p,
    reason,
    focus,
    rate,
    intent: s,
    state: next,
    alternatives: specific ? [] : ranked.slice(1),
    specific: !!specific,
  };
}
