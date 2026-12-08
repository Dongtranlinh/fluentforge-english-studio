import React, { useState } from 'react';
import {
  BookOpen,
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

const SUB_TABS: { id: PracticeSubTab; label: string; icon: React.ReactNode }[] = [
  { id: 'learn', label: 'Học', icon: <GraduationCap size={15} /> },
  { id: 'speaking', label: 'Speaking', icon: <Mic size={15} /> },
  { id: 'conversation', label: 'Hội thoại', icon: <MessageSquare size={15} /> },
  { id: 'grammar', label: 'Ngữ pháp', icon: <PenTool size={15} /> },
  { id: 'reading', label: 'Đọc hiểu', icon: <BookOpen size={15} /> },
  { id: 'game', label: 'Test / Game', icon: <Gamepad2 size={15} /> },
  { id: 'dictation', label: 'Nghe Chép', icon: <Headphones size={15} /> },
];

export const PracticeHubTab: React.FC = () => {
  const { state, selectedTopicId, setSelectedTopicId } = useApp();
  const [subTab, setSubTab] = useState<PracticeSubTab>('learn');

  return (
    <div className="stack-lg">
      <div className="toolbar-row">
        <div className="subtab-strip">
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              className={`subtab-btn ${subTab === t.id ? 'active' : ''}`}
              onClick={() => setSubTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="select-wrap">
          <ListFilter size={15} />
          <select
            value={selectedTopicId}
            onChange={(e) => setSelectedTopicId(e.target.value)}
          >
            <option value="all">Tất cả Topic</option>
            {state.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {subTab === 'learn' && <LearnMode topicId={selectedTopicId} />}
      {subTab === 'speaking' && <SpeakingMode topicId={selectedTopicId} />}
      {subTab === 'conversation' && <ConversationMode topicId={selectedTopicId} />}
      {subTab === 'grammar' && <GrammarMode topicId={selectedTopicId} />}
      {subTab === 'reading' && <ReadingMode topicId={selectedTopicId} />}
      {subTab === 'game' && <GameMode topicId={selectedTopicId} />}
      {subTab === 'dictation' && <DictationMode topicId={selectedTopicId} />}
    </div>
  );
};
