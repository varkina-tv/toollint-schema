#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { lintToolSchema } from './schema.ts';
import type { Diagnostic } from './schema.ts';

export interface CliOptions {
  strict: boolean;
  json: boolean;
  help: boolean;
  files: string[];
}

const USAGE = `Usage: toollint [options] <tools.json...>

Options:
  --strict   Treat missing required arrays as errors
  --json     Print machine-readable diagnostics
  --help     Show this message
`;

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { strict: false, json: false, help: false, files: [] };
  for (const arg of argv) {
    if (arg === '--strict') {
      options.strict = true;
    } else if (arg === '--json') {
      options.json = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      options.files.push(arg);
    }
  }
  return options;
}

export function formatDiagnostics(file: string, diagnostics: Diagnostic[]): string {
  return diagnostics
    .map((item) => `${file}:${item.path}: ${item.severity}: ${item.message} [${item.code}]`)
    .join('\n');
}

function inspectFile(file: string, strict: boolean): Diagnostic[] {
  try {
    const text = readFileSync(resolve(file), 'utf8');
    const value: unknown = JSON.parse(text);
    return lintToolSchema(value, { strict });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return [{ code: 'file.invalid', path: '$', message, severity: 'error' }];
  }
}

export function main(argv: string[]): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    console.error(USAGE);
    return 2;
  }
  if (options.help) {
    console.log(USAGE);
    return 0;
  }
  if (options.files.length === 0) {
    console.error(USAGE);
    return 2;
  }
  const reports = options.files.map((file) => ({ file, diagnostics: inspectFile(file, options.strict) }));
  const all = reports.flatMap((report) => report.diagnostics);
  const errors = all.filter((item) => item.severity === 'error').length;
  const warnings = all.length - errors;
  if (options.json) {
    console.log(JSON.stringify({ files: reports, summary: { files: reports.length, errors, warnings } }, null, 2));
  } else {
    for (const report of reports) {
      const text = formatDiagnostics(report.file, report.diagnostics);
      console.log(text || `${report.file}: ok`);
    }
  }
  return errors > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
