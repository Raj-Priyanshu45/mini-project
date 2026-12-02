import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons.jsx';
import { MAX_AUDIO_FILE_SIZE, MAX_MESSAGE_LENGTH } from '../services/chatApi.js';

const RECORDING_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/ogg;codecs=opus',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
];

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function extensionForMime(mimeType) {
  const mime = String(mimeType || '').split(';')[0].trim().toLowerCase();
  const extensions = {
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
    'audio/mp4': 'm4a',
    'audio/mpeg': 'mp3',
    'audio/flac': 'flac',
    'audio/wav': 'wav',
    'audio/wave': 'wav',
    'audio/x-wav': 'wav',
  };
  return extensions[mime] || null;
}

export default function Composer({ value, onChange, onSubmit, onAudioSubmit, disabled, canRecordAudio }) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState(null);
  const [recordingError, setRecordingError] = useState('');
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const chunkBytesRef = useRef(0);
  const overLimitRef = useRef(false);
  const recorderFailedRef = useRef(false);
  const previewUrlRef = useRef(null);
  const startedAtRef = useRef(0);

  useEffect(() => {
    if (!isRecording) return undefined;
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 250);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => () => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.ondataavailable = null;
      recorder.onerror = null;
      recorder.onstop = null;
      recorder.stop();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  const clearRecording = () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setRecordedAudio(null);
    setElapsedSeconds(0);
  };

  const stopRecording = () => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  };

  const startRecording = async () => {
    setRecordingError('');
    if (!canRecordAudio) {
      setRecordingError('Sign in to Virtual-Sathi to send a voice message.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setRecordingError('Audio recording is not supported by this browser. Try an updated version of Chrome or Brave.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      const supportedMimeType = RECORDING_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
      const options = supportedMimeType
        ? { mimeType: supportedMimeType, audioBitsPerSecond: 64000 }
        : { audioBitsPerSecond: 64000 };
      const recorder = new MediaRecorder(stream, options);
      recorderRef.current = recorder;
      chunksRef.current = [];
      chunkBytesRef.current = 0;
      overLimitRef.current = false;
      recorderFailedRef.current = false;
      startedAtRef.current = Date.now();
      setElapsedSeconds(0);
      setIsRecording(true);

      recorder.ondataavailable = (event) => {
        if (!event.data || event.data.size === 0) return;
        chunksRef.current.push(event.data);
        chunkBytesRef.current += event.data.size;
        if (chunkBytesRef.current > MAX_AUDIO_FILE_SIZE && !overLimitRef.current) {
          overLimitRef.current = true;
          if (recorder.state !== 'inactive') recorder.stop();
        }
      };

      recorder.onerror = () => {
        recorderFailedRef.current = true;
        setRecordingError('The microphone recording stopped unexpectedly. Please try again.');
        setIsRecording(false);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };

      recorder.onstop = () => {
        const chunks = chunksRef.current;
        const mimeType = recorder.mimeType || chunks[0]?.type || '';
        const blob = new Blob(chunks, { type: mimeType });
        const duration = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        setIsRecording(false);
        setElapsedSeconds(duration);

        if (recorderFailedRef.current) {
          chunksRef.current = [];
          return;
        }
        if (overLimitRef.current || blob.size > MAX_AUDIO_FILE_SIZE) {
          setRecordingError('This recording exceeded 10 MB. Please record a shorter voice message.');
          chunksRef.current = [];
          return;
        }
        if (!blob.size) {
          setRecordingError('No audio was captured. Check your microphone and try again.');
          return;
        }

        const extension = extensionForMime(mimeType);
        if (!extension) {
          setRecordingError(`Your browser created an unsupported audio format (${mimeType || 'unknown'}). Try Chrome or Brave.`);
          return;
        }

        const file = new File([blob], `voice-message.${extension}`, {
          type: mimeType || `audio/${extension}`,
          lastModified: Date.now(),
        });
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setRecordedAudio({ file, url, duration });
        chunksRef.current = [];
      };

      recorder.start(500);
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setIsRecording(false);
      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        setRecordingError('Microphone access was blocked. Allow microphone permission in your browser, then try again.');
      } else if (error?.name === 'NotFoundError') {
        setRecordingError('No microphone was found. Connect a microphone and try again.');
      } else {
        setRecordingError(error?.message || 'Could not start microphone recording. Please try again.');
      }
    }
  };

  const submit = () => {
    if (isRecording) return;
    if (recordedAudio) {
      const file = recordedAudio.file;
      clearRecording();
      onAudioSubmit(file);
      return;
    }
    onSubmit();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  const remaining = MAX_MESSAGE_LENGTH - value.length;

  return (
    <form className="composer-shell" onSubmit={(event) => { event.preventDefault(); submit(); }}>
      {isRecording && (
        <div className="composer__recording-status" role="status" aria-live="polite">
          <span className="composer__recording-dot" />
          <span className="composer__recording-copy">
            <strong>Recording your voice</strong>
            <small>{formatDuration(elapsedSeconds)} · Speak naturally, then stop</small>
          </span>
          <button type="button" className="composer__recording-stop" onClick={stopRecording} disabled={disabled}>
            <Icon name="stop" size={13} /> Stop
          </button>
        </div>
      )}

      {recordedAudio && (
        <div className="composer__recording-preview">
          <div className="composer__recording-preview-heading">
            <span><Icon name="audio" size={16} /> Voice message ready · {formatDuration(recordedAudio.duration)}</span>
            <button type="button" className="composer__recording-retake" onClick={() => { clearRecording(); setRecordingError(''); startRecording(); }} disabled={disabled}>
              Record again
            </button>
          </div>
          <audio controls preload="metadata" src={recordedAudio.url} aria-label="Preview your recorded voice message" />
        </div>
      )}

      {recordingError && <p className="composer__recording-error" role="alert">{recordingError}</p>}

      <div className="composer">
        <button
          type="button"
          className={`record-button${isRecording ? ' record-button--active' : ''}`}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={disabled || !canRecordAudio || Boolean(recordedAudio)}
          title={canRecordAudio ? (isRecording ? 'Stop recording' : 'Record a voice message') : 'Sign in to record audio'}
          aria-label={isRecording ? 'Stop recording' : 'Record a voice message'}
        >
          <Icon name={isRecording ? 'stop' : 'microphone'} size={19} />
        </button>
        <label className="sr-only" htmlFor="message-input">Your message to Virtual-Sathi</label>
        <textarea
          id="message-input"
          rows={1}
          value={value}
          onChange={(event) => onChange(event.target.value.slice(0, MAX_MESSAGE_LENGTH))}
          onKeyDown={handleKeyDown}
          placeholder={recordedAudio ? 'Voice recording ready to send...' : isRecording ? 'Recording in progress...' : 'Share what\'s on your mind...'}
          maxLength={MAX_MESSAGE_LENGTH}
          enterKeyHint="send"
          disabled={disabled || isRecording || Boolean(recordedAudio)}
          aria-describedby="composer-hint composer-count"
        />
        <button
          type="submit"
          className="send-button"
          disabled={disabled || isRecording || (!recordedAudio && !value.trim())}
          aria-label={recordedAudio ? 'Send voice recording' : 'Send message'}
          title={recordedAudio ? 'Send voice recording' : 'Send message'}
        >
          <Icon name="send" size={19} strokeWidth={1.8} />
        </button>
      </div>
      <div className="composer__footer">
        <span id="composer-hint">
          {recordedAudio
            ? 'Preview your recording, then press send'
            : isRecording
              ? 'Your voice is being recorded · Press Stop when finished'
              : <><kbd>Enter</kbd> to send <span className="hint-separator">·</span> <kbd>Shift + Enter</kbd> for a new line <span className="hint-separator">·</span> Tap the microphone to record · 10 MB max</>}
        </span>
        <span id="composer-count" className={remaining < 120 ? 'composer__count composer__count--near' : 'composer__count'}>
          {value.length.toLocaleString()} / {MAX_MESSAGE_LENGTH.toLocaleString()}
        </span>
      </div>
    </form>
  );
}
