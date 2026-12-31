import { graphql } from 'react-relay';
import { useAction } from '@/lib/action';
import { WRITE } from '../tasks/task';
import type { linksLinkMutation } from './__generated__/linksLinkMutation.graphql';
import type { linksUnlinkMutation } from './__generated__/linksUnlinkMutation.graphql';

const link = graphql`
  mutation linksLinkMutation($ref: String!, $page: String!) {
    tasksLinkPage(ref: $ref, page: $page) {
      id
      tasks {
        id
        ref
        type
        title
        status
        pages {
          id
          path
          title
          status
        }
      }
    }
  }
`;

const unlink = graphql`
  mutation linksUnlinkMutation($ref: String!, $page: String!) {
    tasksUnlinkPage(ref: $ref, page: $page) {
      id
      tasks {
        id
        ref
        type
        title
        status
      }
    }
  }
`;

export function useLinkPage() {
  return {
    link: useAction<linksLinkMutation>(link, WRITE),
    unlink: useAction<linksUnlinkMutation>(unlink, WRITE),
  };
}
