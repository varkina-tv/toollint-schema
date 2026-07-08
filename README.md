# toollint-schema

A small TypeScript linter for tool-calling JSON schemas. It checks that every name in `parameters.required` exists under `parameters.properties`, warns when the required array is absent, and reports malformed function metadata.

Run it against one or more schema files:

```sh
node --experimental-strip-types src/toollint.ts tools/*.json
```

Use `--strict` to treat missing required arrays as errors, or `--json` for machine-readable output. Tests run with `node --experimental-strip-types --test tests/*.test.ts`.
