import { graphql } from 'react-relay';

export const evaluationFields = graphql`
  fragment janitor_evaluation on JanitorEvaluation {
    timestamp
    eventKind
    eventKey
    elapsedMs
    matchedRules {
      name
      dryRun
      actions {
        action
        ran
      }
    }
    repository {
      fullName
    }
    pullRequest {
      number
      repository {
        fullName
      }
    }
    fluxApp {
      name
    }
  }
`;
