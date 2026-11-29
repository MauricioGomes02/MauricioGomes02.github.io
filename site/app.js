const form = document.querySelector("#filters");
const search = document.querySelector("#search");
const status = document.querySelector("#result-status");
const cards = document.querySelector("#cards");
const template = document.querySelector("#project-card");
const technologyNames = new Map([
  ["dotnet", ".NET"],
  ["node-js", "Node.js"],
  ["docker-compose", "Docker Compose"],
  ["postgresql", "PostgreSQL"],
  ["mysql", "MySQL"],
  ["opentelemetry", "OpenTelemetry"],
  ["kafka", "Kafka"],
  ["terraform", "Terraform"],
  ["vue", "Vue.js"],
]);

const normalize = (text) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const label = (slug) => technologyNames.get(slug) ?? slug.replaceAll("-", " ");

function makeCard(project, taxonomy) {
  const card = template.content.cloneNode(true);
  card.querySelector("h3").textContent = project.title;
  card.querySelector(".summary").textContent = project.summary;
  card.querySelector(".project-type").textContent = taxonomy.types[project.type];
  card.querySelector(".project-status").textContent = taxonomy.statuses[project.status];
  card.querySelector(".areas").textContent = project.categories.map((area) => taxonomy.categories[area]).join(" · ");

  const tags = card.querySelector(".tags");
  for (const value of [...project.languages, ...project.technologies.map(label)]) {
    const item = document.createElement("li");
    item.textContent = value;
    tags.append(item);
  }
  tags.hidden = tags.childElementCount === 0;

  const code = card.querySelector(".project-code");
  code.href = project.repoUrl;
  code.setAttribute("aria-label", "Código-fonte de " + project.title);
  const readme = card.querySelector(".project-readme");
  if (project.readmeUrl) {
    readme.href = project.readmeUrl;
    readme.setAttribute("aria-label", "README de " + project.title);
  } else {
    readme.remove();
  }
  return card;
}

function setup({ projects, taxonomy }) {
  const fields = [
    { name: "category", values: (project) => project.categories, label: (value) => taxonomy.categories[value] },
    { name: "language", values: (project) => project.languages, label: (value) => value },
    { name: "technology", values: (project) => project.technologies, label },
    { name: "concept", values: (project) => project.concepts, label },
    { name: "type", values: (project) => [project.type], label: (value) => taxonomy.types[value] },
    { name: "status", values: (project) => [project.status], label: (value) => taxonomy.statuses[value] },
  ];
  const params = new URLSearchParams(location.search);
  for (const field of fields) {
    field.select = form.elements.namedItem(field.name);
    const options = [...new Set(projects.flatMap(field.values))]
      .sort((a, b) => field.label(a).localeCompare(field.label(b), "pt-BR"));
    for (const value of options) {
      field.select.add(new Option(field.label(value), value));
    }
    const selected = params.get(field.name);
    if (options.includes(selected)) field.select.value = selected;
  }
  search.value = params.get("q") ?? "";

  const entries = projects.map((project) => ({
    project,
    text: normalize([
      project.name, project.title, project.summary, ...project.topics,
      ...fields.flatMap((field) => field.values(project).flatMap((value) => [value, field.label(value)])),
    ].join(" ")),
  }));

  function render() {
    const keywords = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    const active = fields.filter((field) => field.select.value);
    const matches = entries.filter(({ project, text }) =>
      keywords.every((word) => text.includes(word)) &&
      active.every((field) => field.values(project).includes(field.select.value)),
    );
    const fragment = document.createDocumentFragment();
    for (const { project } of matches) fragment.append(makeCard(project, taxonomy));
    cards.replaceChildren(fragment);
    status.textContent = matches.length === 1
      ? "1 projeto"
      : matches.length > 0 ? matches.length + " projetos" : "Nenhum projeto encontrado.";

    const url = new URL(location.href);
    for (const field of fields) url.searchParams.delete(field.name);
    url.searchParams.delete("q");
    if (search.value.trim()) url.searchParams.set("q", search.value.trim());
    for (const field of active) url.searchParams.set(field.name, field.select.value);
    if (url.href !== location.href) history.replaceState(null, "", url);
  }

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("change", render);
  form.addEventListener("reset", () => requestAnimationFrame(render));
  search.addEventListener("input", render);
  form.hidden = false;
  document.querySelector(".search-field").hidden = false;
  render();
}

status.textContent = "Carregando projetos…";
try {
  const response = await fetch(new URL("catalog.json", import.meta.url));
  if (!response.ok) throw new Error("HTTP " + response.status);
  setup(await response.json());
} catch (error) {
  console.error(error);
  status.textContent = "";
  document.querySelector("#catalog-error").hidden = false;
}
