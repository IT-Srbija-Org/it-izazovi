const fields = {
  tipStete: ["Vrsta posledice", "Sve posledice"],
  uticaj: ["Uticaj", "Sve procene"],
  mesto: ["Lokacija", "Sve lokacije"],
  godina: ["Godina", "Sve godine"],
  sektor: ["Sektor", "Svi sektori"],
  vrsta: ["Vrsta problema", "Sve vrste"],
  posledica: ["Posledica", "Sve posledice"],
  nivo: ["Nivo ili tip ustanove", "Svi nivoi i tipovi"],
  potvrda: ["Vrsta potvrde", "Sve potvrde"],
  poklapanje: ["Veza sa Excelom", "Svi događaji"],
};

const get = id => document.getElementById(id);
const problemIcons = {
  "Sajber napad": "⚡",
  "Tehnički problem": "⚙",
  "Problem pri uvođenju": "⚑",
  "Zastoj nepoznatog uzroka": "⏸",
  "Privatnost": "🔒",
  "Tehnička nadogradnja": "⬆",
  "Fišing": "✉",
  "Promena sadržaja ili domena": "⇄",
  "Problem u radu sistema": "⚠",
};
const impactIcons = {
  "Širok dokumentovan uticaj": "▰",
  "Dokumentovana posledica": "◆",
  "Dokumentovan pokušaj": "○",
};
const controls = {};
const menu = get("view-menu");
get("menu-open").onclick = () => menu.showModal();
get("menu-close").onclick = get("menu-show").onclick = () => menu.close();
const sectionsMenu = get("sections-menu");
const sectionsButton = get("sections-open");
const sectionsOpen = () => sectionsButton.getAttribute("aria-expanded") === "true";
const setSectionsOpen = open => sectionsButton.setAttribute("aria-expanded", String(open));
sectionsButton.onclick = () => setSectionsOpen(!sectionsOpen());
sectionsMenu.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    setSectionsOpen(false);
    get(link.hash.slice(1)).focus({ preventScroll: true });
  });
});
document.addEventListener("click", event => {
  if (!sectionsButton.parentElement.contains(event.target)) setSectionsOpen(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && sectionsOpen()) {
    setSectionsOpen(false);
    sectionsButton.focus();
  }
});
const normalize = value => value.toLocaleLowerCase("sr-Latn").replaceAll("đ", "dj")
  .normalize("NFD").replace(/\p{M}/gu, "");
const compare = (a, b) => a.localeCompare(b, "sr-Latn");
const node = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
};

async function read(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  return response.json();
}

function incidentLabels(event) {
  const labels = node("div", undefined, "incident-labels");
  for (const [label, icon] of [[event.vrsta, problemIcons[event.vrsta]], [event.uticaj, impactIcons[event.uticaj]]]) {
    const badge = node("span", undefined, "incident-label");
    if (icon) {
      const symbol = node("span", icon);
      symbol.setAttribute("aria-hidden", "true");
      badge.append(symbol);
    }
    badge.append(label);
    labels.append(badge);
  }
  return labels;
}

function sourceKey(address) {
  const url = new URL(address);
  url.hash = "";
  url.hostname = url.hostname.replace(/^www\./, "");
  url.pathname = url.pathname.replace(/\/$/, "");
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return url.host + url.pathname + url.search;
}

const sourceRadius = count => 3 * Math.sqrt(count);

function start(events, sources) {
  const levels = ["Širok dokumentovan uticaj", "Dokumentovana posledica", "Dokumentovan pokušaj"];
  const colors = d3.scaleOrdinal(levels, ["#ac4728", "#237183", "#88672b"]);
  let selected = events.find(e => e.brojOsoba)?.id;
  const sourceById = new Map(sources.map(source => [source.id, source]));
  const catalog = events.map(event => {
    const links = event.izvori.map(id => sourceById.get(id).url);
    if (event.poklapanje === "postojeći") links.push(...event.forum.map(topic => topic.url));
    return {
      ...event,
      tipStete: event.procena?.tip || "Neocenjeno",
      godina: event.datum.slice(0, 4),
      sourceKeys: new Set(links.map(sourceKey)),
    };
  }).sort((a, b) => b.datum.localeCompare(a.datum));
  const countSources = rows => new Set(rows.flatMap(event => [...event.sourceKeys])).size;
  const picker = get("event-picker");

  function openCase(event) {
    const detail = get("dosije-" + event.id);
    detail.open = true;
    detail.querySelector("summary").focus({ preventScroll: true });
    detail.scrollIntoView({ block: "start" });
  }

  function pickEvents(title, rows, onSelect, action) {
    get("event-picker-title").textContent = title;
    const list = node("ul", undefined, "event-picker-list");
    for (const event of rows) {
      const item = node("li");
      const button = node("button");
      button.type = "button";
      button.append(node("strong", event.naslov), node("span", event.datum + " · " + event.institucija));
      button.onclick = () => {
        picker.close();
        onSelect(event);
      };
      item.append(button);
      list.append(item);
    }
    const body = get("event-picker-body");
    body.replaceChildren(list);
    if (action) body.append(action);
    picker.showModal();
  }
  const values = field => [...new Set(catalog.map(event => event[field]))].sort(compare);

  for (const [field, [label, empty]] of Object.entries(fields)) {
    const select = node("select");
    select.add(new Option(empty, ""));
    values(field).forEach(value => select.add(new Option(value, value)));
    const wrapper = node("label", label);
    wrapper.append(select);
    get("filters").append(wrapper);
    controls[field] = select;
    select.addEventListener("change", render);
  }

  function card(event) {
    const details = node("details");
    details.id = "dosije-" + event.id;
    const summary = node("summary");
    summary.append(node("h3", event.naslov));
    summary.append(node("span", [event.datum, event.institucija].join(" · "), "meta"), incidentLabels(event));
    const body = node("div", undefined, "detail");
    body.append(node("p", event.sazetak));
    body.append(node("p", [event.posledica, event.potvrda].join(" · "), "muted"));
    const facts = node("dl");
    if (event.procena) {
      const evidence = sourceById.get(event.procena.izvor);
      const link = node("a", evidence.izdavac);
      link.href = evidence.url;
      const reason = node("dd", event.procena.razlog + " ");
      reason.append(link);
      facts.append(node("dt", "Osnov procene"), reason, node("dt", "Novčana šteta"),
        node("dd", event.procena.utvrdjenaStetaRSD == null ? (event.finansijskiPodatak || "Iznos nije utvrđen u izvorima.") : event.procena.utvrdjenaStetaRSD.toLocaleString("sr-Latn") + " RSD"));
    }
    for (const [label, value] of [
      ["Procena uticaja", event.uticaj], ["Trajanje", event.trajanje || "Nije utvrđeno u izvorima."],
      ["Obim podataka", event.brojOsoba ? event.brojOsoba.toLocaleString("sr-Latn") + " osoba" : event.obim || "Broj ugroženih zapisa ili osoba nije utvrđen."],
      ["Uzrok", event.uzrok || (event.vrsta === "Fišing" ? "Lažno predstavljanje pošiljaoca." : "Dublji uzrok nije utvrđen u navedenim izvorima.")],
      ["Predlog redakcije", event.mera]
    ]) facts.append(node("dt", label), node("dd", value));
    body.append(facts);
    if (event.trag) body.append(node("p", event.trag));
    body.append(node("h4", "Vesti i dokumenti"));
    const list = node("ul");
    for (const id of event.izvori) {
      const source = sourceById.get(id);
      const link = node("a", [source.izdavac, source.objavljeno].filter(Boolean).join(" · "));
      link.href = source.url;
      const item = node("li");
      item.append(link);
      list.append(item);
    }
    body.append(list);
    body.append(node("h4", "Bezbedan Balkan"));
    if (!event.forum.length) body.append(node("p", "Odgovarajuća tema nije identifikovana u tabeli."));
    for (const topic of event.forum) {
      const a = node("a", "Tema iz reda " + topic.red + " · " + event.poklapanje);
      a.href = topic.url;
      body.append(a);
    }
    details.append(summary, body);
    return details;
  }

  function matches(event, ...except) {
    const query = normalize(get("query").value.trim());
    const searchable = normalize([event.naslov, event.institucija, event.sazetak, event.datum].join(" "));
    return query.split(/\s+/).every(word => searchable.includes(word)) &&
      Object.entries(controls).every(([key, control]) =>
        except.includes(key) || !control.value || control.value === event[key]);
  }

  function render() {
    const group = get("group").value;
    const visible = catalog.filter(event => matches(event));
    const order = get("sort").value;
    const active = Object.values(controls).filter(control => control.value).length + Number(Boolean(get("query").value.trim()));
    get("filter-total").textContent = active ? " · " + active : "";
    get("menu-show").textContent = "Prikaži rezultate (" + visible.length + ")";
    get("chart-title").textContent = "Događaji " + get("group").selectedOptions[0].text.toLowerCase();
    visible.sort((a, b) => order === "old" ? a.datum.localeCompare(b.datum) :
      (order === "impact" ? levels.indexOf(a.uticaj) - levels.indexOf(b.uticaj) : 0) || b.datum.localeCompare(a.datum));
    drawTimeline(visible);
    const impactContext = catalog.filter(e => matches(e, "tipStete", "uticaj"));
    const matrix = get("impact-rows");
    matrix.replaceChildren();
    for (const type of values("tipStete")) {
      const tr = node("tr");
      const heading = node("th", type);
      heading.scope = "row";
      tr.append(heading);
      for (const level of levels) {
        const rows = impactContext.filter(e => e.tipStete === type && e.uticaj === level);
        const total = rows.length;
        const sourceTotal = countSources(rows);
        const cell = node("td");
        const button = node("button", String(total));
        if (sourceTotal) {
          const point = node("span", undefined, "source-point");
          point.setAttribute("aria-hidden", "true");
          point.style.setProperty("--diameter", 2 * sourceRadius(sourceTotal) + "px");
          button.append(point, node("small", sourceTotal + " izv."));
        }
        const active = controls.tipStete.value === type && controls.uticaj.value === level;
        button.disabled = !total && !active;
        button.setAttribute("aria-pressed", String(active));
        button.setAttribute("aria-label", [type, level, total + " događaja", sourceTotal + " izvora"].join(" · "));
        button.onclick = () => {
          controls.tipStete.value = active ? "" : type;
          controls.uticaj.value = active ? "" : level;
          render();
          get("impact-rows").querySelector('[aria-label="' + button.getAttribute("aria-label") + '"]')?.focus();
        };
        cell.append(button); tr.append(cell);
      }
      matrix.append(tr);
    }
    drawMap(catalog.filter(e => matches(e, "mesto")));
    const context = catalog.filter(event => matches(event, group));
    const points = values(group).map(value => [value, context.filter(event => event[group] === value).length]);
    const maximum = Math.max(1, ...points.map(([, count]) => count));
    get("bars").replaceChildren(...points.map(([value, count]) => {
      const bar = node("button", undefined, "bar");
      bar.type = "button";
      bar.setAttribute("aria-pressed", String(controls[group].value === value));
      const track = node("span", undefined, "track");
      track.setAttribute("aria-hidden", "true");
      const fill = node("span", undefined, "fill");
      fill.style.width = (100 * count / maximum) + "%";
      track.append(fill);
      bar.append(node("span", value), track, node("span", String(count)));
      bar.addEventListener("click", () => {
        controls[group].value = controls[group].value === value ? "" : value;
        render();
        [...get("bars").children].find(button => button.firstChild.textContent === value)?.focus();
      });
      return bar;
    }));
    get("count").textContent = visible.length + " od " + catalog.length + " u zbirci";
    get("events").replaceChildren(...(visible.length ? visible.map(card) :
      [node("p", "Nema događaja za izabrane filtere.")]));
  }

  function drawMap(context) {
    const locations = [
      ["Subotica",19.67,46.10,-1], ["Bečej",20.03,45.62,0],
      ["Novi Sad",19.84,45.26,0], ["Stara Pazova",20.16,44.99,2],
      ["Beograd",20.46,44.81,5], ["Smederevo",20.93,44.66,16],
      ["Niš",21.90,43.32,0], ["Vladičin Han",22.06,42.71,0,-1]
    ];
    const projection = d3.geoMercator().fitExtent([[10,8],[197,200]], globalThis.obris);
    const byCity = d3.group(context, e => e.mesto);
    const totals = new Map([...byCity].map(([city, rows]) => [city, { events: rows.length, sources: countSources(rows) }]));
    const svg = d3.select("#map").selectAll("svg").data([null]).join("svg").attr("viewBox","27 0 174 210").attr("aria-label","Gradovi sa lokalnim događajima");
    svg.selectAll("path").data([globalThis.obris]).join("path").attr("d",d3.geoPath(projection)).attr("fill","#e4e9df").attr("stroke","#9bada8");
    const marks = svg.selectAll("g").data(locations.filter(([city]) => byCity.has(city)), d => d[0]).join("g").attr("role","button").attr("tabindex",0)
      .attr("aria-haspopup", "dialog")
      .attr("aria-label", ([city]) => city + ", događaji: " + (totals.get(city)?.events || 0) + ", izvori: " + (totals.get(city)?.sources || 0))
      .attr("transform", ([,lon,lat]) => "translate(" + projection([lon,lat]) + ")");
    function activate(city) {
      const filter = node("button", controls.mesto.value === city ? "Prikaži sve lokacije" : "Filtriraj na " + city);
      filter.onclick = () => {
        picker.close();
        controls.mesto.value = controls.mesto.value === city ? "" : city;
        render();
      };
      pickEvents(city, byCity.get(city), event => {
        if (controls.mesto.value && controls.mesto.value !== city) {
          controls.mesto.value = city;
          render();
        }
        openCase(event);
      }, filter);
    }
    marks.on("click", (_, [city]) => activate(city)).on("keydown", (event,[city]) => {
      if (["Enter"," "].includes(event.key)) { event.preventDefault(); activate(city); }
    });
    marks.selectAll("circle").data(d => [d]).join("circle").attr("r", ([city]) => sourceRadius(totals.get(city)?.sources || 0))
      .attr("fill",([city]) => controls.mesto.value === city ? "#a44628" : "#196980").attr("stroke","white");
    marks.selectAll("line").data(d => [d]).join("line")
      .attr("x1",d => 5 * (d[4] || 1)).attr("x2",d => 11 * (d[4] || 1))
      .attr("y2",d => d[3]).attr("stroke","#54716a");
    marks.selectAll("text").data(d => [d]).join("text").attr("x",d => 13 * (d[4] || 1))
      .attr("text-anchor",d => d[4] === -1 ? "end" : "start")
      .attr("y",d => 4+d[3]).attr("font-size",11)
      .text(([city]) => city + " · " + (totals.get(city)?.events || 0));
  }

  function drawTimeline(visible) {
    const [first,last] = d3.extent(catalog, e => Number(e.godina));
    get("period").textContent = first + " — " + last;
    const years = d3.range(first,last+1);
    const buckets = d3.group(visible, e => e.uticaj, e => +e.godina);
    const grid = node("div", undefined, "matrix");
    grid.style.gridTemplateColumns = "110px repeat(" + years.length + ", minmax(44px,1fr))";
    grid.append(node("span", "Uticaj", "axis"));
    const yearRows = new Map([...new Set(visible.map(e => +e.godina))].sort((a,b) => a-b).map((year,i) => [year,i+2]));
    function mobilePosition(element, column, row) {
      element.style.setProperty("--col", column);
      element.style.setProperty("--row", row || 1);
      if (!row) element.classList.add("desktop-only");
      return element;
    }
    grid.append(...years.map(y => mobilePosition(node("span", String(y), "year"),1,yearRows.get(y))));
    const chosen = visible.find(e => e.id === selected) || visible[0];
    for (const [index, level] of levels.entries()) {
      grid.append(mobilePosition(node("span", ["Širok uticaj","Posledica","Pokušaj"][index], "label"),index+2,1));
      for (const year of years) {
        const cell = node("div", undefined, "cell");
        const rows = buckets.get(level)?.get(year) || [];
        if (rows.length) {
          const [event] = rows;
          const grouped = rows.length > 1;
          const dot = node("button", grouped ? String(rows.length) : undefined, grouped ? "dot dot-group" : "dot");
          dot.type = "button";
          dot.id = "t-" + year + "-" + index;
          dot.title = grouped ? year + " · " + level + " · " + rows.length + " događaja" : event.naslov + " · " + event.datum;
          dot.setAttribute("aria-label", dot.title);
          dot.style.setProperty("--tone", colors(level));
          function select(item) {
            selected = item.id;
            drawTimeline(visible);
            get(dot.id).focus();
          }
          if (grouped) {
            dot.setAttribute("aria-haspopup", "dialog");
            dot.style.setProperty("--dot-size", Math.min(38, 14 * Math.sqrt(rows.length)) + "px");
            dot.onclick = () => pickEvents(year + " · " + level, rows, item => {
              selected = item.id;
              drawTimeline(visible);
              openCase(item);
            });
          } else {
            dot.setAttribute("aria-pressed", String(chosen?.id === event.id));
            dot.onclick = () => select(event);
          }
          cell.append(dot);
        }
        grid.append(mobilePosition(cell,index+2,yearRows.get(year)));
      }
    }
    get("timeline").replaceChildren(grid);
    const panel = get("spotlight");
    panel.replaceChildren();
    if (!chosen) { panel.textContent = "Nema događaja za ovaj izbor."; return; }
    const metric = chosen.brojOsoba ? chosen.brojOsoba.toLocaleString("sr-Latn") + " osoba" : chosen.trajanje || chosen.posledica;
    const story = node("div");
    const open = node("button", "Otvori dosije i izvore ↓");
    open.onclick = () => openCase(chosen);
    story.append(node("b", chosen.naslov), node("p", chosen.datum + " · " + chosen.institucija), incidentLabels(chosen), open);
    panel.append(node("strong",metric),story);
  }

  get("sort").addEventListener("change", render);
  get("group").addEventListener("change", render);
  get("query").addEventListener("input", render);
  get("clear").addEventListener("click", () => {
    for (const control of Object.values(controls)) control.value = "";
    get("query").value = "";
    render();
  });
  render();
}

const data = location.protocol === "file:"
  ? Promise.resolve(globalThis.lokalniPodaci)
  : Promise.all([read("./data/dogadjaji.json"), read("./data/izvori.json")]);

data
  .then(([events, sources]) => start(events, sources))
  .catch(() => {
    get("count").textContent = "Podaci nisu učitani. Proveri da li su svi fajlovi izveštaja u istom direktorijumu.";
  });

function showOpenTopics(groups) {
  const query = get("open-topics-query");
  const type = get("open-topics-type");
  const status = get("open-topics-status");
  const list = get("open-topics-list");
  const more = get("open-topics-more");
  const pageSize = 24;
  const rowCount = groups.reduce((sum, group) => sum + group.redovi.length, 0);
  const types = new Set(groups.flatMap(group => group.redovi.map(row => row.vrsta)));
  [...types].sort(compare).forEach(label => type.add(new Option(label, label)));

  function topic(group) {
    const entry = node("details", undefined, "open-topic-entry");
    const numbers = group.redovi.map(row => row.red).join(", ");
    const first = group.redovi[0];
    entry.append(node("summary", [first.naslov, first.godina, "Excel " + numbers, group.veza].filter(Boolean).join(" · ")));
    for (const row of group.redovi) {
      const article = node("article");
      const heading = node("h3", "Red " + row.red + (group.veza ? " · " + row.naslov : ""));
      const found = node("p", "Utvrđeno — " + row.nalaz);
      const missing = node("p", "Nedostaje — " + row.nedostaje);
      const provenance = node("p", "Izvor prijave — Bezbedan Balkan, red " + row.red +
        (row.forumOtvoren ? ". Tema je otvorena pri proveri." : ". Tema je bila nedostupna pri proveri."));
      article.append(heading, found, missing, provenance);
      if (row.dodatniIzvor) article.append(node("p", "Dodatni izvor — " + row.dodatniIzvor));
      for (const [label, href] of row.izvori || []) {
        const link = node("a", label);
        link.href = href;
        const paragraph = node("p");
        paragraph.append(link);
        article.append(paragraph);
      }
      if (row.dosije) {
        const link = node("a", "Srodni dosije i izvori");
        link.href = "#dosije-" + row.dosije;
        link.addEventListener("click", event => {
          const detail = get("dosije-" + row.dosije);
          if (detail) detail.open = true;
          else {
            event.preventDefault();
            get("clear").click();
            const resetDetail = get("dosije-" + row.dosije);
            if (resetDetail) {
              resetDetail.open = true;
              resetDetail.querySelector("summary").focus();
              resetDetail.scrollIntoView({ block: "start" });
            }
          }
        });
        const paragraph = node("p");
        paragraph.append(link);
        article.append(paragraph);
      }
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
        if (status.value === "context" && !context || status.value === "unconfirmed" && context) return false;
        const text = normalize([row.red, row.godina, row.naslov, row.nalaz, row.nedostaje].join(" "));
        return words.every(word => text.includes(word));
      });
    });
    const matchedRows = matching.reduce((sum, group) => sum + group.redovi.length, 0);
    get("open-topics-count").textContent = matchedRows + " od " + rowCount + " Excel redova";
    list.replaceChildren();
    shown = 0;
    appendPage();
  }

  query.addEventListener("input", update);
  type.addEventListener("change", update);
  status.addEventListener("change", update);
  more.addEventListener("click", () => appendPage(true));
  update();
}

const openTopics = location.protocol === "file:"
  ? Promise.resolve(globalThis.lokalniPodaci?.[2])
  : read("./data/otvorene-teme.json");
openTopics.then(showOpenTopics).catch(() => {
  get("open-topics-count").textContent = "Excel teme trenutno nisu dostupne.";
});
