import { useMemo } from 'react';
import { graphql, useSubscription } from 'react-relay';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import type { flagChangesSubscription } from './__generated__/flagChangesSubscription.graphql';

export const VALUE_TYPES = ['BOOLEAN', 'STRING', 'INTEGER', 'FLOAT', 'OBJECT'] as const;
export type ValueType = (typeof VALUE_TYPES)[number];

export const OPERATORS = [
  'EQ',
  'NEQ',
  'IN',
  'NOT_IN',
  'CONTAINS',
  'STARTS_WITH',
  'ENDS_WITH',
  'GT',
  'GTE',
  'LT',
  'LTE',
  'EXISTS',
  'REGEX',
  'FLAG_MATCHES',
] as const;
export type Operator = (typeof OPERATORS)[number];

export type Constraint = { attribute: string; operator: Operator; values: unknown[] };

export const flagFields = graphql`
  fragment flag_fields on FeatureFlagsFlag {
    id
    key
    valueType
    enabled
    archived
    defaultVariantKey
    variants {
      key
      value
    }
    rules {
      rank
      segmentKey
      variantKey
      bucketSalt
      distributions {
        variantKey
        weight
      }
      groups {
        constraints {
          attribute
          operator
          values
        }
      }
    }
  }
`;

export const toggleFlag = graphql`
  mutation flagToggleMutation($key: String!, $enabled: Boolean!) {
    featureFlagsToggleFlag(key: $key, enabled: $enabled) {
      ...flag_fields
    }
  }
`;

export const updateFlag = graphql`
  mutation flagUpdateMutation($key: String!, $enabled: Boolean!, $defaultVariantKey: String!) {
    featureFlagsUpdateFlag(key: $key, enabled: $enabled, defaultVariantKey: $defaultVariantKey) {
      ...flag_fields
    }
  }
`;

export const segmentFields = graphql`
  fragment flag_segment on FeatureFlagsSegment {
    id
    key
    name
    constraints {
      attribute
      operator
      values
    }
  }
`;

// a live config change refetches whatever is on screen
export function useFlagChanges(onChange: () => void) {
  const config = useMemo<GraphQLSubscriptionConfig<flagChangesSubscription>>(
    () => ({
      subscription: graphql`
        subscription flagChangesSubscription {
          featureFlagsChanges {
            eventType
            configVersion
          }
        }
      `,
      variables: {},
      onNext: (event) => {
        if (event?.featureFlagsChanges.eventType !== 'READY') {
          onChange();
        }
      },
    }),
    [onChange],
  );
  useSubscription(config);
}

export const show = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

// bare words are strings, anything else is read as JSON
export function parseLoose(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export function parseValue(type: string, text: string): unknown {
  switch (type) {
    case 'BOOLEAN':
      return text === 'true';
    case 'INTEGER': {
      const n = Number(text);
      if (!Number.isInteger(n)) {
        throw new Error(`${text || 'empty'} is not an integer`);
      }

      return n;
    }
    case 'FLOAT': {
      const n = Number(text);
      if (text.trim() === '' || Number.isNaN(n)) {
        throw new Error(`${text || 'empty'} is not a number`);
      }

      return n;
    }
    case 'OBJECT': {
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error('an object value must be a JSON object');
      }

      return parsed;
    }
    default:
      return text;
  }
}

export const valueText = (type: string, value: unknown) =>
  type === 'OBJECT' ? JSON.stringify(value, null, 2) : show(value);

export const constraintText = (c: {
  attribute: string;
  operator: string;
  values: readonly unknown[];
}) =>
  `${c.attribute} ${c.operator.toLowerCase().replace(/_/g, ' ')}${c.values.length ? ` ${c.values.map(show).join(', ')}` : ''}`;

export const TYPE_LABEL: Record<string, string> = {
  BOOLEAN: 'boolean',
  STRING: 'string',
  INTEGER: 'integer',
  FLOAT: 'float',
  OBJECT: 'object',
};
