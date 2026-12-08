import React from 'react';
import { BookOpen, Brain } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ThinkingStudioTab } from './ThinkingStudioTab';
import { TranslationStudioTab } from './TranslationStudioTab';

export const PracticeHubTab: React.FC = () => {
  const { practiceMainTab, setPracticeMainTab } = useApp();

  return (
    <div className="stack-lg">
      <div className="toolbar-row">
        <div className="segmented">
          <button
            className={practiceMainTab === 'translation' ? 'active' : ''}
            onClick={() => setPracticeMainTab('translation')}
          >
            <BookOpen size={15} /> Luyện dịch (Đọc &amp; dịch)
          </button>
          <button
            className={practiceMainTab === 'thinking' ? 'active' : ''}
            onClick={() => setPracticeMainTab('thinking')}
          >
            <Brain size={15} /> Luyện tư duy (Deliberate Practice)
          </button>
        </div>
      </div>

      {practiceMainTab === 'translation' ? <TranslationStudioTab /> : <ThinkingStudioTab />}
    </div>
  );
};
