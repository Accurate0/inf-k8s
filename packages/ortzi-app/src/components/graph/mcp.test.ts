import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeTools } from './mcp.ts';

const SDL = `
  type Query { task(ref: String!): Task }
  type Task { ref: String! title: String! }
`;

test('mcp operations from every subgraph merge into one checked file', () => {
  const merged = mergeTools(
    SDL,
    {
      tasks: `query Show($ref: String!) @mcpTool(name: "show", description: "One task.") { task(ref: $ref) { ...Bits } }
              fragment Bits on Task { ref title }`,
      home: `query Untagged { task(ref: "x") { ref } }`,
    },
    '# generated',
  );

  assert.match(merged, /^# generated\n# home\n/);
  assert.match(merged, /# tasks\nquery Show\(\$ref: String!\) @mcpTool/);
});

test('mcp operations that do not fit are refused', () => {
  const refused = (files: Record<string, string>) =>
    assert.throws(() => mergeTools(SDL, files, '#'), /mcp operations do not match/);

  refused({ tasks: `query A @mcpTool(name: "a", description: "d") { task(ref: "x") { nope } }` });
  refused({ tasks: `query A @mcpTool(name: "a b", description: "d") { task(ref: "x") { ref } }` });
  refused({ tasks: `query A @mcpTool(name: "a") { task(ref: "x") { ref } }` });
  refused({ tasks: `{ task(ref: "x") { ref } }` });
  refused({
    tasks: `query A @mcpTool(name: "a", description: "d") { task(ref: "x") { ref } }`,
    home: `query B @mcpTool(name: "a", description: "d") { task(ref: "y") { ref } }`,
  });
  refused({
    tasks: `query A { task(ref: "x") { ref } }`,
    home: `query A { task(ref: "y") { ref } }`,
  });
});
