import test from 'node:test';
import assert from 'node:assert/strict';
import { lintToolSchema } from '../src/schema.ts';

interface MutableSchema {
  type: string;
  function: {
    name: string;
    description?: string;
    parameters: {
      type: string;
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

const baseSchema = (): MutableSchema => ({
  type: 'function',
  function: {
    name: 'ssh_config_read',
    description: 'Read a Host block from an SSH config file.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string' },
        host: { type: 'string' },
      },
      required: ['path'],
    },
  },
});

const errors = (value: unknown): string[] =>
  lintToolSchema(value).filter((item) => item.severity === 'error').map((item) => item.code);

test('accepts a complete tool schema', () => {
  assert.deepEqual(errors(baseSchema()), []);
});

test('reports required names missing from properties', () => {
  const value = baseSchema();
  value.function.parameters.required = ['path', 'port'];
  assert.ok(errors(value).includes('required.unknown'));
});

test('warns when the required array is absent', () => {
  const value = baseSchema();
  delete value.function.parameters.required;
  const found = lintToolSchema(value).find((item) => item.code === 'required.missing');
  assert.equal(found?.severity, 'warning');
});

test('strict mode promotes a missing required array to an error', () => {
  const value = baseSchema();
  delete value.function.parameters.required;
  const found = lintToolSchema(value, { strict: true }).find((item) => item.code === 'required.missing');
  assert.equal(found?.severity, 'error');
});

test('reports malformed parameters', () => {
  const value = baseSchema() as unknown as Record<string, unknown>;
  const fn = value.function as Record<string, unknown>;
  fn.parameters = [];
  assert.ok(errors(value).includes('parameters.missing'));
});
