import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import Ajv from "ajv";
import { parse } from "yaml";

const owner = "MauricioGomes02";
const inclusionTopic = "engineering-portfolio";
const maxMetadataBytes = 16_384;
const api = new URL("https://api.github.com/");
const root = new URL("../", import.meta.url);
const readJson = async (path) => JSON.parse(await readFile(new URL(path, root), "utf8"));
const [taxonomy, schema, curated] = await Promise.all([
  readJson("data/taxonomy.json"),
  readJson("data/project.schema.json"),
  readJson("data/curated.json"),
]);

const validate = new Ajv({ allErrors: true }).compile(schema);

function validateMetadata(metadata, repository) {
  if (!validate(metadata)) {
    throw new Error(repository + ": " + validate.errors.map(({ instancePath, message }) =>
      (instancePath || "metadados") + " " + message).join(", "));
  }

  const values = [
    ["type", [metadata.type], taxonomy.types],
    ["status", [metadata.status], taxonomy.statuses],
    ["categories", metadata.categories, taxonomy.categories],
  ];
  for (const [field, entries, allowed] of values) {
    for (const value of entries) {
      if (!Object.hasOwn(allowed, value)) {
        throw new Error(repository + ": valor desconhecido em " + field + " (" + value + ")");
      }
    }
  }
}

async function request(path, { optional = false } = {}) {
  const headers = { Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  }
  const response = await fetch(new URL(path, api), { headers, signal: AbortSignal.timeout(15_000) });

  if (optional && response.status === 404) return null;
  if (!response.ok) {
    throw new Error("GitHub respondeu HTTP " + response.status + " para " + path);
  }
  return response;
}

async function listPublicRepositories() {
  const repositories = [];
  for (let page = 1; ; page += 1) {
    const response = await request("users/" + owner + "/repos?type=owner&per_page=100&page=" + page);
    repositories.push(...await response.json());
    if (!response.headers.get("link")?.includes('rel="next"')) break;
  }
  return repositories.filter((repository) =>
    repository.private === false &&
    repository.visibility === "public" &&
    !repository.fork &&
    repository.owner.login.toLowerCase() === owner.toLowerCase() &&
    (Object.hasOwn(curated, repository.name) || repository.topics?.includes(inclusionTopic)));
}

async function getProject(repository) {
  const path = "repos/" + owner + "/" + encodeURIComponent(repository.name);
  const metadataResponse = await request(path + "/contents/lab.yaml", { optional: true });
  let metadata = curated[repository.name];

  if (metadataResponse) {
    const file = await metadataResponse.json();
    if (file.type !== "file" || file.encoding !== "base64" || file.size > maxMetadataBytes) {
      throw new Error(repository.name + ": lab.yaml deve ser um arquivo YAML de até 16 KiB.");
    }
    metadata = parse(Buffer.from(file.content, "base64").toString("utf8"), { maxAliasCount: 0 });
  }
  if (!metadata) {
    throw new Error(repository.name + ": adicione lab.yaml ao usar o tópico " + inclusionTopic + ".");
  }
  validateMetadata(metadata, repository.name);

  const readmeResponse = await request(path + "/readme", { optional: true });
  const readme = readmeResponse ? await readmeResponse.json() : null;
  return {
    ...metadata,
    name: repository.name,
    status: repository.archived ? "archived" : metadata.status,
    languages: metadata.languages ?? (repository.language ? [repository.language] : []),
    topics: (repository.topics ?? []).filter((topic) => topic !== inclusionTopic),
    repoUrl: repository.html_url,
    readmeUrl: readme?.html_url ?? null,
  };
}

async function build() {
  for (const [name, metadata] of Object.entries(curated)) validateMetadata(metadata, name);

  const repositories = await listPublicRepositories();
  const projects = [];
  for (const repository of repositories) {
    projects.push(await getProject(repository));
  }

  projects.sort((a, b) => Number(b.featured) - Number(a.featured) ||
    a.title.localeCompare(b.title, "pt-BR"));

  const output = new URL("dist/", root);
  await mkdir(output, { recursive: true });
  await cp(new URL("site/", root), output, { recursive: true });
  await writeFile(new URL("catalog.json", output), JSON.stringify({ taxonomy, projects }));
  console.log(projects.length + " projetos públicos incluídos em dist/catalog.json.");
}

try {
  await build();
} catch (error) {
  console.error("Falha ao gerar o catálogo. " + error.message);
  process.exitCode = 1;
}
