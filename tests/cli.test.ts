import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main, parseArgs } from '../src/toollint.ts';

const validSchema = {
  type: 'function',
  function: {
    name: 'ssh_config_read',
    description: 'Read a Host block from an SSH config file.',
    parameters: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path'],
    },
  },
};

test('parseArgs collects flags and files', () => {
  const options = parseArgs(['--strict', '--json', 'tools/a.json', 'tools/b.json']);
  assert.equal(options.strict, true);
  assert.equal(options.json, true);
  assert.deepEqual(options.files, ['tools/a.json', 'tools/b.json']);
});

test('parseArgs rejects unknown flags', () => {
  assert.throws(() => parseArgs(['--wat']), /unknown flag/);
});

test('main returns zero for a valid schema file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'toollint-'));
  const file = join(dir, 'tools.json');
  writeFileSync(file, JSON.stringify(validSchema));
  try {
    assert.equal(main([file]), 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('main returns one for a schema with a bad required entry', () => {
  const dir = mkdtempSync(join(tmpdir(), 'toollint-'));
  const file = join(dir, 'tools.json');
  const invalid = structuredClone(validSchema);
  invalid.function.parameters.required = ['path', 'port'];
  writeFileSync(file, JSON.stringify(invalid));
  try {
    assert.equal(main([file]), 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
