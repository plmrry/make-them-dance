import fs from "node:fs/promises";
import path from "node:path";
import * as d3 from "d3";
import { ts } from "ts-morph";

type Branch = { children?: Branch[]; label: string };
type FileImports = { hasDependencies: boolean; importers: Set<string> };

function buildBranch(file: string, ancestors: ReadonlySet<string>): Branch {
  included.add(file);
  const { importers } = graph.get(file)!;
  const count = String(importers.size).padStart(2, "0");
  const label = `${path.relative(directory, file)} (${count})`;
  if (ancestors.has(file)) return { label: `${label} (cycle)` };

  const nextAncestors = new Set(ancestors).add(file);
  const children = [...importers]
    .toSorted()
    .map((importer) => buildBranch(importer, nextAncestors));
  return { children, label };
}

function renderBranches(
  node: d3.HierarchyNode<Branch>,
  prefix: string,
): string[] {
  const children = node.children ?? [];
  return children.flatMap((child, index) => {
    const last = index === children.length - 1;
    const branch = last ? "└── " : "├── ";
    const continuation = last ? "    " : "│   ";
    return [
      `${prefix}${branch}${child.data.label}`,
      ...renderBranches(child, prefix + continuation),
    ];
  });
}

const source = "src/app/(main)";
const repo = path.resolve(import.meta.dirname, "..");
const directory = path.join(repo, source);
const config = ts.getParsedCommandLineOfConfigFile(
  path.join(repo, "tsconfig.json"),
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(diagnostic) {
      throw new Error(
        ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
      );
    },
  },
);
if (!config) throw new Error("Could not read tsconfig.json");

const entries = await fs.readdir(directory, {
  recursive: true,
  withFileTypes: true,
});
const files = entries
  .filter((entry) => !entry.isDirectory())
  .map((entry) => path.join(entry.parentPath, entry.name))
  .toSorted();
const graph = new Map<string, FileImports>(
  files.map((file) => [file, { hasDependencies: false, importers: new Set() }]),
);

for (const [file, imports] of graph) {
  if (!/\.[cm]?[jt]sx?$/.test(file)) continue;

  const contents = await fs.readFile(file, "utf8");
  const { importedFiles } = ts.preProcessFile(contents, true, true);
  for (const { fileName } of importedFiles) {
    const directPath = path.resolve(path.dirname(file), fileName);
    const resolvedPath = ts.resolveModuleName(
      fileName,
      file,
      config.options,
      ts.sys,
    ).resolvedModule?.resolvedFileName;
    const dependency = resolvedPath
      ? graph.get(path.normalize(resolvedPath))
      : fileName.startsWith(".")
        ? graph.get(directPath)
        : undefined;
    if (!dependency) continue;

    imports.hasDependencies = true;
    dependency.importers.add(file);
  }
}

const included = new Set<string>();
const roots = files
  .filter((file) => !graph.get(file)!.hasDependencies)
  .map((file) => buildBranch(file, new Set()));
for (const file of files) {
  if (!included.has(file)) roots.push(buildBranch(file, new Set()));
}

const root = d3.hierarchy({ children: roots, label: source });
const tree = [root.data.label, ...renderBranches(root, "")].join("\n");
await fs.writeFile(
  path.join(import.meta.dirname, "import-tree.txt"),
  `${tree}\n`,
  "utf8",
);
