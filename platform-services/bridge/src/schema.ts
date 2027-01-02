import { readFileSync } from 'node:fs';
import type { GraphQLSchema } from 'graphql';
import { executableSchema as subgraphSchema, type Resolvers } from 'subgraph';

export type { Context, Resolvers } from 'subgraph';

export const SUBGRAPH_SDL = readFileSync(new URL('../schema.graphql', import.meta.url), 'utf8');

const ENTITIES = [
  'FluxApp',
  'ForgejoCommit',
  'ForgejoWorkflowRun',
  'ForgejoRepository',
  'ForgejoPullRequest',
  'RegistryImage',
  'RegistryImageRepository',
  'TasksTask',
];

export const executableSchema = (resolvers: Resolvers): GraphQLSchema =>
  subgraphSchema({ sdl: SUBGRAPH_SDL, entities: ENTITIES, resolvers });
