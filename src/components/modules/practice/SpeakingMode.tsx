import React, { useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getCardPrimaryMeaning } from '../../../lib/srs';
import {
  compareEnglishAttempt,
  isSpeechRecognitionSupported,
  speakText,
  startSpeechRecognition,
} from '../../../lib/speech';
import { VocabCard } from '../../../types';

interface SpeakingModeProps {
  topicId: string;
  cardsOverride?: VocabCard[];
  isTodayMode?: boolean;
}

export const SpeakingMode: React.FC<SpeakingModeProps> = ({
  topicId,
  cardsOverride,
  isTodayMode = false,
}) => {
  const { state, logPractice } = useApp();
  const [lockedOverride] = useState<VocabCard[] | undefined>(() => cardsOverride);
  const cards = useMemo(
    () => lockedOverride ?? state.cards.filter((c) => topicId === 'all' || c.topicId === topicId),
    [lockedOverride, state.cards, topicId]
  );

  const [index, setIndex] = useState(0);
  const [practiceType, setPracticeType] = useState<'sentence' | 'word'>('sentence');
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);

  const stopRecRef = useRef<(() => void) | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const card = cards[index % Math.max(cards.length, 1)];
  const targetText = card
    ? practiceType === 'sentence' && card.example
      ? card.example
      : card.word
    : '';

  const comparison = useMemo(() => {
    if (!transcript.trim() || !targetText) return null;
    return compareEnglishAttempt(targetText, transcript);
  }, [transcript, targetText]);

  if (!card) {
    return (
      <div className="card empty-box">
        <p className="muted-text">
          {isTodayMode
            ? 'Không còn từ vựng nào trong Phiên hôm nay để luyện Speaking.'
            : 'Chủ đề này chưa có từ vựng để luyện Speaking.'}
        </p>
      </div>
    );
  }

  const startSpeaking = async () => {
    setErrorMsg('');
    setTranscript('');
    setRecordedAudioUrl(null);
    setIsListening(true);

    // Start MediaRecorder so user can also hear their own voice back
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          setRecordedAudioUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      }
    } catch {
      // Optional audio recording fallback
    }

    if (isSpeechRecognitionSupported()) {
      stopRecRef.current = startSpeechRecognition({
        lang: state.settings.ttsLang,
        continuous: false,
        onResult: (text, isFinal) => {
          setTranscript(text);
          if (isFinal && text.trim()) {
            const result = compareEnglishAttempt(targetText, text);
            const missed = result.tokens.filter((t) => !t.matched).map((t) => t.word);
            logPractice('speaking', 1, card.topicId, result.accuracy, {
              cardId: card.id,
              isCorrect: result.accuracy >= 75,
              durationSec: 15,
              mistake:
                missed.length > 0
                  ? {
                      target: targetText,
                      attempt: text.trim(),
                      reason: `Phát âm chưa khớp: ${missed.slice(0, 3).join(', ')}`,
                      cardId: card.id,
                      topicId: card.topicId,
                    }
                  : undefined,
            });
          }
        },
        onError: (msg) => {
          setErrorMsg(msg);
          setIsListening(false);
        },
        onEnd: () => {
          setIsListening(false);
          if (mediaRecorderRef.current?.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        },
      });
    } else {
      setErrorMsg('Trình duyệt không hỗ trợ nhận diện giọng nói tự động, bạn vẫn có thể ghi âm và tự nghe lại.');
    }
  };

  const stopSpeaking = () => {
    stopRecRef.current?.();
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
  };

  const nextItem = () => {
    stopSpeaking();
    setIndex((i) => (i + 1) % cards.length);
    setTranscript('');
    setErrorMsg('');
    setRecordedAudioUrl(null);
  };

  return (
    <div className="card stack-md">
      <div className="card-header">
        <div>
          <h3>Luyện Speaking &amp; Shadowing</h3>
          <p className="muted-text">Nghe mẫu bản xứ → Nói to theo (Shadowing) → So khớp từng từ &amp; nghe lại giọng mình</p>
        </div>
        <div className="segmented">
          <button
            className={practiceType === 'sentence' ? 'active' : ''}
            onClick={() => {
              setPracticeType('sentence');
              setTranscript('');
            }}
          >
            Luyện cả câu
          </button>
          <button
            className={practiceType === 'word' ? 'active' : ''}
            onClick={() => {
              setPracticeType('word');
              setTranscript('');
            }}
          >
            Luyện từ đơn
          </button>
        </div>
      </div>

      <div className="speaking-target-card">
        <div className="small-text muted-text">
          Từ trọng tâm: <strong>{card.word}</strong> {card.phonetic} — {getCardPrimaryMeaning(card)}
        </div>
        <div className="speaking-phrase">{targetText}</div>
        <div className="toolbar-row">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => speakText(targetText, { lang: state.settings.ttsLang, rate: 0.78 })}
          >
            <Volume2 size={15} /> Nghe chậm (0.78x)
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => speakText(targetText, { lang: state.settings.ttsLang, rate: 1 })}
          >
            <Volume2 size={15} /> Nghe tự nhiên (1.0x)
          </button>
        </div>
      </div>

      <div className="toolbar-row">
        {!isListening ? (
          <button className="btn btn-primary" onClick={startSpeaking}>
            <Mic size={16} /> Bắt đầu nói (Ghi âm + Nhận diện)
          </button>
        ) : (
          <button className="btn btn-danger" onClick={stopSpeaking}>
            <Square size={15} /> Dừng nói
          </button>
        )}

        <button className="btn btn-ghost" onClick={nextItem}>
          <RotateCcw size={15} /> Câu tiếp ({(index % cards.length) + 1}/{cards.length})
        </button>
      </div>

      {errorMsg && (
        <div className="feedback-box is-warning">
          <MicOff size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {recordedAudioUrl && (
        <div className="audio-playback-row">
          <span className="small-text">
            <Play size={14} /> Nghe lại giọng của bạn:
          </span>
          <audio controls src={recordedAudioUrl} />
        </div>
      )}

      {transcript && (
        <div className="stack-sm">
          <div className="transcript-box">
            <span className="small-text muted-text">Máy nghe được bạn nói:</span>
            <p>{transcript}</p>
          </div>
          {comparison && (
            <div className="comparison-box">
              <div className="comparison-header">
                <strong>Độ khớp phát âm: {comparison.accuracy}%</strong>
                <span className="small-text muted-text">Xanh = khớp rõ • Đỏ = cần nói lại rõ âm hơn</span>
              </div>
              <div className="token-row">
                {comparison.tokens.map((t, i) => (
                  <span key={`${t.word}-${i}`} className={`word-token ${t.matched ? 'hit' : 'miss'}`}>
                    {t.word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
