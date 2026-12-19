// Runs before every build. Checks each page text file against the rules of the
// editor (src/admin/config.yml). If something is wrong the build stops, and
// Vercel keeps the current site online: a bad edit can never go live.
import fs from "node:fs";
import yaml from "js-yaml";

const config = yaml.load(fs.readFileSync("src/admin/config.yml", "utf8"));
const problems = [];

function check(field, value, where) {
  const label = `${where} › ${field.label}`;
  const required = field.required !== false;
  const empty = value === undefined || value === null || (typeof value === "string" && !value.trim());
  if (empty) {
    if (required) problems.push(`${label} : vide`);
    return;
  }
  if (field.widget === "object") {
    if (typeof value !== "object") return problems.push(`${label} : format inattendu`);
    for (const f of field.fields) check(f, value[f.name], label);
  } else if (field.widget === "list") {
    if (!Array.isArray(value)) return problems.push(`${label} : format inattendu`);
    if (field.min !== undefined && value.length < field.min) problems.push(`${label} : ${value.length} élément(s), minimum ${field.min}`);
    if (field.max !== undefined && value.length > field.max) problems.push(`${label} : ${value.length} élément(s), maximum ${field.max}`);
    value.forEach((item, i) => {
      if (field.field) check(field.field, item, `${label} ${i + 1}`);
      else for (const f of field.fields || []) check(f, item?.[f.name], `${label} ${i + 1}`);
    });
  } else if (typeof value === "string" && field.pattern) {
    if (!new RegExp(field.pattern[0]).test(value)) problems.push(`${label} : ${field.pattern[1]}`);
  }
}

for (const collection of config.collections) {
  for (const file of collection.files || []) {
    let data;
    try {
      data = JSON.parse(fs.readFileSync(file.file, "utf8"));
    } catch (e) {
      problems.push(`${file.label} : fichier illisible (${e.message})`);
      continue;
    }
    for (const f of file.fields) check(f, data[f.name], file.label);
  }
}

if (problems.length) {
  console.error("\nTextes du site : à corriger avant publication\n- " + problems.join("\n- ") + "\n");
  process.exit(1);
}
console.log("Textes du site : OK");
