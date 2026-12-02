import { DealWorkspace } from '@/components/deal/DealWorkspace';
import {
  enrichListings,
  loadSampleListings,
} from '@/modules/listings';

export default function HomePage() {
  const deals = enrichListings(loadSampleListings());
  return <DealWorkspace deals={deals} />;
}
