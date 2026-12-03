import { DimensionPrototype } from '@/components/proto/dimension';
import { experienceMetadata, loadExperience, type ExperienceParams } from '@/components/proto/experience';

export const metadata = experienceMetadata('DIMENSION');

export default async function DimensionPage({ params }: ExperienceParams) {
  return <DimensionPrototype {...await loadExperience(params)} />;
}
