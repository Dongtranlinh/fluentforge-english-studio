import React from 'react';
import {
  BookOpen,
  Brain,
  Flame,
  Gamepad2,
  GraduationCap,
  Headphones,
  ListFilter,
  MessageSquare,
  Mic,
  PenTool,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PracticeSubTab } from '../../types';
import { LearnMode } from './practice/LearnMode';
import { SpeakingMode } from './practice/SpeakingMode';
import { ConversationMode } from './practice/ConversationMode';
import { GrammarMode } from './practice/GrammarMode';
import { ReadingMode } from './practice/ReadingMode';
import { GameMode } from './practice/GameMode';
import { DictationMode } from './practice/DictationMode';
import { ThinkingStudioTab } from './ThinkingStudioTab';

const SUB_TABS: { id: PracticeSubTab; label: string; icon: React.ReactNode }[] = [
  { id: 'learn', label: 'Học chủ động', icon: <GraduationCap size={15} /> },
  { id: 'speaking', label: 'Speaking', icon: <Mic size={15} /> },
  { id: 'conversation', label: 'Hội thoại', icon: <MessageSquare size={15} /> },
  { id: 'grammar', label: 'Ngữ pháp', icon: <PenTool size={15} /> },
  { id: 'reading', label: 'Đọc hiểu', icon: <BookOpen size={15} /> },
  { id: 'game', label: 'Test / Game', icon: <Gamepad2 size={15} /> },
  { id: 'dictation', label: 'Nghe Chép', icon: <Headphones size={15} /> },
];

export const PracticeHubTab: React.FC = () => {
  const {
    state,
    selectedCourseId,
    selectedTopicId,
    setSelectedTopicId,
    practiceMainTab,
    setPracticeMainTab,
    practiceSubTab,
    setPracticeSubTab,
  } = useApp();

  const scopedTopics =
    selectedCourseId === 'all'
      ? state.topics
      : state.topics.filter((t) => t.courseId === selectedCourseId);

  return (
    <div className="stack-lg">
      {/* Top 2 merged tabs: Luyện 7 kỹ năng & Luyện tư duy (Deliberate Practice) */}
      <div className="toolbar-row">
        <div className="segmented">
          <button
            className={practiceMainTab === 'skills' ? 'active' : ''}
            onClick={() => setPracticeMainTab('skills')}
          >
            <Flame size={15} /> Luyện 7 kỹ năng
          </button>
          <button
            className={practiceMainTab === 'thinking' ? 'active' : ''}
            onClick={() => setPracticeMainTab('thinking')}
          >
            <Brain size={15} /> Luyện tư duy (Deliberate Practice)
          </button>
        </div>

        {practiceMainTab === 'skills' && (
          <div className="select-wrap">
            <ListFilter size={15} />
            <select
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
            >
              <option value="all">Tất cả chủ đề</option>
              {scopedTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {practiceMainTab === 'skills' ? (
        <div className="stack-md">
          <div className="subtab-strip">
            {SUB_TABS.map((t) => (
              <button
                key={t.id}
                className={`subtab-btn ${practiceSubTab === t.id ? 'active' : ''}`}
                onClick={() => setPracticeSubTab(t.id)}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {practiceSubTab === 'learn' && <LearnMode topicId={selectedTopicId} />}
          {practiceSubTab === 'speaking' && <SpeakingMode topicId={selectedTopicId} />}
          {practiceSubTab === 'conversation' && <ConversationMode topicId={selectedTopicId} />}
          {practiceSubTab === 'grammar' && <GrammarMode topicId={selectedTopicId} />}
          {practiceSubTab === 'reading' && <ReadingMode topicId={selectedTopicId} />}
          {practiceSubTab === 'game' && <GameMode topicId={selectedTopicId} />}
          {practiceSubTab === 'dictation' && <DictationMode topicId={selectedTopicId} />}
        </div>
      ) : (
        <ThinkingStudioTab />
      )}
    </div>
  );
};
