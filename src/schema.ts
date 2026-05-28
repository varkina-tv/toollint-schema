export type Severity = 'error' | 'warning';

export interface Diagnostic {
  code: string;
  path: string;
  message: string;
  severity: Severity;
}

export interface LintOptions {
  strict: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function add(
  diagnostics: Diagnostic[],
  severity: Severity,
  code: string,
  path: string,
  message: string,
): void {
  diagnostics.push({ code, path, message, severity });
}

export function lintToolSchema(value: unknown, options: LintOptions = { strict: false }): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (!isRecord(value)) {
    add(diagnostics, 'error', 'schema.root', '$', 'tool schema must be a JSON object');
    return diagnostics;
  }
  if (value.type !== 'function') {
    add(diagnostics, 'error', 'function.type', 'type', 'top-level type must equal function');
  }
  const fn = value.function;
  if (!isRecord(fn)) {
    add(diagnostics, 'error', 'function.missing', 'function', 'function object is required');
    return diagnostics;
  }
  if (typeof fn.name !== 'string' || fn.name.trim() === '') {
    add(diagnostics, 'error', 'function.name', 'function.name', 'function name must be a non-empty string');
  }
  if (fn.description !== undefined && (typeof fn.description !== 'string' || fn.description.trim() === '')) {
    add(diagnostics, 'warning', 'function.description', 'function.description', 'description should be a non-empty string');
  }
  const parameters = fn.parameters;
  if (!isRecord(parameters)) {
    add(diagnostics, 'error', 'parameters.missing', 'function.parameters', 'parameters object is required');
    return diagnostics;
  }
  if (parameters.type !== 'object') {
    add(diagnostics, 'error', 'parameters.type', 'function.parameters.type', 'parameters type must equal object');
  }
  const properties = parameters.properties;
  if (!isRecord(properties)) {
    add(diagnostics, 'error', 'properties.missing', 'function.parameters.properties', 'properties object is required');
    return diagnostics;
  }
  const names = Object.keys(properties);
  const required = parameters.required;
  if (required === undefined) {
    if (names.length > 0) {
      add(diagnostics, options.strict ? 'error' : 'warning', 'required.missing', 'function.parameters.required', 'required array is missing; every property is optional');
    }
  } else if (!Array.isArray(required)) {
    add(diagnostics, 'error', 'required.type', 'function.parameters.required', 'required must be an array of property names');
  } else if (required.length === 0 && names.length > 0) {
    add(diagnostics, options.strict ? 'error' : 'warning', 'required.empty', 'function.parameters.required', 'required array is empty; every property is optional');
  } else {
    const seen = new Set<string>();
    required.forEach((entry, index) => {
      const at = `function.parameters.required[${index}]`;
      if (typeof entry !== 'string' || entry.trim() === '') {
        add(diagnostics, 'error', 'required.entry', at, 'required entries must be non-empty strings');
        return;
      }
      if (seen.has(entry)) {
        add(diagnostics, 'warning', 'required.duplicate', at, `duplicate required entry: ${entry}`);
        return;
      }
      seen.add(entry);
      if (!Object.prototype.hasOwnProperty.call(properties, entry)) {
        add(diagnostics, 'error', 'required.unknown', at, `required property is not defined: ${entry}`);
      }
    });
  }
  for (const [name, property] of Object.entries(properties)) {
    const at = `function.parameters.properties.${name}`;
    if (!isRecord(property)) {
      add(diagnostics, 'error', 'property.type', at, 'property schema must be an object');
      continue;
    }
    const typed = typeof property.type === 'string';
    const enumerated = Array.isArray(property.enum);
    const union = Array.isArray(property.oneOf) || Array.isArray(property.anyOf);
    if (!typed && !enumerated && !union) {
      add(diagnostics, 'warning', 'property.untagged', at, 'property has no type, enum, oneOf, or anyOf');
    }
  }
  return diagnostics;
}
