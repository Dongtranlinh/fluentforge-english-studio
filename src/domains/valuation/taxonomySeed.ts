import { KbExercise, KbLesson, KbReference, KbTopic } from '../../engines/knowledge/types';
import { VALUATION_DOMAIN_ID, ValuationTabGroup } from './seed/constants';
import { createAssetLessonsSeed } from './seed/assetLessonsSeed';
import { createAssetsExercisesSeed } from './seed/exercisesAssetsSeed';
import { createLawFoundationExercisesSeed } from './seed/exercisesLawFoundationSeed';
import { createFoundationReferencesSeed } from './seed/foundationReferencesSeed';
import { createLawFoundationLessonsSeed } from './seed/lawFoundationLessonsSeed';
import { createLawPracticeReferencesSeed } from './seed/lawReferencesSeed';
import { createLawStandardsRefsSeed } from './seed/lawStandardsRefsSeed';
import { createTopicsSeed } from './seed/topicsSeed';

export { VALUATION_DOMAIN_ID };
export type { ValuationTabGroup };

export function createValuationSeedData(): {
  topics: KbTopic[];
  references: KbReference[];
  lessons: KbLesson[];
  exercises: KbExercise[];
} {
  return {
    topics: createTopicsSeed(),
    references: [
      ...createLawPracticeReferencesSeed(),
      ...createLawStandardsRefsSeed(),
      ...createFoundationReferencesSeed(),
    ],
    lessons: [
      ...createLawFoundationLessonsSeed(),
      ...createAssetLessonsSeed(),
    ],
    exercises: [
      ...createLawFoundationExercisesSeed(),
      ...createAssetsExercisesSeed(),
    ],
  };
}
