import React from 'react';
import { BookOpen, Brain, CalendarClock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FocusExpandBox } from '../common/FocusExpandBox';
import { ThinkingStudioTab } from './ThinkingStudioTab';
import { TranslationStudioTab } from './TranslationStudioTab';

export const PracticeHubTab: React.FC = () => {
  const { practiceMainTab, setPracticeMainTab, openReviewSchedule } = useApp();

  return (
    <FocusExpandBox
      title={
        practiceMainTab === 'translation'
          ? 'Luyện dịch (Đọc & dịch)'
          : 'Luyện tư duy (Deliberate Practice)'
      }
      subtitle="Chế độ tập trung không gian lớn"
    >
      {({ expandButton }) => (
        <div className="stack-lg">
          <div className="toolbar-row">
            <div className="segmented">
              <button
                className={practiceMainTab === 'thinking' ? 'active' : ''}
                onClick={() => setPracticeMainTab('thinking')}
              >
                <Brain size={15} /> Luyện tư duy (Deliberate Practice)
              </button>
              <button
                className={practiceMainTab === 'translation' ? 'active' : ''}
                onClick={() => setPracticeMainTab('translation')}
              >
                <BookOpen size={15} /> Luyện dịch (Đọc &amp; dịch)
              </button>
            </div>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  openReviewSchedule({
                    tab: 'overall',
                    pillar: practiceMainTab,
                  })
                }
              >
                <CalendarClock size={15} /> Sắp xếp lịch
              </button>
              {expandButton}
            </div>
          </div>

          <div key={practiceMainTab} className="view-enter">
            {practiceMainTab === 'translation' ? <TranslationStudioTab /> : <ThinkingStudioTab />}
          </div>
        </div>
      )}
    </FocusExpandBox>
  );
};
