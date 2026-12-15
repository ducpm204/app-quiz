import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { DialogueLine } from '@/services/api';
import type { MessageKey } from '@/i18n';
import { isOwnTurn, shouldAutoAdvance, type PracticeMode } from './practice';
import { usePreferences } from '@/store/preferences';

export function usePracticeAudio({
  lines,
  index,
  mode,
  speakerId,
  onNext,
}: {
  lines: DialogueLine[];
  index: number;
  mode: PracticeMode;
  speakerId: number | null;
  onNext: () => void;
}) {
  const { preferences } = usePreferences();
  const player = useAudioPlayer(null, { updateInterval: 150 });
  const status = useAudioPlayerStatus(player);
  const ownPlayer = useAudioPlayer(null);
  const ownStatus = useAudioPlayerStatus(ownPlayer);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recording = useAudioRecorderState(recorder);
  const [error, setError] = useState<MessageKey | null>(null);
  const [intent, setIntent] = useState(false);
  const [speedOverride, setSpeedOverride] = useState({
    preference: preferences.speed,
    value: preferences.speed,
  });
  const speed = speedOverride.preference === preferences.speed ? speedOverride.value : preferences.speed;
  const setSpeed = (value: number) => setSpeedOverride({ preference: preferences.speed, value });
  const [loop, setLoop] = useState(false);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  const operation = useRef(0);
  const source = useRef<string | null>(null);
  const next = useRef(onNext);
  useEffect(() => {
    next.current = onNext;
  }, [onNext]);
  const line = lines[index];
  const ownTurn = isOwnTurn(mode, speakerId, line);
  const stop = useCallback(() => {
    operation.current++;
    setIntent(false);
    player.pause();
    ownPlayer.pause();
    if (recorder.isRecording) void recorder.stop().catch(() => {});
  }, [player, ownPlayer, recorder]);
  useFocusEffect(
    useCallback(() => {
      mounted.current = true;
      const subscription = AppState.addEventListener('change', (state) => {
        if (state !== 'active') stop();
      });
      return () => {
        mounted.current = false;
        stop();
        subscription.remove();
      };
    }, [stop]),
  );
  useEffect(() => {
    player.pause();
    ownPlayer.pause();
    if (ownTurn || !line?.audio_url) {
      source.current = null;
      return;
    }
    source.current = line.audio_url;
    player.replace({ uri: line.audio_url });
    if (intent) player.play();
    // Playback intent is preserved across consecutive lines, not used to reload the source.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line?.id, line?.audio_url, ownTurn, player, ownPlayer]);
  useEffect(() => {
    player.setPlaybackRate(speed);
  }, [player, speed, status.isLoaded]);
  useEffect(() => {
    // Expo Audio exposes loop as an imperative SharedObject property.
    // eslint-disable-next-line react-hooks/immutability
    player.loop = loop;
  }, [player, loop, line?.id]);
  useEffect(() => {
    const subscription = player.addListener('playbackStatusUpdate', (event) => {
      if (event.error) {
        setError('dialogue.audioError');
        setIntent(false);
        return;
      }
      if (!event.didJustFinish || !intent) return;
      if (shouldAutoAdvance(mode, loop)) {
        setRecordingUri(null);
        if (isOwnTurn(mode, speakerId, lines[index + 1]) || !lines[index + 1]?.audio_url) setIntent(false);
        next.current();
      } else setIntent(false);
    });
    return () => subscription.remove();
  }, [player, intent, mode, loop, speakerId, lines, index]);
  useEffect(() => {
    if (!intent || status.playing || ownTurn) return;
    const timeout = setTimeout(() => {
      player.pause();
      setIntent(false);
      setError('dialogue.audioError');
    }, 15000);
    return () => clearTimeout(timeout);
  }, [intent, status.playing, ownTurn, line?.id, player]);
  async function play() {
    if (!line?.audio_url || busy || recording.isRecording) return;
    if (status.playing || intent) {
      setIntent(false);
      player.pause();
      return;
    }
    ownPlayer.pause();
    setError(null);
    const current = ++operation.current;
    try {
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      if (!mounted.current || current !== operation.current) return;
      if (source.current !== line.audio_url || status.error) {
        player.replace({ uri: line.audio_url });
        source.current = line.audio_url;
      }
      if (status.duration > 0 && status.currentTime >= status.duration - 0.05) await player.seekTo(0);
      if (!mounted.current || current !== operation.current) return;
      player.setPlaybackRate(speed);
      // Expo Audio's native SharedObject is controlled imperatively.
      // eslint-disable-next-line react-hooks/immutability
      player.loop = loop;
      player.play();
      setIntent(true);
    } catch {
      setError('dialogue.audioError');
      setIntent(false);
    }
  }
  async function record() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const current = ++operation.current;
    try {
      player.pause();
      ownPlayer.pause();
      setIntent(false);
      if (recorder.isRecording) {
        await recorder.stop();
        if (mounted.current && current === operation.current) setRecordingUri(recorder.uri);
        await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      } else {
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!mounted.current || current !== operation.current) return;
        if (!permission.granted) {
          setError('dialogue.permission');
          return;
        }
        await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
        await recorder.prepareToRecordAsync();
        if (!mounted.current || current !== operation.current) {
          await recorder.stop();
          return;
        }
        setRecordingUri(null);
        recorder.record();
      }
    } catch {
      if (mounted.current) setError('dialogue.recordError');
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  async function playRecording() {
    if (!recordingUri) return;
    player.pause();
    setIntent(false);
    setError(null);
    if (ownStatus.playing) {
      ownPlayer.pause();
      return;
    }
    const current = ++operation.current;
    try {
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      if (!mounted.current || current !== operation.current) return;
      ownPlayer.replace({ uri: recordingUri });
      ownPlayer.play();
    } catch {
      setError('dialogue.audioError');
    }
  }
  const reset = () => {
    stop();
    setRecordingUri(null);
    setError(null);
  };
  return {
    status,
    playing: status.playing || (intent && !ownTurn && !!line?.audio_url),
    buffering: intent && !status.playing && !ownTurn && !!line?.audio_url,
    speed,
    setSpeed,
    loop,
    setLoop,
    stop,
    reset,
    play,
    record,
    recording,
    recordingUri,
    playRecording,
    ownPlaying: ownStatus.playing,
    error: ownStatus.error ? ('dialogue.audioError' as const) : error,
    busy,
    continueSequence: () => {
      setRecordingUri(null);
      setError(null);
      setIntent(true);
    },
  };
}
