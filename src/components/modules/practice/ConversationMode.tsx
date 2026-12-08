import React, { useMemo, useState } from 'react';
import { Bot, MessageSquare, Mic, Send, Sparkles, Volume2 } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getConversationReply } from '../../../lib/gemini';
import { isSpeechRecognitionSupported, speakText, startSpeechRecognition } from '../../../lib/speech';

interface ConversationModeProps {
  topicId: string;
  allowedTopicIds?: string[];
  topicTitleOverride?: string;
  targetWordsOverride?: string[];
}

export const ConversationMode: React.FC<ConversationModeProps> = ({
  topicId,
  allowedTopicIds,
  topicTitleOverride,
  targetWordsOverride,
}) => {
  const { state, setActiveTab, logPractice } = useApp();

  const scenarios = useMemo(() => {
    const allowedSet = allowedTopicIds ? new Set(allowedTopicIds) : null;
    const filtered = state.conversations.filter((c) => {
      if (topicId !== 'all') return c.topicId === topicId;
      if (allowedSet && allowedSet.size > 0) return allowedSet.has(c.topicId);
      return true;
    });
    return filtered;
  }, [state.conversations, topicId, allowedTopicIds]);

  const [mode, setMode] = useState<'scripted' | 'ai'>('scripted');
  const [selectedScenarioIdx, setSelectedScenarioIdx] = useState(0);
  const [showTranslations, setShowTranslations] = useState(true);

  // Free AI roleplay state
  const topic = state.topics.find((t) => t.id === topicId) ?? state.topics[0];
  const effectiveTopicTitle = topicTitleOverride || topic?.title || 'everyday topics';
  const topicWords = useMemo(() => {
    if (targetWordsOverride && targetWordsOverride.length > 0) return targetWordsOverride;
    return state.cards.filter((c) => !topic || c.topicId === topic.id).map((c) => c.word);
  }, [targetWordsOverride, state.cards, topic]);

  const [messages, setMessages] = useState<{ role: 'user' | 'model'; text: string }[]>([
    {
      role: 'model',
      text: `Hi! Let's practice a short English conversation about "${effectiveTopicTitle}". How has your week been going so far?`,
    },
  ]);
  const [draft, setDraft] = useState('');
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [isDictating, setIsDictating] = useState(false);

  const scenario = scenarios[selectedScenarioIdx] ?? state.conversations[0];

  const handleSendAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setAiError('');
    const userMsg = { role: 'user' as const, text: draft.trim() };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setDraft('');

    if (!state.settings.geminiApiKey.trim()) {
      setAiError('Bạn chưa nhập Gemini API Key trong Cài đặt. Vẫn có thể luyện theo tab "Kịch bản mẫu" miễn phí.');
      return;
    }

    setIsLoadingAi(true);
    try {
      const reply = await getConversationReply({
        apiKey: state.settings.geminiApiKey,
        topicTitle: effectiveTopicTitle,
        history: nextHistory,
        targetWords: topicWords,
      });
      setMessages((prev) => [...prev, { role: 'model', text: reply }]);
      logPractice('conversation', 1, topic?.id);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi gọi Gemini API');
    } finally {
      setIsLoadingAi(false);
    }
  };

  const handleVoiceInput = () => {
    if (!isSpeechRecognitionSupported()) {
      setAiError('Trình duyệt không hỗ trợ nhận diện giọng nói.');
      return;
    }
    setIsDictating(true);
    startSpeechRecognition({
      lang: state.settings.ttsLang,
      onResult: (text) => setDraft(text),
      onError: (msg) => {
        setAiError(msg);
        setIsDictating(false);
      },
      onEnd: () => setIsDictating(false),
    });
  };

  return (
    <div className="card stack-md">
      <div className="card-header">
        <div>
          <h3>Luyện Hội Thoại (Conversation)</h3>
          <p className="muted-text">Roleplay theo tình huống thực tế hoặc chat trực tiếp bằng tiếng Anh</p>
        </div>
        <div className="segmented">
          <button className={mode === 'scripted' ? 'active' : ''} onClick={() => setMode('scripted')}>
            <MessageSquare size={15} /> Kịch bản mẫu
          </button>
          <button className={mode === 'ai' ? 'active' : ''} onClick={() => setMode('ai')}>
            <Bot size={15} /> Roleplay với AI
          </button>
        </div>
      </div>

      {mode === 'scripted' ? (
        scenario ? (
          <div className="stack-md">
            <div className="toolbar-row">
              <div className="select-wrap">
                <select
                  value={selectedScenarioIdx}
                  onChange={(e) => setSelectedScenarioIdx(Number(e.target.value))}
                >
                  {(scenarios.length ? scenarios : state.conversations).map((sc, idx) => (
                    <option key={sc.id} value={idx}>
                      {sc.title}
                    </option>
                  ))}
                </select>
              </div>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={showTranslations}
                  onChange={(e) => setShowTranslations(e.target.checked)}
                />
                <span>Hiện dịch tiếng Việt</span>
              </label>
            </div>

            <div className="context-banner">{scenario.context}</div>

            <div className="dialogue-list">
              {scenario.lines.map((line, i) => (
                <div
                  key={i}
                  className={`dialogue-bubble ${line.speaker === 'You' ? 'is-user' : 'is-ai'}`}
                >
                  <div className="dialogue-head">
                    <strong>{line.roleName}</strong>
                    <button
                      className="icon-btn"
                      title="Nghe câu thoại"
                      onClick={() =>
                        speakText(line.text, {
                          lang: state.settings.ttsLang,
                          rate: state.settings.ttsRate,
                        })
                      }
                    >
                      <Volume2 size={15} />
                    </button>
                  </div>
                  <p className="dialogue-en">{line.text}</p>
                  {showTranslations && <p className="muted-text small-text">{line.translation}</p>}
                  {line.tip && <p className="small-text highlight-text">💡 {line.tip}</p>}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="muted-text">Chưa có kịch bản hội thoại cho chủ đề này.</p>
        )
      ) : (
        <div className="stack-md">
          {!state.settings.geminiApiKey && (
            <div className="feedback-box is-warning">
              <Sparkles size={16} />
              <div>
                Để AI trả lời và sửa câu tự nhiên, hãy dán <strong>Gemini API Key</strong> cá nhân trong tab{' '}
                <button className="link-btn" onClick={() => setActiveTab('settings')}>
                  Cài đặt
                </button>
                .
              </div>
            </div>
          )}

          {topicWords.length > 0 && (
            <div className="collocation-row">
              <span className="small-text muted-text">Thử lồng ghép từ mục tiêu:</span>
              {topicWords.slice(0, 6).map((w) => (
                <span key={w} className="pill pill-soft">
                  {w}
                </span>
              ))}
            </div>
          )}

          <div className="chat-thread">
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role === 'user' ? 'is-user' : 'is-model'}`}>
                <div className="chat-msg-head">
                  <strong>{m.role === 'user' ? 'Bạn' : 'AI Partner'}</strong>
                  {m.role === 'model' && (
                    <button
                      className="icon-btn"
                      onClick={() => speakText(m.text.split('💡')[0], { lang: state.settings.ttsLang })}
                      title="Nghe AI đọc"
                    >
                      <Volume2 size={14} />
                    </button>
                  )}
                </div>
                <div className="chat-msg-body">{m.text}</div>
              </div>
            ))}
            {isLoadingAi && <div className="muted-text small-text">AI đang phản hồi...</div>}
          </div>

          {aiError && <div className="feedback-box is-error">{aiError}</div>}

          <form onSubmit={handleSendAi} className="inline-input-row">
            <button
              type="button"
              className={`btn ${isDictating ? 'btn-danger' : 'btn-secondary'}`}
              onClick={handleVoiceInput}
              title="Nói tiếng Anh vào micro"
            >
              <Mic size={16} />
            </button>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Nhập hoặc nói câu trả lời tiếng Anh của bạn..."
            />
            <button type="submit" className="btn btn-primary" disabled={isLoadingAi}>
              <Send size={15} /> Gửi
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
