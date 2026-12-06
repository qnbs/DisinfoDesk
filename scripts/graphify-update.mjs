import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';

const command = process.platform === 'win32' ? 'graphify.exe' : 'graphify';
const child = spawn(command, ['update', '.'], {
  env: { ...process.env, GRAPHIFY_NO_AUTO_REFRESH: '1' },
  stdio: 'inherit',
});

const exitCode = await new Promise((resolve, reject) => {
  child.once('error', reject);
  child.once('exit', (code) => resolve(code ?? 1));
});

if (exitCode !== 0) {
  process.exitCode = exitCode;
} else {
  const reportPath = fileURLToPath(new URL('../graphify-out/GRAPH_REPORT.md', import.meta.url));
  const report = await readFile(reportPath, 'utf8');
  const generatedHint = '- Run `git rev-parse HEAD` and compare to check if the graph is stale.';
  const previousRepositoryHint = '- A different HEAD alone does not establish staleness; compare source changes since the recorded commit (see [the source-diff procedure](../docs/GRAPHIFY_MCP.md#3)).';
  const repositoryHint = '- A different HEAD alone does not establish staleness; compare source changes since the recorded commit (see [the source-diff procedure](../docs/GRAPHIFY_MCP.md#3-build-or-update-the-graph-locally)).';
  const updatedReport = report
    .replaceAll(generatedHint, repositoryHint)
    .replaceAll(previousRepositoryHint, repositoryHint);
  if (updatedReport === report && !report.includes(repositoryHint)) {
    throw new Error(`Expected Graphify freshness hint was not found in ${reportPath}`);
  }
  if (updatedReport !== report) await writeFile(reportPath, updatedReport, 'utf8');
}
