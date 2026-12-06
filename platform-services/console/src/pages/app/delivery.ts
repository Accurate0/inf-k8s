import { useFragment } from 'react-relay';
import fragment, { type AppPage_delivery$key } from '../__generated__/AppPage_delivery.graphql';

export const useDelivery = (ref: AppPage_delivery$key) => useFragment(fragment, ref);
