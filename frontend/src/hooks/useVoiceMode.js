/**
 * useVoiceMode — the real mic-in + real AI voice-out loop behind the
 * full-screen Presence Layer / 3D Companion Voice Mode.
 *
 * Pipeline (all real, no mocks):
 *   mic (getUserMedia) -> energy-based VAD -> MediaRecorder blob
 *     -> POST /api/transcribe (Whisper STT, see stt_service.py)
 *     -> POST /api/conversations/{id}/chat (existing chat endpoint — same
 *        growth persona / honesty directive / memory as everywhere else)
 *     -> POST /api/voice/speak (OpenAI tts-1, see voice_service.py)
 *     -> <audio> playback, amplitude-analysed for the companion's
 *        "ai_responding" pulse, then loops back to listening.
 *
 * Exposes a single `companionState` in the exact vocabulary the 3D
 * companion spec expects: 'idle' | 'user_speaking' | 'ai_thinking' |
 * 'ai_responding' — plus a live 0..1 `volume` for whichever phase is
 * currently audible (mic while listening, playback while speaking).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ConvAPI, AudioAPI, VoiceAPI } from '@/lib/api';
import { friendlyError, friendlyMicError } from '@/lib/friendlyError';

const START_THRESHOLD = 0.06;
const STOP_THRESHOLD = 0.035;
const SILENCE_MS = 1100;
const MIN_RECORD_MS = 500;
const MAX_RECORD_MS = 20000;

function stripForSpeech(md) {
  if (!md) return '';
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/^[#>]+\s*/gm, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function useVoiceMode() {
  const [companionState, setCompanionState] = useState('idle');
  const [volume, setVolume] = useState(0);
  const [voiceActive, setVoiceActiveState] = useState(false);
  const [transcriptPreview, setTranscriptPreview] = useState('');
  const [lastReplyText, setLastReplyText] = useState('');
  const [pttReplyText, setPttReplyText] = useState('');
  const pttTurnRef = useRef(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const convIdRef = useRef(null);
  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const micAnalyserRef = useRef(null);
  const activeAnalyserRef = useRef(null);
  const dataArrRef = useRef(null);
  const rafRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recordingRef = useRef(false);
  const recordStartTsRef = useRef(0);
  const lastLoudTsRef = useRef(0);
  const voiceActiveRef = useRef(false);
  const audioElRef = useRef(null);
  const stoppedRef = useRef(false);

  const ensureConversation = useCallback(async () => {
    if (convIdRef.current) return convIdRef.current;
    const { data } = await ConvAPI.create('Voice companion', 'chat');
    convIdRef.current = data.id;
    return data.id;
  }, []);

  const computeRms = () => {
    const analyser = activeAnalyserRef.current;
    if (!analyser || !dataArrRef.current) return 0;
    analyser.getByteTimeDomainData(dataArrRef.current);
    let sum = 0;
    for (let i = 0; i < dataArrRef.current.length; i++) {
      const v = (dataArrRef.current[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / dataArrRef.current.length) * 4);
  };

  const stopRecorder = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try { recorderRef.current.stop(); } catch { /* already stopped */ }
    }
    recordingRef.current = false;
  }, []);

  const processTurn = useCallback(async (blob) => {
    setBusy(true);
    setCompanionState('ai_thinking');
    setVolume(0);
    try {
      const file = new File([blob], 'voice.webm', { type: blob.type || 'audio/webm' });
      const { data: sttData } = await AudioAPI.transcribe(file, 'auto', undefined, false);
      const text = (sttData?.text || '').trim();
      if (!text) {
        setCompanionState(voiceActiveRef.current ? 'idle' : 'idle');
        setBusy(false);
        return;
      }
      setTranscriptPreview(text);
      const convId = await ensureConversation();
      const { data: chatData } = await ConvAPI.chat(convId, text);
      const replyRaw = chatData?.assistant?.content || '';
      const reply = stripForSpeech(replyRaw);
      setLastReplyText(replyRaw);
      if (pttTurnRef.current) { pttTurnRef.current = false; setPttReplyText(replyRaw); }

      setCompanionState('ai_responding');
      const { data: audioBlob } = await VoiceAPI.speak(reply.slice(0, 3800));
      const url = URL.createObjectURL(audioBlob);
      if (!audioElRef.current) audioElRef.current = new Audio();
      const audioEl = audioElRef.current;
      audioEl.src = url;

      // Hook the playback element into its own analyser so the companion
      // pulses with the AI's actual speech amplitude, not a fake timer.
      try {
        if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
        const ctx = audioCtxRef.current;
        const srcNode = ctx.createMediaElementSource(audioEl);
        const playbackAnalyser = ctx.createAnalyser();
        playbackAnalyser.fftSize = 512;
        srcNode.connect(playbackAnalyser);
        playbackAnalyser.connect(ctx.destination);
        activeAnalyserRef.current = playbackAnalyser;
        dataArrRef.current = new Uint8Array(playbackAnalyser.frequencyBinCount);
      } catch { /* non-fatal — companion just won't pulse to this clip */ }

      await new Promise((resolve) => {
        audioEl.onended = resolve;
        audioEl.onerror = resolve;
        audioEl.play().catch(resolve);
      });
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(friendlyError(e, "I didn't quite catch that. Please try again."));
    } finally {
      setBusy(false);
      setVolume(0);
      if (voiceActiveRef.current && !stoppedRef.current) {
        activeAnalyserRef.current = micAnalyserRef.current;
        setCompanionState('idle');
      } else {
        setCompanionState('idle');
      }
    }
  }, [ensureConversation]);

  const monitorLoop = useCallback(() => {
    const rms = computeRms();
    if (activeAnalyserRef.current === micAnalyserRef.current) {
      setVolume(rms);
      const now = Date.now();
      if (!recordingRef.current) {
        if (rms > START_THRESHOLD && voiceActiveRef.current && !busy) {
          // Begin capturing this utterance.
          chunksRef.current = [];
          try {
            const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
            const mr = new MediaRecorder(micStreamRef.current, mime ? { mimeType: mime } : undefined);
            recorderRef.current = mr;
            mr.ondataavailable = (e) => { if (e.data?.size > 0) chunksRef.current.push(e.data); };
            mr.onstop = () => {
              const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
              if (blob.size > 800) processTurn(blob);
            };
            mr.start(100);
            recordingRef.current = true;
            recordStartTsRef.current = now;
            lastLoudTsRef.current = now;
            setCompanionState('user_speaking');
          } catch { /* mic busy / unsupported — try again next frame */ }
        }
      } else {
        if (rms > STOP_THRESHOLD) lastLoudTsRef.current = now;
        const sinceLoud = now - lastLoudTsRef.current;
        const sinceStart = now - recordStartTsRef.current;
        if ((sinceLoud > SILENCE_MS && sinceStart > MIN_RECORD_MS) || sinceStart > MAX_RECORD_MS) {
          stopRecorder();
        }
      }
    } else if (activeAnalyserRef.current) {
      // Playback phase — companion pulses with AI speech amplitude.
      setVolume(rms);
    }
    rafRef.current = requestAnimationFrame(monitorLoop);
  }, [busy, processTurn, stopRecorder]);

  const start = useCallback(async () => {
    setError('');
    stoppedRef.current = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') await ctx.resume();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      micAnalyserRef.current = analyser;
      activeAnalyserRef.current = analyser;
      dataArrRef.current = new Uint8Array(analyser.frequencyBinCount);
      voiceActiveRef.current = true;
      setVoiceActiveState(true);
      setCompanionState('idle');
      rafRef.current = requestAnimationFrame(monitorLoop);
    } catch (e) {
      setError(friendlyMicError(e));
    }
  }, [monitorLoop]);

  const stop = useCallback(() => {
    stoppedRef.current = true;
    voiceActiveRef.current = false;
    setVoiceActiveState(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    stopRecorder();
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioElRef.current) {
      try { audioElRef.current.pause(); } catch { /* no-op */ }
    }
    setCompanionState('idle');
    setVolume(0);
  }, [stopRecorder]);

  // Typed-mode (Voice Active OFF): plain text turn, no mic/TTS involved.
  const sendText = useCallback(async (text) => {
    const clean = (text || '').trim();
    if (!clean) return null;
    setBusy(true);
    setCompanionState('ai_thinking');
    try {
      const convId = await ensureConversation();
      const { data } = await ConvAPI.chat(convId, clean);
      const reply = data?.assistant?.content || '';
      setLastReplyText(reply);
      return reply;
    } catch (e) {
      setError(friendlyError(e, "I couldn't send that message. Please try again."));
      return null;
    } finally {
      setBusy(false);
      setCompanionState('idle');
    }
  }, [ensureConversation]);

  // Push-to-talk: record only while held, send on release (works with hands-free off).
  const pttRef = useRef({ rec: null, stream: null, raf: null, released: false });
  const pttStart = useCallback(async () => {
    if (voiceActiveRef.current || busy || pttRef.current.rec) return;
    setError('');
    setPttReplyText('');
    pttRef.current.released = false;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      setError(friendlyMicError(err));
      return;
    }
    const cleanup = () => {
      if (pttRef.current.raf) cancelAnimationFrame(pttRef.current.raf);
      stream.getTracks().forEach((t) => t.stop());
      pttRef.current = { rec: null, stream: null, raf: null, released: false };
      setVolume(0);
    };
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') await ctx.resume();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
        setVolume(Math.min(1, Math.sqrt(sum / buf.length) * 4));
        pttRef.current.raf = requestAnimationFrame(loop);
      };
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks = [];
      mr.ondataavailable = (e) => { if (e.data?.size > 0) chunks.push(e.data); };
      mr.onstop = () => {
        cleanup();
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        if (blob.size > 800) { pttTurnRef.current = true; processTurn(blob); }
        else setCompanionState('idle');
      };
      pttRef.current = { rec: mr, stream, raf: requestAnimationFrame(loop), released: pttRef.current.released };
      mr.start(100);
      setCompanionState('user_speaking');
      if (pttRef.current.released) mr.stop();
    } catch {
      cleanup();
      setError(friendlyMicError());
    }
  }, [busy, processTurn]);

  const clearPttReply = useCallback(() => setPttReplyText(''), []);

  const pttEnd = useCallback(() => {
    pttRef.current.released = true;
    const mr = pttRef.current.rec;
    if (mr && mr.state !== 'inactive') mr.stop();
  }, []);

  useEffect(() => () => { stop(); }, [stop]);

  return {
    companionState, volume, voiceActive, transcriptPreview, lastReplyText,
    error, busy, start, stop, sendText, pttStart, pttEnd,
    pttReplyText, clearPttReply,
  };
}

export default useVoiceMode;
