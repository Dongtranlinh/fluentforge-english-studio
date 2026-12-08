import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Brain,
  CheckCircle2,
  ExternalLink,
  FileText,
  Film,
  Headphones,
  Layers,
  Mic,
  PenLine,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { evaluateDeliberatePractice } from '../../lib/gemini';
import { isSpeechRecognitionSupported, speakText, startSpeechRecognition } from '../../lib/speech';
import { PartOfSpeech, ThinkingSourceType } from '../../types';

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const match = url.match(p);
    if (match?.[1]) return match[1];
  }
  return null;
}

const CURATED_INPUT_IDEAS = [
  { label: 'BBC 6 Minute English (Podcast)', url: 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english' },
  { label: 'TED-Ed (Video ngắn có phụ đề)', url: 'https://www.youtube.com/@TEDEd' },
  { label: 'NPR Short Wave (Podcast)', url: 'https://www.npr.org/podcasts/510351/short-wave' },
  { label: 'Breaking News English (Bài báo)', url: 'https://breakingnewsenglish.com/' },
];

export const ThinkingStudioTab: React.FC = () => {
  const {
    state,
    createThinkingSession,
    updateThinkingSession,
    deleteThinkingSession,
    addCard,
    setSelectedTopicId,
    setActiveTab,
    logPractice,
  } = useApp();

  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    state.thinkingSessions[0]?.id ?? ''
  );
  const [showNewForm, setShowNewForm] = useState(false);

  // New session form
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<ThinkingSourceType>('article');
  const [newUrl, setNewUrl] = useState('');
  const [newContent, setNewContent] = useState('');
  const [localMediaUrl, setLocalMediaUrl] = useState<string | null>(null);
  const [localMediaType, setLocalMediaType] = useState<'audio' | 'video' | null>(null);

  // Note new vocab form
  const [noteWord, setNoteWord] = useState('');
  const [notePos, setNotePos] = useState<PartOfSpeech>('noun');
  const [noteMeaning, setNoteMeaning] = useState('');
  const [noteExample, setNoteExample] = useState('');

  // Speak out loud state
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedBlobUrl, setRecordedBlobUrl] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState('');

  // AI evaluation state
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [aiError, setAiError] = useState('');

  const stopRecRef = useRef<(() => void) | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const activeSession = useMemo(
    () =>
      state.thinkingSessions.find((s) => s.id === selectedSessionId) ??
      state.thinkingSessions[0] ??
      null,
    [state.thinkingSessions, selectedSessionId]
  );

  const linkedCards = useMemo(() => {
    if (!activeSession) return [];
    return state.cards.filter((c) => c.topicId === activeSession.linkedTopicId);
  }, [state.cards, activeSession]);

  const linkedTopic = useMemo(() => {
    if (!activeSession) return null;
    return state.topics.find((t) => t.id === activeSession.linkedTopicId) ?? null;
  }, [state.topics, activeSession]);

  const usedNewWords = useMemo(() => {
    if (!activeSession) return [];
    const lowerRewrite = activeSession.rewriteText.toLowerCase();
    return linkedCards.filter((c) => lowerRewrite.includes(c.word.toLowerCase()));
  }, [activeSession, linkedCards]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      stopRecRef.current?.();
    };
  }, []);

  const handleUploadLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('audio/')) {
      setLocalMediaUrl(URL.createObjectURL(file));
      setLocalMediaType('audio');
      setNewType('podcast');
      if (!newTitle) setNewTitle(file.name.replace(/\.[^.]+$/, ''));
    } else if (file.type.startsWith('video/')) {
      setLocalMediaUrl(URL.createObjectURL(file));
      setLocalMediaType('video');
      setNewType('video');
      if (!newTitle) setNewTitle(file.name.replace(/\.[^.]+$/, ''));
    } else {
      // Text / markdown / srt transcript file
      const reader = new FileReader();
      reader.onload = () => {
        setNewContent(String(reader.result ?? ''));
        setNewType('article');
        if (!newTitle) setNewTitle(file.name.replace(/\.[^.]+$/, ''));
      };
      reader.readAsText(file);
    }
  };

  const handleUploadMediaIntoExisting = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSession) return;
    if (file.type.startsWith('audio/')) {
      setLocalMediaUrl(URL.createObjectURL(file));
      setLocalMediaType('audio');
    } else if (file.type.startsWith('video/')) {
      setLocalMediaUrl(URL.createObjectURL(file));
      setLocalMediaType('video');
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        updateThinkingSession(activeSession.id, { contentText: String(reader.result ?? '') });
      };
      reader.readAsText(file);
    }
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = createThinkingSession({
      title: newTitle,
      sourceType: newType,
      sourceUrl: newUrl,
      contentText: newContent,
    });
    setSelectedSessionId(created.id);
    setShowNewForm(false);
    setNewTitle('');
    setNewUrl('');
    setNewContent('');
  };

  const handleCaptureWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !noteWord.trim() || !noteMeaning.trim()) return;
    addCard({
      topicId: activeSession.linkedTopicId,
      word: noteWord,
      partOfSpeech: notePos,
      meaning: noteMeaning,
      example: noteExample,
    });
    setNoteWord('');
    setNoteMeaning('');
    setNoteExample('');
  };

  const handleTextSelectionCapture = () => {
    const selected = window.getSelection()?.toString().trim();
    if (selected && selected.split(/\s+/).length <= 5) {
      setNoteWord(selected.replace(/^[.,!?;:"'()]+|[.,!?;:"'()]+$/g, ''));
    }
  };

  const startSpeakOutLoud = async () => {
    if (!activeSession) return;
    setSpeechError('');
    setRecordedBlobUrl(null);
    setElapsedSec(0);
    setIsRecording(true);

    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          setRecordedBlobUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      }
    } catch {
      // Optional audio recording
    }

    if (isSpeechRecognitionSupported()) {
      const existing = activeSession.speakTranscript;
      stopRecRef.current = startSpeechRecognition({
        lang: state.settings.ttsLang,
        continuous: true,
        onResult: (text) => {
          const combined = existing ? `${existing} ${text}` : text;
          updateThinkingSession(activeSession.id, { speakTranscript: combined });
        },
        onError: (msg) => setSpeechError(msg),
      });
    } else {
      setSpeechError('Trình duyệt không hỗ trợ Speech-to-Text; bạn vẫn có thể ghi âm và gõ tóm tắt bên dưới.');
    }
  };

  const stopSpeakOutLoud = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopRecRef.current?.();
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (activeSession) {
      updateThinkingSession(activeSession.id, {
        speakDurationSec: activeSession.speakDurationSec + elapsedSec,
        selfCheckCompleted: {
          ...activeSession.selfCheckCompleted,
          spokeOutLoud: true,
        },
      });
      logPractice('thinking', 1, activeSession.linkedTopicId);
    }
  };

  const handleAiFeedback = async () => {
    if (!activeSession) return;
    setAiError('');
    if (!state.settings.geminiApiKey.trim()) {
      setAiError('Chưa có Gemini API Key. Hãy thêm Key trong tab Cài đặt hoặc dùng bảng Tự kiểm tra bên dưới.');
      return;
    }
    setIsEvaluating(true);
    try {
      const feedback = await evaluateDeliberatePractice({
        apiKey: state.settings.geminiApiKey,
        sourceTitle: activeSession.title,
        sourceExcerpt: activeSession.contentText || activeSession.sourceUrl,
        targetWords: linkedCards.map((c) => c.word),
        speakTranscript: activeSession.speakTranscript,
        rewriteText: activeSession.rewriteText,
      });
      updateThinkingSession(activeSession.id, { aiFeedback: feedback });
      logPractice('thinking', 1, activeSession.linkedTopicId, 100);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi gọi Gemini API');
    } finally {
      setIsEvaluating(false);
    }
  };

  const youtubeId = activeSession ? extractYouTubeId(activeSession.sourceUrl) : null;
  const isDirectAudioUrl = Boolean(
    activeSession?.sourceUrl && /\.(mp3|wav|m4a|ogg)(\?.*)?$/i.test(activeSession.sourceUrl)
  );
  const isDirectVideoUrl = Boolean(
    activeSession?.sourceUrl && /\.(mp4|webm)(\?.*)?$/i.test(activeSession.sourceUrl)
  );

  return (
    <div className="stack-lg">
      <div className="toolbar-row">
        <div className="toolbar-group">
          <div className="select-wrap">
            <Brain size={16} />
            <select
              value={activeSession?.id ?? ''}
              onChange={(e) => {
                setSelectedSessionId(e.target.value);
                setRecordedBlobUrl(null);
                setLocalMediaUrl(null);
              }}
            >
              {state.thinkingSessions.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.sourceType.toUpperCase()}] {s.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="toolbar-group">
          <button className="btn btn-primary btn-sm" onClick={() => setShowNewForm((v) => !v)}>
            <Plus size={15} /> Nạp Podcast / Bài báo / Video mới
          </button>
          {activeSession && state.thinkingSessions.length > 1 && (
            <button
              className="btn btn-danger-ghost btn-sm"
              onClick={() => {
                if (window.confirm(`Xóa phiên luyện "${activeSession.title}"? (Topic từ vựng vẫn được giữ lại)`)) {
                  deleteThinkingSession(activeSession.id);
                }
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {showNewForm && (
        <form className="card form-panel" onSubmit={handleCreateSession}>
          <div className="card-header">
            <div>
              <h3>Tạo nguồn Input mới (Podcast / Bài báo / Video)</h3>
              <p className="muted-text">
                Hệ thống sẽ tự tạo một <strong>Topic từ vựng riêng</strong> gắn với bài này để bạn ôn Flashcard về sau.
              </p>
            </div>
            <label className="btn btn-secondary btn-sm file-upload-btn">
              <Upload size={15} /> Upload Audio / Video / Text
              <input
                type="file"
                accept="audio/*,video/*,.txt,.md,.srt"
                onChange={handleUploadLocalFile}
                hidden
              />
            </label>
          </div>

          <div className="grid-3">
            <label className="field">
              <span>Tiêu đề bài học *</span>
              <input
                required
                placeholder="vd: TED Talk - How to learn anything"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Loại nguồn</span>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as ThinkingSourceType)}
              >
                <option value="article">Bài báo ngắn (Article)</option>
                <option value="podcast">Podcast / Audio</option>
                <option value="video">Video / Phim ngắn (YouTube/MP4)</option>
              </select>
            </label>
            <label className="field">
              <span>Link YouTube / Podcast MP3 / Bài báo</span>
              <input
                placeholder="https://youtube.com/watch?v=... hoặc link MP3"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
              />
            </label>
          </div>

          <label className="field">
            <span>Nội dung bài báo / Transcript (dán vào đây để vừa đọc vừa bôi đen note từ mới)</span>
            <textarea
              rows={5}
              placeholder="Dán đoạn bài báo tiếng Anh hoặc transcript podcast/video..."
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
            />
          </label>

          <div className="curated-links">
            <span className="small-text muted-text">Tìm nhanh nguồn luyện:</span>
            {CURATED_INPUT_IDEAS.map((item) => (
              <a
                key={item.url}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="pill pill-soft link-pill"
              >
                {item.label} <ExternalLink size={12} />
              </a>
            ))}
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowNewForm(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Tạo bài &amp; Khởi tạo Topic từ vựng
            </button>
          </div>
        </form>
      )}

      {activeSession && (
        <div className="thinking-workspace">
          {/* LEFT COLUMN: Step 1 Input + Step 2 Capture Vocab -> Linked Topic */}
          <div className="stack-md">
            <div className="card stack-md">
              <div className="card-header">
                <div>
                  <span className="pill pill-amber">
                    {activeSession.sourceType === 'podcast' && <Headphones size={13} />}
                    {activeSession.sourceType === 'video' && <Film size={13} />}
                    {activeSession.sourceType === 'article' && <FileText size={13} />}
                    {' '}Bước 1: Tiếp thu Input
                  </span>
                  <h2>{activeSession.title}</h2>
                </div>
                <label className="btn btn-ghost btn-sm file-upload-btn" title="Nạp file audio/video/text từ máy vào bài này">
                  <Upload size={14} /> Nạp file máy
                  <input
                    type="file"
                    accept="audio/*,video/*,.txt,.md,.srt"
                    onChange={handleUploadMediaIntoExisting}
                    hidden
                  />
                </label>
              </div>

              {youtubeId && (
                <div className="video-embed">
                  <iframe
                    src={`https://www.youtube.com/embed/${youtubeId}`}
                    title={activeSession.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}

              {(localMediaType === 'audio' && localMediaUrl) || isDirectAudioUrl ? (
                <audio controls className="full-width" src={localMediaUrl ?? activeSession.sourceUrl} />
              ) : null}

              {(localMediaType === 'video' && localMediaUrl) || isDirectVideoUrl ? (
                <video controls className="full-width video-player" src={localMediaUrl ?? activeSession.sourceUrl} />
              ) : null}

              {activeSession.sourceUrl && !youtubeId && !isDirectAudioUrl && !isDirectVideoUrl && (
                <a
                  href={activeSession.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <ExternalLink size={14} /> Mở nguồn gốc trong tab mới
                </a>
              )}

              <div className="stack-sm">
                <div className="toolbar-row">
                  <span className="small-text muted-text">
                    Mẹo: Bôi đen bất kỳ từ tiếng Anh nào bên dưới để tự điền vào ô Note từ mới →
                  </span>
                  {activeSession.contentText && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        speakText(activeSession.contentText, {
                          lang: state.settings.ttsLang,
                          rate: state.settings.ttsRate,
                        })
                      }
                    >
                      <Volume2 size={15} /> Nghe đọc bài
                    </button>
                  )}
                </div>

                <textarea
                  rows={8}
                  className="article-reader-textarea"
                  value={activeSession.contentText}
                  onMouseUp={handleTextSelectionCapture}
                  onChange={(e) =>
                    updateThinkingSession(activeSession.id, { contentText: e.target.value })
                  }
                  placeholder="Dán hoặc chỉnh sửa bài báo / transcript tại đây..."
                />
              </div>
            </div>

            {/* Step 2: Note New Vocabulary directly into Linked Topic */}
            <div className="card stack-md">
              <div className="card-header">
                <div>
                  <span className="pill pill-teal">Bước 2: Note từ mới → Database Topic</span>
                  <h3>
                    Topic: {linkedTopic?.title ?? activeSession.title} ({linkedCards.length} từ)
                  </h3>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSelectedTopicId(activeSession.linkedTopicId);
                    setActiveTab('flashcards');
                  }}
                >
                  <Layers size={14} /> Ôn Flashcard Topic này
                </button>
              </div>

              <form onSubmit={handleCaptureWord} className="stack-sm">
                <div className="grid-vocab-capture">
                  <input
                    required
                    placeholder="Từ / cụm từ mới *"
                    value={noteWord}
                    onChange={(e) => setNoteWord(e.target.value)}
                  />
                  <select value={notePos} onChange={(e) => setNotePos(e.target.value as PartOfSpeech)}>
                    <option value="noun">noun</option>
                    <option value="verb">verb</option>
                    <option value="adj">adj</option>
                    <option value="adv">adv</option>
                    <option value="phrase">phrase</option>
                    <option value="idiom">idiom</option>
                  </select>
                  <input
                    required
                    placeholder="Nghĩa tiếng Việt *"
                    value={noteMeaning}
                    onChange={(e) => setNoteMeaning(e.target.value)}
                  />
                </div>
                <div className="inline-input-row">
                  <input
                    placeholder="Câu ngữ cảnh trong bài (tùy chọn)"
                    value={noteExample}
                    onChange={(e) => setNoteExample(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={15} /> Lưu vào Topic
                  </button>
                </div>
              </form>

              <div className="noted-chips">
                {linkedCards.map((c) => {
                  const isUsedInRewrite = usedNewWords.some((u) => u.id === c.id);
                  return (
                    <div
                      key={c.id}
                      className={`noted-chip ${isUsedInRewrite ? 'is-used' : ''}`}
                      title={c.meaning}
                    >
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => speakText(c.word, { lang: state.settings.ttsLang })}
                      >
                        <Volume2 size={13} />
                      </button>
                      <strong>{c.word}</strong>
                      <span className="muted-text">— {c.meaning}</span>
                      {isUsedInRewrite && <CheckCircle2 size={14} className="accent-text-teal" />}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Step 3 Speak Out Loud + Rewrite (Deliberate Practice) */}
          <div className="stack-md">
            <div className="card stack-md">
              <div>
                <span className="pill pill-purple">Bước 3A: Speak Out Loud</span>
                <h3>Nói thành tiếng bằng tư duy tiếng Anh</h3>
                <p className="muted-text small-text">
                  Tóm tắt lại ý chính của bài vừa nghe/đọc và bày tỏ suy nghĩ của bạn bằng tiếng Anh. Cố gắng lồng ghép các từ mới đã note!
                </p>
              </div>

              <div className="toolbar-row">
                {!isRecording ? (
                  <button className="btn btn-primary" onClick={startSpeakOutLoud}>
                    <Mic size={16} /> Bắt đầu Speak Out Loud
                  </button>
                ) : (
                  <button className="btn btn-danger" onClick={stopSpeakOutLoud}>
                    <Square size={15} /> Dừng nói ({elapsedSec}s)
                  </button>
                )}
                <span className="small-text muted-text">
                  Tổng thời gian đã nói: {activeSession.speakDurationSec}s
                </span>
              </div>

              {speechError && <div className="feedback-box is-warning">{speechError}</div>}

              {recordedBlobUrl && (
                <div className="audio-playback-row">
                  <span className="small-text">
                    <Play size={14} /> Nghe lại bản thu của bạn:
                  </span>
                  <audio controls src={recordedBlobUrl} />
                </div>
              )}

              <label className="field">
                <span>Bản ghi lời nói (Transcript — tự nhận diện hoặc gõ bổ sung)</span>
                <textarea
                  rows={4}
                  value={activeSession.speakTranscript}
                  onChange={(e) =>
                    updateThinkingSession(activeSession.id, { speakTranscript: e.target.value })
                  }
                  placeholder="Nội dung bạn vừa nói thành tiếng sẽ hiện ở đây..."
                />
              </label>
            </div>

            <div className="card stack-md">
              <div className="card-header">
                <div>
                  <span className="pill pill-blue">
                    <PenLine size={13} /> Bước 3B: Rewrite in Your Own Words
                  </span>
                  <h3>Viết lại nội dung &amp; Vận dụng từ mới</h3>
                </div>
                <span className="pill pill-teal">
                  Đã dùng {usedNewWords.length}/{linkedCards.length} từ mới
                </span>
              </div>

              <textarea
                rows={7}
                value={activeSession.rewriteText}
                onChange={(e) =>
                  updateThinkingSession(activeSession.id, { rewriteText: e.target.value })
                }
                placeholder="Viết lại tóm tắt và quan điểm cá nhân của bạn bằng tiếng Anh. Hãy cố gắng dùng hết các từ mới ở cột bên trái..."
              />

              <div className="self-check-grid">
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={activeSession.selfCheckCompleted.spokeOutLoud}
                    onChange={(e) =>
                      updateThinkingSession(activeSession.id, {
                        selfCheckCompleted: {
                          ...activeSession.selfCheckCompleted,
                          spokeOutLoud: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Đã nói thành tiếng trước khi viết</span>
                </label>
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={activeSession.selfCheckCompleted.usedNewVocab}
                    onChange={(e) =>
                      updateThinkingSession(activeSession.id, {
                        selfCheckCompleted: {
                          ...activeSession.selfCheckCompleted,
                          usedNewVocab: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Đã lồng ghép từ mới vào ngữ cảnh riêng</span>
                </label>
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={activeSession.selfCheckCompleted.checkedGrammar}
                    onChange={(e) =>
                      updateThinkingSession(activeSession.id, {
                        selfCheckCompleted: {
                          ...activeSession.selfCheckCompleted,
                          checkedGrammar: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Đã tự đọc lại và sửa thì/giới từ</span>
                </label>
              </div>

              <div className="toolbar-row">
                <button
                  className="btn btn-primary"
                  onClick={handleAiFeedback}
                  disabled={isEvaluating || !activeSession.rewriteText.trim()}
                >
                  <Sparkles size={15} />
                  {isEvaluating ? 'Đang phân tích...' : 'AI Nhận xét & Nâng cấp câu (Gemini)'}
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    logPractice('thinking', 1, activeSession.linkedTopicId, 100);
                  }}
                >
                  <BookOpen size={14} /> Đánh dấu hoàn thành phiên luyện
                </button>
              </div>

              {aiError && <div className="feedback-box is-warning">{aiError}</div>}

              {activeSession.aiFeedback && (
                <div className="ai-feedback-box">
                  <strong>
                    <Sparkles size={15} /> Nhận xét Deliberate Practice:
                  </strong>
                  <div className="ai-feedback-content">{activeSession.aiFeedback}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
