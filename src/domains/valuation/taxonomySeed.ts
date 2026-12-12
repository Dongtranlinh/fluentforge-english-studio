import { KbExercise, KbLesson, KbReference, KbTopic } from '../../engines/knowledge/types';
import { VALUATION_DOMAIN_ID, ValuationTabGroup } from './seed/constants';
import { createAssetLessonsSeed } from './seed/assetLessonsSeed';
import { createAssetsExercisesSeed } from './seed/exercisesAssetsSeed';
import { createLawFoundationExercisesSeed } from './seed/exercisesLawFoundationSeed';
import { createExercisesNewLawsSeed } from './seed/exercisesNewLawsSeed';
import { createFoundationNotionLessonsSeed } from './seed/foundationNotionLessonsSeed';
import { createFoundationPrinciplesRefsSeed } from './seed/foundationPrinciplesRefsSeed';
import { createFoundationReferencesSeed } from './seed/foundationReferencesSeed';
import { createLawFoundationLessonsSeed } from './seed/lawFoundationLessonsSeed';
import { createLawNewDocsLessonsSeed } from './seed/lawNewDocsLessonsSeed';
import { createLawPracticeReferencesSeed } from './seed/lawReferencesSeed';
import { createLawStandardsRefsSeed } from './seed/lawStandardsRefsSeed';
import { createLawsCorporateCivilRefsSeed } from './seed/lawsCorporateCivilRefsSeed';
import { createLawsPriceDecreesRefsSeed } from './seed/lawsPriceDecreesRefsSeed';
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
      ...createLawsPriceDecreesRefsSeed(),
      ...createLawsCorporateCivilRefsSeed(),
      ...createLawStandardsRefsSeed(),
      ...createFoundationPrinciplesRefsSeed(),
      ...createFoundationReferencesSeed(),
    ],
    lessons: [
      ...createLawFoundationLessonsSeed(),
      ...createFoundationNotionLessonsSeed(),
      ...createLawNewDocsLessonsSeed(),
      ...createAssetLessonsSeed(),
    ],
    exercises: [
      ...createLawFoundationExercisesSeed(),
      ...createExercisesNewLawsSeed(),
      ...createAssetsExercisesSeed(),
    ],
  };
}
