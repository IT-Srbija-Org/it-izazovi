const fs = require("node:fs");
const path = require("node:path");

const files = ["dogadjaji.json", "izvori.json", "otvorene-teme.json"];
const data = files.map(file =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "data", file), "utf8")));

fs.writeFileSync(path.join(__dirname, "lokalni-podaci.js"),
  "globalThis.lokalniPodaci = " + JSON.stringify(data, null, 2) + ";\n", "utf8");
