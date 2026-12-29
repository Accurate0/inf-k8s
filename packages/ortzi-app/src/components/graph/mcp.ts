import {
  buildSchema,
  type DocumentNode,
  Kind,
  parse as parseGraphql,
  print,
  validate,
} from 'graphql';

export const MCP_OPERATIONS = 'mcp.graphql';

const MCP_SDL = `
  directive @mcpTool(
    name: String!
    description: String!
    title: String
    path: String
    readOnly: Boolean
    destructive: Boolean
    idempotent: Boolean
    openWorld: Boolean
    args: McpToolArgs
  ) on QUERY | MUTATION
  scalar McpToolArgs
`;

const TOOL_NAME = /^[A-Za-z0-9_-]{1,64}$/;

export function mergeTools(
  publicSdl: string,
  files: Record<string, string>,
  header: string,
): string {
  const schema = buildSchema(`${publicSdl}\n${MCP_SDL}`);
  const problems: string[] = [];
  const owners = new Map<string, string>();
  const tools = new Map<string, string>();
  const parts: string[] = [];

  for (const [subgraph, text] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    let document: DocumentNode;
    try {
      document = parseGraphql(text);
    } catch (error) {
      problems.push(`  ${subgraph}: ${(error as Error).message}`);
      continue;
    }

    for (const definition of document.definitions) {
      if (
        definition.kind !== Kind.OPERATION_DEFINITION &&
        definition.kind !== Kind.FRAGMENT_DEFINITION
      ) {
        problems.push(`  ${subgraph}: only operations and fragments belong in mcp operations`);
        continue;
      }

      const name = definition.name?.value;
      if (!name) {
        problems.push(`  ${subgraph}: every operation needs a name`);
        continue;
      }
      const owner = owners.get(name);
      if (owner) {
        problems.push(`  ${subgraph}: ${name} is already defined by ${owner}`);
      }
      owners.set(name, subgraph);

      if (definition.kind !== Kind.OPERATION_DEFINITION) {
        continue;
      }
      const tool = definition.directives?.find((directive) => directive.name.value === 'mcpTool');
      const argument = tool?.arguments?.find((arg) => arg.name.value === 'name')?.value;
      if (!tool) {
        continue;
      }
      if (argument?.kind !== Kind.STRING || !TOOL_NAME.test(argument.value)) {
        problems.push(`  ${subgraph}: ${name}: @mcpTool name must be 1-64 letters, digits, _ or -`);
        continue;
      }
      const existing = tools.get(argument.value);
      if (existing) {
        problems.push(`  ${subgraph}: tool ${argument.value} is already defined by ${existing}`);
      }
      tools.set(argument.value, subgraph);
    }

    for (const error of validate(schema, document)) {
      problems.push(`  ${subgraph}: ${error.message}`);
    }
    parts.push(`# ${subgraph}\n${print(document)}`);
  }

  if (problems.length) {
    throw new Error(`mcp operations do not match the supergraph:\n${problems.join('\n')}`);
  }

  return `${header}\n${parts.join('\n\n')}\n`;
}
