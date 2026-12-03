import { FlowPrototype } from '@/components/proto/flow';
import { experienceMetadata, loadExperience, type ExperienceParams } from '@/components/proto/experience';

export const metadata = experienceMetadata('FLOW');

export default async function FlowPage({ params }: ExperienceParams) {
  return <FlowPrototype {...await loadExperience(params)} />;
}
