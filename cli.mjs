import { readFileSync } from 'node:fs';
import { diff } from './diff.mjs';

const [file, flag] = process.argv.slice(2);
if (!file || process.argv.length > 4 || (flag && flag !== '--check')) {
  console.error('Usage: node cli.mjs FILE|- [--check]');
  process.exitCode = 2;
} else {
  try {
    const report = diff(JSON.parse(readFileSync(file === '-' ? 0 : file, 'utf8')));
    console.log(JSON.stringify(report, null, 2));
    if (flag && report.changes.length) process.exitCode = 1;
  } catch (e) {
    console.error(e instanceof SyntaxError ? 'Invalid JSON' : e.message);
    process.exitCode = 2;
  }
}
