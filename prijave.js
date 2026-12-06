const get = id => document.getElementById(id);
const normalize = value => value.toLocaleLowerCase("sr-Latn").replaceAll("đ", "dj")
  .normalize("NFD").replace(/\p{M}/gu, "");
const compare = (a, b) => a.localeCompare(b, "sr-Latn");
const node = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
};

function showOpenTopics(groups) {
  const query = get("open-topics-query");
  const year = get("open-topics-year");
  const type = get("open-topics-type");
  const status = get("open-topics-status");
  const list = get("open-topics-list");
  const more = get("open-topics-more");
  query.value = new URLSearchParams(location.search).get("q") || "";
  const pageSize = 24;
  const rowCount = groups.reduce((sum, group) => sum + group.redovi.length, 0);
  const allRows = groups.flatMap(group => group.redovi);
  const typeCounts = new Map();
  for (const row of allRows) typeCounts.set(row.vrsta, (typeCounts.get(row.vrsta) || 0) + 1);
  [...typeCounts.keys()].sort(compare).forEach(label => type.add(new Option(label + " (" + typeCounts.get(label) + ")", label)));
  [...new Set(allRows.map(row => row.godina))].sort((a, b) => b - a).forEach(value => {
    year.add(new Option(String(value), String(value)));
  });

  function topic(group) {
    const entry = node("details", undefined, "open-topic-entry");
    const numbers = group.redovi.map(row => row.red).join(", ");
    const first = group.redovi[0];
    entry.append(node("summary", [first.naslov, first.godina, "Prijava " + numbers, group.veza].filter(Boolean).join(" · ")));
    for (const row of group.redovi) {
      const article = node("article");
      const heading = node("h3", "Prijava " + row.red + (group.veza ? " · " + row.naslov : ""));
      if (row.potvrdjenDosije) heading.append(node("small", " · potkrepljeno javnim izvorima"));
      const found = node("p", "Utvrđeno — " + row.nalaz);
      const missing = node("p", "Nedostaje — " + row.nedostaje);
      const provenance = node("p", "Izvor prijave — forum Bezbedan Balkan, oznaka " + row.red +
        (row.forumOtvoren ? ". Tema je otvorena pri proveri." : ". Tema je bila nedostupna pri proveri."));
      article.append(heading, found, missing, provenance);
      if (row.forumUrl) {
        const original = node("a", "Originalna tema na forumu");
        original.href = row.forumUrl;
        article.append(original);
      }
      const evidence = node("details");
      evidence.append(node("summary", "Dodatni izvori i šta potkrepljuju"));
      if (row.dodatniIzvor) evidence.append(node("p", row.dodatniIzvor));
      for (const [label, href] of row.izvori || []) {
        const link = node("a", label);
        link.href = href;
        const paragraph = node("p");
        paragraph.append(link);
        evidence.append(paragraph);
      }
      if (row.dosije) {
        const link = node("a", "Srodni dosije i izvori");
        link.href = "./index.html#dosije-" + row.dosije;
        const paragraph = node("p");
        paragraph.append(link);
        evidence.append(paragraph);
      }
      if (row.dosije || row.izvori?.length || row.dodatniIzvor) {
        evidence.append(node("p", row.nalaz));
        article.append(evidence);
      } else article.append(node("p", "Dodatni izvori — nema dovoljne javne potvrde."));
      entry.append(article);
    }
    return entry;
  }

  let matching = [];
  let shown = 0;
  function appendPage(moveFocus = false) {
    const entries = matching.slice(shown, shown + pageSize).map(topic);
    list.append(...entries);
    shown += entries.length;
    more.hidden = shown >= matching.length;
    if (moveFocus) entries[0]?.querySelector("summary").focus();
  }

  function update() {
    const words = normalize(query.value.trim()).split(/\s+/);
    matching = groups.filter(group => {
      if (status.value === "grouped" && !group.veza) return false;
      return group.redovi.some(row => {
        const context = Boolean(row.izvori?.length || row.dosije || row.dodatniIzvor);
        if (type.value && row.vrsta !== type.value) return false;
        if (year.value && String(row.godina) !== year.value) return false;
        if ((status.value === "context" && !context) || (status.value === "unconfirmed" && context)) return false;
        if (status.value === "confirmed" && !row.potvrdjenDosije) return false;
        const text = normalize([row.red, row.godina, row.naslov, row.nalaz, row.nedostaje].join(" "));
        return words.every(word => text.includes(word));
      });
    });
    const matchedRows = matching.reduce((sum, group) => sum + group.redovi.length, 0);
    get("open-topics-count").textContent = matchedRows + " od " + rowCount + " prijava";
    list.replaceChildren();
    shown = 0;
    appendPage();
  }

  query.addEventListener("input", update);
  year.addEventListener("change", update);
  type.addEventListener("change", update);
  status.addEventListener("change", update);
  more.addEventListener("click", () => appendPage(true));
  update();
}

function loadOpenTopics() {
  const data = location.protocol === "file:"
    ? Promise.resolve(globalThis.lokalniPodaci?.[2])
    : fetch("./data/otvorene-teme.json").then(response => {
      if (!response.ok) throw new Error("Prijave");
      return response.json();
    });
  data.then(showOpenTopics).catch(() => {
    get("open-topics-count").textContent = "Prijave trenutno nisu dostupne.";
  });
}

const toggle = get("open-topics-toggle");
if (toggle) {
  if (toggle.open) loadOpenTopics();
  else toggle.addEventListener("toggle", loadOpenTopics, { once: true });
} else loadOpenTopics();
