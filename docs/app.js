import { reply, validRate } from "./engine.js";
const $ = (s) => document.querySelector(s),
  byId = (id) => projects.find((p) => p.id === id);
const esc = (t) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (k) => '<svg><use href="#' + k + '"/></svg>';
let projects = [],
  sessions = [],
  active,
  filter = "All",
  worker,
  busy = false;
const link = (url, title, cls = "") =>
  '<a target="_blank" rel="noopener noreferrer" class="' +
  cls +
  '" href="' +
  esc(url) +
  '">' +
  esc(title) +
  "</a>";
const badge = (f) =>
  f
    ? link(f.url, f.label, "source " + f.label.split(" ")[0].toLowerCase())
    : "";
const show = (f) => (f ? esc(f.value) + " " + badge(f) : "Unverified");
const row = (title, v) =>
  '<div class="row"><strong>' + esc(title) + "</strong> " + v + "</div>";
const field = (p, k, force = false) =>
  p.facts[k] || force ? row(k, show(p.facts[k])) : "";
const btn = (text, act = "ask", val = text) =>
  "<button data-" + act + '="' + esc(val) + '">' + esc(text) + "</button>";
const buttons = (a) =>
  '<div class="buttons">' + a.map((t) => btn(t)).join("") + "</div>";
const photo = (p) =>
  p.photos.length
    ? '<img alt="" src="assets/' + p.id + '.webp">'
    : '<div class="placeholder">' + icon("mark") + "</div>";
const tile = (p) =>
  '<button class="tile" data-open="' +
  p.id +
  '">' +
  photo(p) +
  "<b>" +
  esc(p.name) +
  "</b><span>" +
  esc(p.city) +
  " · " +
  (p.soldOut ? "Sold out" : esc(p.status.value)) +
  "</span></button>";
function heading(p) {
  return (
    '<div class="head">' +
    (p.photos.length ? photo(p) : "") +
    "<div><h2>" +
    esc(p.name) +
    "</h2>" +
    esc(p.city) +
    " · " +
    show(p.location) +
    "</div></div>"
  );
}
function money(f) {
  const v = Array.isArray(f.value) ? f.value.join("–") : f.value;
  const beds = f.bhk
    ? (Array.isArray(f.bhk) ? f.bhk.join("/") : f.bhk) + " BHK · "
    : "";
  return (
    beds +
    "₹" +
    v +
    " Cr · " +
    new Date(f.observed + "-01T00:00:00Z").toLocaleString("en-GB", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }) +
    " " +
    badge(f)
  );
}
function prices(p, brief = {}, full = false) {
  const rate = validRate(p, brief);
  const resale = p.resale.filter(
    (f) => full || !brief.beds || brief.beds === f.bhk,
  );
  let html = row(
    "DLF booking",
    rate
      ? money(rate)
      : p.soldOut
        ? "Sold out " + badge(p.source)
        : "Current price unavailable " + badge(p.source),
  );
  if (full)
    for (const f of p.history)
      html += row("DLF archive", esc(f.description) + " · " + money(f));
  if (resale.length)
    html += row(
      "Resale only",
      resale
        .map((f) => money(f) + (full ? " · " + esc(f.description) : ""))
        .join(" &nbsp; / &nbsp; "),
    );
  else if (full) html += row("Resale", "No verified sample");
  return html;
}
function route(p, key) {
  const f = p.facts[key];
  return f
    ? row(
        key,
        show(f) +
          ' <span class="fine">' +
          esc(f.note.split(" · ")[0]) +
          " · no traffic</span>",
      )
    : "";
}
function render(a) {
  const {
    p,
    type,
    state: { brief: b = {} },
    focus,
  } = a;
  if (type === "text") return "<p>" + esc(a.text) + "</p>" + buttons(a.buttons);
  if (type === "gap")
    return (
      "<p>No verified DLF booking within that cap. Nearby lead — <b>" +
      esc(p.name) +
      "</b>, " +
      show(p.location) +
      ". " +
      show(p.status) +
      ". " +
      badge(p.facts.Corridor) +
      "</p>" +
      prices(p, b) +
      buttons(a.buttons)
    );
  if (type === "airport") {
    const ad = p.facts["Airport claim"],
      own = p.facts["IGI T3"];
    return (
      '<div class="response"><h2>' +
      esc(p.name) +
      '</h2><p>Airport check</p><div class="compare"><div><b>DLF claim</b><br>' +
      (ad ? show(ad) : "No verified time claim") +
      "</div><div><b>Routed to IGI T3</b><br>" +
      (own ? show(own) : "No measured route") +
      '</div></div><p class="fine">' +
      (own ? esc(own.note) + ". " : "") +
      "Confirm the terminal and check live traffic before departure.</p></div>" +
      buttons(["Project details"])
    );
  }
  const f = p.facts;
  const layout =
    show(p.size) +
    (f["Carpet area"]
      ? " · " +
        esc(f["Carpet area"].value.split(" across")[0]) +
        " carpet (project range) " +
        badge(f["Carpet area"])
      : f["Example sizes"] && (!b.beds || b.beds === 3)
        ? " · " + show(f["Example sizes"])
        : "");
  let html = '<div class="response">' + heading(p);
  if (!a.specific && b.cyber && p.id === "p8")
    html +=
      '<p class="fine">' +
      (b.hi
        ? "Cyber City ke liye ready option. Is layout ka rate alag se check karein."
        : "Short commute and a nearby school. Confirm the exact plot and occupancy certificate.") +
      " " +
      badge(p.pitch) +
      "</p>";
  if (focus === "quote")
    html += '<div class="warning">' + esc(a.reason) + "</div>";
  html +=
    row(
      "Possession",
      show(p.status) +
        (p.id === "p23" ? " · " + show(f["DLF possession"]) : ""),
    ) +
    row("Layout", layout) +
    prices(p, b);
  if (p.id === "p8")
    html +=
      '<p class="fine">Directory says ready. Premium page still lists construction. Check this plot. ' +
      badge(f["Category page"]) +
      "</p>";
  if (p.id === "p23")
    html +=
      field(p, "RERA date") +
      '<p class="fine">The dates differ. Confirm the handover in writing.</p>';
  if (
    !a.specific &&
    b.budget &&
    b.beds &&
    !a.rate &&
    p.history.some((x) => x.bhk === b.beds)
  )
    html += row(
      "DLF archive",
      "Historical only · " + money(p.history.find((x) => x.bhk === b.beds)),
    );
  if (focus === "quote" && !p.resale.some((x) => !b.beds || b.beds === x.bhk))
    html += "<p>No verified comparable ask for that layout.</p>";
  if (
    (b.cyber ||
      !a.specific ||
      /commute|cyber|distance/i.test(a.intent || "")) &&
    f["Cyber Hub"]
  )
    html += route(p, "Cyber Hub");
  if (focus === "School" || b.school || (!a.specific && b.cyber && f.School))
    html += field(p, "School", true);
  if (focus === "Registration")
    html +=
      field(p, "Registration", true) +
      (p.id === "p23" ? "" : field(p, "RERA date", true));
  if (["Payment", "Amenities"].includes(focus)) html += field(p, focus, true);
  if (["pitch", "check"].includes(focus))
    html += row(focus === "pitch" ? "Try saying" : "Watch for", show(p[focus]));
  if (!focus && /\b(nearby|distance|how far)\b/i.test(a.intent))
    html += field(p, "Nearby", true) + field(p, "Office");
  if (focus === "photos")
    html +=
      p.photos.map((x) => row("Image / plan", show(x))).join("") ||
      "<p>No verified image.</p>";
  if (focus !== "quote")
    html += '<div class="warning">' + esc(a.reason) + "</div>";
  html +=
    '</div><div class="buttons">' +
    btn(b.hi ? "Details dekhein" : "Project details", "open", p.id);
  if (f["IGI T3"])
    html += btn(
      b.hi ? "Airport ka time" : "Airport drive",
      "ask",
      p.name + " airport drive",
    );
  html +=
    btn(
      b.hi ? "Payment plan batao" : "Payment plan",
      "ask",
      p.name + " payment plan",
    ) + "</div>";
  if (a.alternatives?.length) {
    html +=
      "<details><summary>" +
      (b.hi ? "Aur options" : "Other leads") +
      " · " +
      a.alternatives
        .slice(0, 3)
        .map((i) => esc(i.name))
        .join(", ") +
      '</summary><p class="fine">Layout and timing candidates. Check booking price and inventory individually.</p>';
    for (const r of a.alternatives)
      html +=
        btn(r.name, "open", r.id) +
        show(r.status) +
        (r.soldOut ? " · sold out " + badge(r.source) : "") +
        "<br>";
    html += "</details>";
  }
  return html;
}
function modal(title, html) {
  $("#dt b").textContent = title;
  $("#details").innerHTML = html;
  $("dialog").showModal();
  $("dialog").scrollTop = 0;
}
function openProject(p) {
  let html =
    heading(p) +
    row("Status", show(p.status)) +
    row("Layout", show(p.size)) +
    row("Format", show(p.form)) +
    prices(p, {}, true);
  html +=
    '<p class="fine">Archive prices are historical starting points. Resale asks are examples, never a DLF offer. Dates show when the price was checked.</p>';
  for (const [k, v] of Object.entries(p.facts)) {
    if (
      v ||
      (p.depth === "profile" &&
        ["Registration", "RERA date", "Payment", "DLF possession"].includes(k))
    )
      html += field(p, k, true);
    if (v?.seconds)
      html +=
        '<div class="fine">' +
        esc(v.note) +
        " · " +
        link(v.origin, "Origin") +
        " · " +
        link(v.end, "Destination") +
        "</div>";
  }
  html +=
    row("Talking point", show(p.pitch)) + row("Check first", show(p.check));
  for (const ph of p.photos) html += row("Visual", show(ph));
  html +=
    row("Project", link(p.website, "DLF project page")) +
    btn("Ask about this project", "ask", p.name + " details");
  modal(p.depth === "profile" ? "Detailed profile" : "Project overview", html);
}
function showDir() {
  $("#start").hidden = true;
  $("#messages").hidden = true;
  $("#dock").hidden = true;
  $("#library").hidden = false;
  $("#title").textContent = "Research";
  $("#scroll").scrollTop = 0;
  const query = $("#search").value.toLowerCase();
  $("#cards").innerHTML =
    projects
      .filter(
        (p) =>
          [p.name, p.city, p.location.value, p.form.value, p.size?.value]
            .join(" ")
            .toLowerCase()
            .includes(query) &&
          (filter === "All" ||
            (filter === "Deep profiles"
              ? p.depth === "profile"
              : filter === "Sold out"
                ? p.soldOut
                : p.status.value === filter)),
      )
      .map(tile)
      .join("") || "<p>No results.</p>";
}
function enter(session) {
  active = session;
  const empty = !session?.turns.length;
  const brief = session?.state?.brief;
  $("#title").textContent = brief?.budget
    ? "Buyer brief · ₹" + brief.budget + " Cr cap"
    : "Buyer brief";
  $("#library").hidden = true;
  $("#start").hidden = !empty;
  $("#messages").hidden = empty;
  $("#dock").hidden = empty;
  $(empty ? "#homeInput" : "#dock").append($("#ask"));
  $("#history").innerHTML =
    sessions.map((c, i) => btn(c.turns[0].query, "session", i)).join("") ||
    "<p>Conversations stay in this tab until you lock or reload.</p>";
  if (active)
    $("#history").children[sessions.indexOf(active)].classList.add("selected");
  $("#messages").innerHTML = empty
    ? ""
    : active.turns
        .map(
          ({ query, result, ocr }) =>
            '<article><div class="user">' +
            (ocr ? "Screenshot · " : "") +
            esc(query) +
            '</div><div class="from">' +
            icon("mark") +
            " Sales Copilot</div>" +
            render(result) +
            "</article>",
        )
        .join("");
  $("#scroll").scrollTop = 0;
  if (!empty)
    $("#messages").lastElementChild.scrollIntoView({ block: "start" });
  $("#q").value = "";
  $("#notice").textContent = "";
}
function send(query, ocr = false) {
  if (!query.trim() || busy) return;
  if (!active) {
    active = { turns: [], state: {} };
    sessions.unshift(active);
  }
  const result = reply(query, active.state, projects);
  active.state = result.state;
  active.turns.push({ query, result, ocr });
  enter(active);
}
$("#login").onsubmit = async (e) => {
  e.preventDefault();
  $("#error").textContent = "";
  $("#login button").disabled = true;
  try {
    const res = await fetch("catalog.bin");
    if (!res.ok) throw Error("network");
    const data = new Uint8Array(await res.arrayBuffer());
    const raw = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode($("#code").value.trim()),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    const key = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: data.slice(0, 16),
        iterations: 600000,
      },
      raw,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"],
    );
    const bytes = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: data.slice(16, 28) },
      key,
      data.slice(28),
    );
    projects = JSON.parse(new TextDecoder().decode(bytes)).projects;
    $("#code").value = "";
    $("#gate").hidden = true;
    $("#app").hidden = false;
    $("#featured").innerHTML = ["p8", "p11", "p10", "p23"]
      .map((i) => tile(byId(i)))
      .join("");
    enter(null);
  } catch (err) {
    $("#error").textContent =
      err.name === "OperationError"
        ? "Incorrect access code. Try again."
        : "Cannot open research. Check the connection and use HTTPS or localhost.";
  } finally {
    $("#login button").disabled = false;
  }
};
$("#logout").onclick = () => {
  worker?.terminate();
  location.reload();
};
$("#ask").onsubmit = (e) => {
  e.preventDefault();
  send($("#q").value.trim());
};
$("#q").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $("#ask").requestSubmit();
  }
};
$("#new").onclick = () => enter(null);
$("#directory").onclick =
  $("#viewAll").onclick =
  $("#search").oninput =
    showDir;
$("#help").onclick = () =>
  modal(
    "Sources & coverage",
    "<h2>How to read an answer</h2><p>Research checked 16 December 2026. Covers the " +
      link("https://www.dlf.in/listing.php", "DLF directory") +
      " and selected additional residential pages. Choose a label to open the evidence.</p><p><b>DLF or RERA</b> · Official listings, filings and historical offers. A sold-out development can be occupied or still under construction.</p><p><b>Listing site</b> · Selected seller asks. These can change and do not establish a booking price.</p><p><b>Own estimate</b> · Routes computed with OSRM using OpenStreetMap data, without traffic. Cyber Hub is the office-area proxy. Confirm the actual gate.</p><p><b>Pitch idea</b> · Conversation suggestions. Verify the premise with the linked source.</p><p>No current developer inventory feed. Unverified fields are left open. A two-year request uses ready homes conservatively. Screenshots are read on this device in English or Romanised Hindi. Check extracted text before quoting. Lock or reload to clear conversations.</p>",
  );
$("#close").onclick = () => $("dialog").close();
document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (t?.id === "menuBtn") {
    $("aside").classList.toggle("open");
    return;
  }
  if (!$("aside").contains(e.target) || t) $("aside").classList.remove("open");
  if (!t) return;
  const { ask, open, session } = t.dataset;
  if (t.closest(".starters")) send(t.textContent);
  if (ask) {
    $("dialog").close();
    send(ask);
  }
  if (open) openProject(byId(open));
  if (session != null) enter(sessions[+session]);
  if (t.closest("#filters")) {
    $("#filters .selected").classList.remove("selected");
    t.classList.add("selected");
    filter = t.textContent;
    showDir();
  }
});
async function scan(file) {
  if (!file || busy) return;
  busy = true;
  const session = active;
  $("#notice").textContent = "Reading on device…";
  $("#submit").disabled = true;
  let text = "";
  try {
    if (file.size > 12000000) throw Error();
    const bmp = await createImageBitmap(file);
    const canvas = document.createElement("canvas"),
      ratio = Math.min(2, 2500 / Math.max(bmp.width, bmp.height));
    canvas.width = bmp.width * ratio;
    canvas.height = bmp.height * ratio;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.filter = "grayscale(1) contrast(1.25)";
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const path = new URL("vendor/", location.href).href;
    worker ??= await Tesseract.createWorker("eng", 1, {
      workerPath: path + "worker.min.js",
      corePath: path + "tesseract-core-lstm.wasm.js",
      langPath: path.slice(0, -1),
      workerBlobURL: false,
      cacheMethod: "none",
    });
    await worker.setParameters({ tessedit_pageseg_mode: "11" });
    const { data } = await worker.recognize(canvas);
    if (data.confidence >= 45 && data.text.replace(/[^a-z]/gi, "").length >= 5)
      text = data.text.trim().replace(/\s+/g, " ").slice(0, 1800);
  } catch {
    worker?.terminate();
    worker = null;
  } finally {
    busy = false;
    $("#submit").disabled = false;
    $("#file").value = "";
  }
  if (session !== active || !$("#library").hidden) {
    $("#notice").textContent = "";
    return;
  }
  if (text) send([$("#q").value.trim(), text].filter(Boolean).join(" "), true);
  else
    $("#notice").textContent =
      "Couldn’t read that image. Crop the message or type it.";
}
$("#upload").onclick = () => $("#file").click();
$("#file").onchange = (e) => scan(e.target.files[0]);
document.addEventListener("paste", (e) => {
  if (!projects.length || !$("#library").hidden || $("dialog").open) return;
  const f = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
  if (f) {
    e.preventDefault();
    scan(f);
  }
});
