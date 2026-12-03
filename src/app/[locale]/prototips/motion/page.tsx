import { MotionPrototype } from '@/components/proto/motion';
import { experienceMetadata, loadExperience, type ExperienceParams } from '@/components/proto/experience';

export const metadata = experienceMetadata('MOTION');

export default async function MotionPage({ params }: ExperienceParams) {
  return <MotionPrototype {...await loadExperience(params)} />;
}
