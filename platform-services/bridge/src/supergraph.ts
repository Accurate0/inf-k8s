import {
  type ConstDirectiveNode,
  type DefinitionNode,
  type FieldDefinitionNode,
  type InputValueDefinitionNode,
  Kind,
  type OperationDefinitionNode,
  parse,
  print,
  type ConstValueNode,
} from 'graphql';

export interface SupergraphField {
  name: string;
  type: string;
  description?: string;
  arguments: { name: string; type: string; defaultValue?: string; description?: string }[];
  subgraphs: string[];
  scopes: string[][];
  deprecationReason?: string;
}

export interface SupergraphType {
  name: string;
  kind: 'OBJECT' | 'INTERFACE' | 'INPUT' | 'ENUM' | 'UNION' | 'SCALAR';
  description?: string;
  subgraphs: string[];
  keys: string[];
  fields: SupergraphField[];
  values: string[];
  members: string[];
}

export interface Subgraph {
  name: string;
  url: string;
}

export interface Supergraph {
  subgraphs: Subgraph[];
  types: SupergraphType[];
}

export interface PersistedOperation {
  id: string;
  name?: string;
  kind: 'query' | 'mutation' | 'subscription';
  document: string;
  rootFields: string[];
}

const ROOTS = ['Query', 'Mutation', 'Subscription'];

const hidden = (name: string) =>
  name.startsWith('join__') || name.startsWith('link__') || name.startsWith('requiresScopes__');

const directives = (nodes: readonly ConstDirectiveNode[] | undefined, name: string) =>
  (nodes ?? []).filter((directive) => directive.name.value === name);

const argument = (directive: ConstDirectiveNode, name: string) =>
  directive.arguments?.find((arg) => arg.name.value === name)?.value;

const text = (value: ConstValueNode | undefined) =>
  value?.kind === Kind.STRING || value?.kind === Kind.ENUM ? value.value : undefined;

const truthy = (value: ConstValueNode | undefined) =>
  value?.kind === Kind.BOOLEAN && value.value;

// policies are scopes after composition; either directive can carry them
function scopes(nodes: readonly ConstDirectiveNode[] | undefined): string[][] {
  return [
    ...directives(nodes, 'policy').map((d) => argument(d, 'policies')),
    ...directives(nodes, 'requiresScopes').map((d) => argument(d, 'scopes')),
  ].flatMap((value) =>
    value?.kind === Kind.LIST
      ? value.values.map((group) =>
          group.kind === Kind.LIST ? group.values.flatMap((scope) => text(scope) ?? []) : [],
        )
      : [],
  );
}

const inaccessible = (nodes: readonly ConstDirectiveNode[] | undefined) =>
  directives(nodes, 'inaccessible').length > 0;

function inputValue(node: InputValueDefinitionNode) {
  return {
    name: node.name.value,
    type: print(node.type),
    ...(node.defaultValue ? { defaultValue: print(node.defaultValue) } : {}),
    ...(node.description ? { description: node.description.value } : {}),
  };
}

function field(
  node: FieldDefinitionNode | InputValueDefinitionNode,
  owners: string[],
  graphs: Map<string, string>,
): SupergraphField | undefined {
  if (inaccessible(node.directives)) {
    return undefined;
  }

  const joins = directives(node.directives, 'join__field');
  // an entity's external fields are only declared there so another subgraph can resolve them
  const resolving = joins.filter((join) => !truthy(argument(join, 'external')));
  const subgraphs = joins.length
    ? resolving.flatMap((join) => graphs.get(text(argument(join, 'graph')) ?? '') ?? [])
    : owners;
  const deprecated = directives(node.directives, 'deprecated')[0];

  return {
    name: node.name.value,
    type: print(node.type),
    ...(node.description ? { description: node.description.value } : {}),
    arguments:
      node.kind === Kind.FIELD_DEFINITION
        ? (node.arguments ?? []).filter((arg) => !inaccessible(arg.directives)).map(inputValue)
        : [],
    subgraphs: [...new Set(subgraphs)].sort(),
    scopes: scopes(node.directives),
    ...(deprecated
      ? { deprecationReason: text(argument(deprecated, 'reason')) ?? 'No longer supported' }
      : {}),
  };
}

const KINDS: Partial<Record<DefinitionNode['kind'], SupergraphType['kind']>> = {
  [Kind.OBJECT_TYPE_DEFINITION]: 'OBJECT',
  [Kind.INTERFACE_TYPE_DEFINITION]: 'INTERFACE',
  [Kind.INPUT_OBJECT_TYPE_DEFINITION]: 'INPUT',
  [Kind.ENUM_TYPE_DEFINITION]: 'ENUM',
  [Kind.UNION_TYPE_DEFINITION]: 'UNION',
  [Kind.SCALAR_TYPE_DEFINITION]: 'SCALAR',
};

export function parseSupergraph(sdl: string): Supergraph {
  const document = parse(sdl, { noLocation: true });

  const graphs = new Map<string, string>();
  const subgraphs: Subgraph[] = [];
  for (const definition of document.definitions) {
    if (definition.kind !== Kind.ENUM_TYPE_DEFINITION || definition.name.value !== 'join__Graph') {
      continue;
    }
    for (const value of definition.values ?? []) {
      const join = directives(value.directives, 'join__graph')[0];
      const name = join ? text(argument(join, 'name')) : undefined;
      if (name) {
        graphs.set(value.name.value, name);
        subgraphs.push({ name, url: text(argument(join!, 'url')) ?? '' });
      }
    }
  }

  const types: SupergraphType[] = [];
  for (const definition of document.definitions) {
    const kind = KINDS[definition.kind];
    if (!kind || !('name' in definition) || !definition.name) {
      continue;
    }
    const node = definition as Extract<DefinitionNode, { name: { value: string } }> & {
      directives?: readonly ConstDirectiveNode[];
      description?: { value: string };
    };
    const name = node.name.value;
    if (hidden(name) || inaccessible(node.directives)) {
      continue;
    }

    const joins = directives(node.directives, 'join__type');
    const owners = [
      ...new Set(joins.flatMap((join) => graphs.get(text(argument(join, 'graph')) ?? '') ?? [])),
    ].sort();
    const keys = [...new Set(joins.flatMap((join) => text(argument(join, 'key')) ?? []))];

    const fields =
      'fields' in node && node.fields
        ? (node.fields as readonly (FieldDefinitionNode | InputValueDefinitionNode)[]).flatMap(
            (child) => field(child, owners, graphs) ?? [],
          )
        : [];

    types.push({
      name,
      kind,
      ...(node.description ? { description: node.description.value } : {}),
      subgraphs: owners,
      keys,
      fields,
      values:
        definition.kind === Kind.ENUM_TYPE_DEFINITION
          ? (definition.values ?? [])
              .filter((value) => !inaccessible(value.directives))
              .map((value) => value.name.value)
          : [],
      members:
        definition.kind === Kind.UNION_TYPE_DEFINITION
          ? (definition.types ?? []).map((member) => member.name.value)
          : [],
    });
  }

  const rank = (name: string) => (ROOTS.includes(name) ? ROOTS.indexOf(name) : ROOTS.length);
  types.sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
  return { subgraphs, types };
}

// what a schema change touches: each type and field with its signature, so a retyped field shows as changed
export function coordinates(supergraph: Supergraph): Map<string, string> {
  const found = new Map<string, string>();
  for (const type of supergraph.types) {
    found.set(type.name, type.kind);
    for (const child of type.fields) {
      const args = child.arguments.length
        ? `(${child.arguments.map((arg) => `${arg.name}: ${arg.type}`).join(', ')})`
        : '';
      found.set(`${type.name}.${child.name}`, `${args}: ${child.type}`);
    }
    for (const value of type.values) {
      found.set(`${type.name}.${value}`, 'value');
    }
  }
  return found;
}

export function diff(before: Map<string, string>, after: Map<string, string>) {
  const added: string[] = [];
  const removed: string[] = [];
  const changed: string[] = [];
  for (const [coordinate, signature] of after) {
    const old = before.get(coordinate);
    if (old === undefined) {
      added.push(coordinate);
    } else if (old !== signature) {
      changed.push(coordinate);
    }
  }
  for (const coordinate of before.keys()) {
    if (!after.has(coordinate)) {
      removed.push(coordinate);
    }
  }
  return { added: added.sort(), removed: removed.sort(), changed: changed.sort() };
}

export function persistedOperations(json: string): PersistedOperation[] {
  const documents = JSON.parse(json) as Record<string, string>;
  return Object.entries(documents).flatMap(([id, document]) => {
    const operation = parse(document, { noLocation: true }).definitions.find(
      (definition): definition is OperationDefinitionNode =>
        definition.kind === Kind.OPERATION_DEFINITION,
    );
    if (!operation) {
      return [];
    }
    return [
      {
        id,
        ...(operation.name ? { name: operation.name.value } : {}),
        kind: operation.operation,
        document,
        rootFields: operation.selectionSet.selections.flatMap((selection) =>
          selection.kind === Kind.FIELD ? [selection.name.value] : [],
        ),
      },
    ];
  });
}
