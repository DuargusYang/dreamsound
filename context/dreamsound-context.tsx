import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { DREAM_SOUNDS, DreamSound } from '@/data/sounds';

type MixItem = {
  soundId: string;
  volume: number;
};

export type SavedMix = {
  id: string;
  name: string;
  createdAt: string;
  items: MixItem[];
};

// React state only holds UI-relevant data — NO Audio.Sound object here.
// Sound objects live in a ref to avoid stale-closure / race-condition bugs.
type SoundState = {
  isPlaying: boolean;
  volume: number;
};

type PlaylistMode = 'once' | 'loop';

export type PlaylistItem = {
  soundId: string;
  durationMinutes: number;
};

type DreamSoundContextType = {
  soundStates: Record<string, SoundState>;
  savedMixes: SavedMix[];
  toggleSound: (soundId: string) => Promise<void>;
  setVolume: (soundId: string, volume: number) => Promise<void>;
  stopAll: () => Promise<void>;
  saveCurrentMix: (name: string) => Promise<boolean>;
  activeMixId: string | null;
  mixTimerSeconds: number | null;
  playMix: (mix: SavedMix, durationMinutes?: number | null) => Promise<void>;
  deleteMix: (mixId: string) => Promise<void>;
  playlistItems: PlaylistItem[];
  playlistMode: PlaylistMode;
  isPlaylistRunning: boolean;
  currentPlaylistIndex: number;
  playlistRemainingSeconds: number | null;
  currentPlaylistSound: DreamSound | null;
  nextPlaylistSound: DreamSound | null;
  addToPlaylist: (soundId: string) => void;
  removeFromPlaylist: (index: number) => Promise<void>;
  movePlaylistItem: (fromIndex: number, toIndex: number) => void;
  clearPlaylist: () => Promise<void>;
  setPlaylistItemDuration: (index: number, minutes: number) => void;
  setPlaylistMode: (mode: PlaylistMode) => void;
  startPlaylist: () => Promise<void>;
  stopPlaylist: () => void;
  skipPlaylistNext: () => Promise<void>;
  skipPlaylistPrev: () => Promise<void>;
};

const STORAGE_KEY = 'dreamsound.saved_mixes';
const DEFAULT_DURATION_MINUTES = 10;
const DEFAULT_VOLUME = 0.8;

const DreamSoundContext = createContext<DreamSoundContextType | undefined>(undefined);

function buildInitialSoundStates(): Record<string, SoundState> {
  return DREAM_SOUNDS.reduce<Record<string, SoundState>>((acc, sound) => {
    acc[sound.id] = { isPlaying: false, volume: DEFAULT_VOLUME };
    return acc;
  }, {});
}

export function DreamSoundProvider({ children }: { children: React.ReactNode }) {
  const [soundStates, setSoundStates] = useState<Record<string, SoundState>>(buildInitialSoundStates);
  const [savedMixes, setSavedMixes] = useState<SavedMix[]>([]);
  const [playlistItems, setPlaylistItems] = useState<PlaylistItem[]>([]);
  const [playlistMode, setPlaylistMode] = useState<PlaylistMode>('loop');
  const [isPlaylistRunning, setIsPlaylistRunning] = useState(false);
  const [currentPlaylistIndex, setCurrentPlaylistIndex] = useState(0);
  const [playlistRemainingSeconds, setPlaylistRemainingSeconds] = useState<number | null>(null);
  const [activeMixId, setActiveMixId] = useState<string | null>(null);
  const [mixTimerSeconds, setMixTimerSeconds] = useState<number | null>(null);

  // Sound objects live outside React state so callbacks always see the latest value
  // without stale-closure issues.
  const soundObjectsRef = useRef<Record<string, Audio.Sound | null>>({});
  // Prevents two concurrent createAsync calls for the same soundId.
  const soundLoadingRef = useRef<Record<string, boolean>>({});
  // Mirror of soundStates for use inside closures without capturing stale state.
  const soundStatesRef = useRef(soundStates);
  useEffect(() => {
    soundStatesRef.current = soundStates;
  }, [soundStates]);

  useEffect(() => {
    Audio.setAudioModeAsync({
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    }).catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as SavedMix[];
        setSavedMixes(Array.isArray(parsed) ? parsed : []);
      })
      .catch(() => {});
  }, []);

  // Unload everything on unmount. Reads from ref, not stale state.
  useEffect(() => {
    return () => {
      Object.values(soundObjectsRef.current).forEach((s) => {
        s?.unloadAsync().catch(() => {});
      });
    };
  }, []);

  const persistMixes = useCallback(async (mixes: SavedMix[]) => {
    setSavedMixes(mixes);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(mixes));
  }, []);

  // ── Core audio helpers ────────────────────────────────────────────────────

  /**
   * Returns a fully-loaded Audio.Sound for the given id.
   * • If a load is already in progress for this id, returns null (caller should bail out).
   * • If the cached object is stale/unloaded, unloads it and recreates.
   * • Wraps all Audio API calls in try/catch.
   */
  const getSoundObject = useCallback(async (soundId: string): Promise<Audio.Sound | null> => {
    // Bail out if a concurrent load is already running for this sound.
    if (soundLoadingRef.current[soundId]) return null;

    const existing = soundObjectsRef.current[soundId];
    if (existing) {
      try {
        const status = await existing.getStatusAsync();
        if (status.isLoaded) return existing;
      } catch {}
      // Object exists but is not loaded — discard it.
      try {
        await existing.unloadAsync();
      } catch {}
      soundObjectsRef.current[soundId] = null;
    }

    const info = DREAM_SOUNDS.find((s) => s.id === soundId);
    if (!info) return null;

    soundLoadingRef.current[soundId] = true;
    try {
      const volume = soundStatesRef.current[soundId]?.volume ?? DEFAULT_VOLUME;
      const { sound } = await Audio.Sound.createAsync(info.source, {
        isLooping: true,
        shouldPlay: false,
        volume,
      });
      soundObjectsRef.current[soundId] = sound;
      return sound;
    } catch (e) {
      console.warn('[DreamSound] getSoundObject failed for', soundId, e);
      return null;
    } finally {
      soundLoadingRef.current[soundId] = false;
    }
  }, []);

  /** Stops a sound only if it is confirmed loaded. Swallows errors. */
  const safeStop = useCallback(async (sound: Audio.Sound): Promise<void> => {
    try {
      const status = await sound.getStatusAsync();
      if (status.isLoaded) await sound.stopAsync();
    } catch {}
  }, []);

  /** Pauses a sound only if it is confirmed loaded. Swallows errors. */
  const safePause = useCallback(async (sound: Audio.Sound): Promise<void> => {
    try {
      const status = await sound.getStatusAsync();
      if (status.isLoaded) await sound.pauseAsync();
    } catch {}
  }, []);

  // ── Public audio actions ──────────────────────────────────────────────────

  const toggleSound = useCallback(
    async (soundId: string) => {
      setIsPlaylistRunning(false);
      setPlaylistRemainingSeconds(null);

      const state = soundStatesRef.current[soundId];
      if (!state) return;

      if (state.isPlaying) {
        const existing = soundObjectsRef.current[soundId];
        if (existing) await safeStop(existing);
        setSoundStates((prev) => ({
          ...prev,
          [soundId]: { ...prev[soundId], isPlaying: false },
        }));
        return;
      }

      const player = await getSoundObject(soundId);
      if (!player) return;

      try {
        const status = await player.getStatusAsync();
        if (!status.isLoaded) return;
        await player.setVolumeAsync(soundStatesRef.current[soundId]?.volume ?? DEFAULT_VOLUME);
        await player.setIsLoopingAsync(true);
        await player.playAsync();
        setSoundStates((prev) => ({
          ...prev,
          [soundId]: { ...prev[soundId], isPlaying: true },
        }));
      } catch (e) {
        console.warn('[DreamSound] toggleSound play failed', soundId, e);
      }
    },
    [getSoundObject, safeStop]
  );

  const setVolume = useCallback(async (soundId: string, volume: number) => {
    const clamped = Math.max(0, Math.min(volume, 1));
    setSoundStates((prev) => ({
      ...prev,
      [soundId]: { ...prev[soundId], volume: clamped },
    }));
    const sound = soundObjectsRef.current[soundId];
    if (!sound) return;
    try {
      const status = await sound.getStatusAsync();
      if (status.isLoaded) await sound.setVolumeAsync(clamped);
    } catch {}
  }, []);

  const stopAll = useCallback(async () => {
    setIsPlaylistRunning(false);
    setPlaylistRemainingSeconds(null);
    setActiveMixId(null);
    setMixTimerSeconds(null);

    await Promise.all(
      Object.entries(soundObjectsRef.current).map(async ([, sound]) => {
        if (sound) await safeStop(sound);
      })
    );

    setSoundStates((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((id) => {
        updated[id] = { ...updated[id], isPlaying: false };
      });
      return updated;
    });
  }, [safeStop]);

  /** Stops all other sounds then plays the target. Used by playlist. */
  const playOnlySound = useCallback(
    async (soundId: string) => {
      // Stop all others first
      await Promise.all(
        Object.entries(soundObjectsRef.current).map(async ([id, sound]) => {
          if (id !== soundId && sound) await safeStop(sound);
        })
      );

      const player = await getSoundObject(soundId);
      if (!player) return;

      try {
        const status = await player.getStatusAsync();
        if (!status.isLoaded) return;
        await player.setVolumeAsync(soundStatesRef.current[soundId]?.volume ?? DEFAULT_VOLUME);
        await player.setIsLoopingAsync(true);
        await player.playAsync();

        setSoundStates((prev) => {
          const next = { ...prev };
          Object.keys(next).forEach((id) => {
            next[id] = { ...next[id], isPlaying: id === soundId };
          });
          return next;
        });
      } catch (e) {
        console.warn('[DreamSound] playOnlySound failed', soundId, e);
      }
    },
    [getSoundObject, safeStop]
  );

  // ── Playlist / Queue ──────────────────────────────────────────────────────

  const addToPlaylist = useCallback((soundId: string) => {
    setPlaylistItems((prev) => [...prev, { soundId, durationMinutes: DEFAULT_DURATION_MINUTES }]);
  }, []);

  const removeFromPlaylist = useCallback(
    async (index: number) => {
      const items = playlistItems;
      if (index < 0 || index >= items.length) return;

      const remaining = items.filter((_, i) => i !== index);
      const isRemovingCurrentlyPlaying = isPlaylistRunning && index === currentPlaylistIndex;

      if (isRemovingCurrentlyPlaying) {
        // Stop the sound that is being removed
        const removedSoundId = items[index].soundId;
        const removedSound = soundObjectsRef.current[removedSoundId];
        if (removedSound) await safeStop(removedSound);
        setSoundStates((prev) => ({
          ...prev,
          [removedSoundId]: { ...prev[removedSoundId], isPlaying: false },
        }));

        if (remaining.length === 0) {
          // Nothing left — stop the queue entirely
          setIsPlaylistRunning(false);
          setPlaylistRemainingSeconds(null);
          setPlaylistItems([]);
          setCurrentPlaylistIndex(0);
        } else {
          // Start playing the next sound (or wrap to first)
          const nextIndex = index < remaining.length ? index : 0;
          const { soundId, durationMinutes } = remaining[nextIndex];
          setPlaylistItems(remaining);
          setCurrentPlaylistIndex(nextIndex);
          await playOnlySound(soundId);
          setPlaylistRemainingSeconds(durationMinutes * 60);
        }
      } else {
        // Not the currently playing item — just remove and adjust index if needed
        setPlaylistItems(remaining);
        if (index < currentPlaylistIndex) {
          setCurrentPlaylistIndex((prev) => Math.max(0, prev - 1));
        }
      }
    },
    [currentPlaylistIndex, isPlaylistRunning, playlistItems, playOnlySound, safeStop]
  );

  const movePlaylistItem = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex === toIndex
      )
        return;

      setPlaylistItems((prev) => {
        if (fromIndex >= prev.length || toIndex >= prev.length) return prev;
        const next = [...prev];
        const [item] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, item);
        return next;
      });

      // Keep currentPlaylistIndex pointing at the same sound after the reorder.
      setCurrentPlaylistIndex((prevIndex) => {
        if (fromIndex === prevIndex) {
          // The playing item itself was moved — follow it to its new position.
          return toIndex;
        }
        // An item moved from above the playing item to below it (or vice versa).
        if (fromIndex < prevIndex && toIndex >= prevIndex) {
          // Item shifted up over the playing item → playing item shifts down by 1.
          return prevIndex - 1;
        }
        if (fromIndex > prevIndex && toIndex <= prevIndex) {
          // Item shifted down over the playing item → playing item shifts up by 1.
          return prevIndex + 1;
        }
        return prevIndex;
      });
    },
    []
  );

  const clearPlaylist = useCallback(async () => {
    setIsPlaylistRunning(false);
    setPlaylistRemainingSeconds(null);

    await Promise.all(
      Object.entries(soundObjectsRef.current).map(async ([, sound]) => {
        if (sound) await safeStop(sound);
      })
    );

    setSoundStates((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((id) => {
        updated[id] = { ...updated[id], isPlaying: false };
      });
      return updated;
    });

    setPlaylistItems([]);
    setCurrentPlaylistIndex(0);
  }, [safeStop]);

  const setPlaylistItemDuration = useCallback((index: number, minutes: number) => {
    const clamped = Math.max(1, Math.round(minutes));
    setPlaylistItems((prev) => {
      if (index < 0 || index >= prev.length) return prev;
      const next = [...prev];
      next[index] = { ...next[index], durationMinutes: clamped };
      return next;
    });
  }, []);

  const startPlaylist = useCallback(
    async (items: PlaylistItem[], startIndex: number, currentRemainingSeconds: number | null) => {
      if (!items.length) return;
      const idx = Math.min(startIndex, items.length - 1);
      const { soundId, durationMinutes } = items[idx];

      const isResuming = currentRemainingSeconds !== null;

      if (isResuming) {
        // Resume the paused sound — stop all others but keep the current one's position
        await Promise.all(
          Object.entries(soundObjectsRef.current).map(async ([id, sound]) => {
            if (id !== soundId && sound) await safeStop(sound);
          })
        );

        // getSoundObject returns the existing loaded (paused) object if still loaded
        const player = await getSoundObject(soundId);
        if (!player) return;

        try {
          const status = await player.getStatusAsync();
          if (!status.isLoaded) return;
          await player.setVolumeAsync(soundStatesRef.current[soundId]?.volume ?? DEFAULT_VOLUME);
          await player.setIsLoopingAsync(true);
          await player.playAsync(); // resumes from paused position

          setSoundStates((prev) => {
            const next = { ...prev };
            Object.keys(next).forEach((id) => {
              next[id] = { ...next[id], isPlaying: id === soundId };
            });
            return next;
          });
        } catch (e) {
          console.warn('[DreamSound] startPlaylist resume failed', soundId, e);
          return;
        }

        setIsPlaylistRunning(true);
        // playlistRemainingSeconds is intentionally left untouched — countdown resumes from saved value
      } else {
        // Fresh start from the beginning
        setCurrentPlaylistIndex(idx);
        await playOnlySound(soundId);
        setIsPlaylistRunning(true);
        setPlaylistRemainingSeconds(durationMinutes * 60);
      }
    },
    [getSoundObject, playOnlySound, safeStop]
  );

  const stopPlaylist = useCallback(
    async (soundId?: string) => {
      setIsPlaylistRunning(false);
      // Intentionally do NOT clear playlistRemainingSeconds here —
      // we preserve the position so Start can resume from the same point.

      const id = soundId;
      if (!id) return;

      const sound = soundObjectsRef.current[id];
      if (sound) await safePause(sound); // pause, not stop — preserves playback position

      setSoundStates((prev) => ({
        ...prev,
        [id]: { ...prev[id], isPlaying: false },
      }));
    },
    [safePause]
  );

  const skipPlaylistNext = useCallback(
    async (items: PlaylistItem[], currentIndex: number) => {
      if (!items.length) return;
      const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
      setCurrentPlaylistIndex(nextIndex);
      const { soundId, durationMinutes } = items[nextIndex];
      await playOnlySound(soundId);
      setPlaylistRemainingSeconds(durationMinutes * 60);
    },
    [playOnlySound]
  );

  const skipPlaylistPrev = useCallback(
    async (items: PlaylistItem[], currentIndex: number) => {
      if (!items.length) return;
      const prevIndex = currentIndex > 0 ? currentIndex - 1 : 0;
      setCurrentPlaylistIndex(prevIndex);
      const { soundId, durationMinutes } = items[prevIndex];
      await playOnlySound(soundId);
      setPlaylistRemainingSeconds(durationMinutes * 60);
    },
    [playOnlySound]
  );

  // Stable wrappers that capture current playlist state at call time
  const startPlaylistCurrent = useCallback(
    () => startPlaylist(playlistItems, currentPlaylistIndex, playlistRemainingSeconds),
    [startPlaylist, playlistItems, currentPlaylistIndex, playlistRemainingSeconds]
  );

  const stopPlaylistCurrent = useCallback(() => {
    const currentSoundId = playlistItems[currentPlaylistIndex]?.soundId;
    stopPlaylist(currentSoundId);
  }, [stopPlaylist, playlistItems, currentPlaylistIndex]);

  const skipPlaylistNextCurrent = useCallback(
    () => skipPlaylistNext(playlistItems, currentPlaylistIndex),
    [skipPlaylistNext, playlistItems, currentPlaylistIndex]
  );

  const skipPlaylistPrevCurrent = useCallback(
    () => skipPlaylistPrev(playlistItems, currentPlaylistIndex),
    [skipPlaylistPrev, playlistItems, currentPlaylistIndex]
  );

  // Countdown tick
  useEffect(() => {
    if (!isPlaylistRunning || !playlistItems.length) return;
    const id = setInterval(() => {
      setPlaylistRemainingSeconds((prev) => {
        if (prev === null) return (playlistItems[currentPlaylistIndex]?.durationMinutes ?? 1) * 60;
        if (prev > 1) return prev - 1;
        return 0;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [currentPlaylistIndex, isPlaylistRunning, playlistItems]);

  // Auto-advance when countdown hits 0
  useEffect(() => {
    if (!isPlaylistRunning || playlistRemainingSeconds !== 0 || !playlistItems.length) return;
    const run = async () => {
      const { soundId, durationMinutes } = playlistItems[currentPlaylistIndex];
      if (playlistMode === 'loop') {
        // Loop mode: restart the same sound
        await playOnlySound(soundId);
        setPlaylistRemainingSeconds(durationMinutes * 60);
      } else {
        // Once mode: advance to next, wrapping around to first when last finishes
        const nextIndex =
          currentPlaylistIndex < playlistItems.length - 1 ? currentPlaylistIndex + 1 : 0;
        setCurrentPlaylistIndex(nextIndex);
        const next = playlistItems[nextIndex];
        await playOnlySound(next.soundId);
        setPlaylistRemainingSeconds(next.durationMinutes * 60);
      }
    };
    run();
  }, [
    currentPlaylistIndex,
    isPlaylistRunning,
    playlistItems,
    playlistMode,
    playlistRemainingSeconds,
    playOnlySound,
  ]);

  // Mix timer countdown tick — one interval per mix start (deps on activeMixId, not per-second)
  useEffect(() => {
    if (mixTimerSeconds === null) return;
    const id = setInterval(() => {
      setMixTimerSeconds((prev) => {
        if (prev === null) return null;
        if (prev > 1) return prev - 1;
        return 0;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeMixId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-stop all sounds when mix timer hits 0
  useEffect(() => {
    if (mixTimerSeconds !== 0) return;
    stopAll();
  }, [mixTimerSeconds, stopAll]);

  // ── Mix actions ───────────────────────────────────────────────────────────

  const saveCurrentMix = useCallback(
    async (name: string) => {
      const trimmedName = name.trim();
      if (!trimmedName) return false;

      const items: MixItem[] = Object.entries(soundStatesRef.current)
        .filter(([, state]) => state.isPlaying)
        .map(([soundId, state]) => ({ soundId, volume: state.volume }));

      if (!items.length) return false;

      const mix: SavedMix = {
        id: `${Date.now()}`,
        name: trimmedName,
        createdAt: new Date().toISOString(),
        items,
      };
      await persistMixes([mix, ...savedMixes]);
      return true;
    },
    [persistMixes, savedMixes]
  );

  const playMix = useCallback(
    async (mix: SavedMix, durationMinutes?: number | null) => {
      await stopAll(); // clears activeMixId + mixTimerSeconds
      for (const item of mix.items) {
        await setVolume(item.soundId, item.volume);
        const state = soundStatesRef.current[item.soundId];
        if (!state?.isPlaying) await toggleSound(item.soundId);
      }
      setActiveMixId(mix.id);
      setMixTimerSeconds(durationMinutes != null ? durationMinutes * 60 : null);
    },
    [setVolume, stopAll, toggleSound]
  );

  const deleteMix = useCallback(
    async (mixId: string) => {
      const mix = savedMixes.find((m) => m.id === mixId);
      if (mix) {
        if (mix.id === activeMixId) {
          setActiveMixId(null);
          setMixTimerSeconds(null);
        }
        const soundIdsInMix = mix.items.map((i) => i.soundId);
        const anyPlaying = soundIdsInMix.some(
          (id) => soundStatesRef.current[id]?.isPlaying
        );
        if (anyPlaying) {
          await Promise.all(
            soundIdsInMix.map(async (id) => {
              const sound = soundObjectsRef.current[id];
              if (sound) await safeStop(sound);
            })
          );
          setSoundStates((prev) => {
            const updated = { ...prev };
            soundIdsInMix.forEach((id) => {
              if (updated[id]) updated[id] = { ...updated[id], isPlaying: false };
            });
            return updated;
          });
        }
      }
      const next = savedMixes.filter((m) => m.id !== mixId);
      await persistMixes(next);
    },
    [activeMixId, persistMixes, safeStop, savedMixes]
  );

  // ── Derived ───────────────────────────────────────────────────────────────

  const currentPlaylistSound = useMemo(() => {
    const item = playlistItems[currentPlaylistIndex];
    if (!item) return null;
    return DREAM_SOUNDS.find((s) => s.id === item.soundId) ?? null;
  }, [currentPlaylistIndex, playlistItems]);

  const nextPlaylistSound = useMemo(() => {
    if (!playlistItems.length) return null;
    if (currentPlaylistIndex >= playlistItems.length - 1) {
      // Last item in the queue — next depends on mode:
      // loop: same sound repeats; once: wraps around to first
      const nextSoundId =
        playlistMode === 'loop'
          ? playlistItems[currentPlaylistIndex].soundId
          : playlistItems[0].soundId;
      return DREAM_SOUNDS.find((s) => s.id === nextSoundId) ?? null;
    }
    return (
      DREAM_SOUNDS.find((s) => s.id === playlistItems[currentPlaylistIndex + 1].soundId) ?? null
    );
  }, [currentPlaylistIndex, playlistItems, playlistMode]);

  const value = useMemo(
    () => ({
      soundStates,
      savedMixes,
      toggleSound,
      setVolume,
      stopAll,
      saveCurrentMix,
      activeMixId,
      mixTimerSeconds,
      playMix,
      deleteMix,
      playlistItems,
      playlistMode,
      isPlaylistRunning,
      currentPlaylistIndex,
      playlistRemainingSeconds,
      currentPlaylistSound,
      nextPlaylistSound,
      addToPlaylist,
      removeFromPlaylist,
      movePlaylistItem,
      clearPlaylist,
      setPlaylistItemDuration,
      setPlaylistMode,
      startPlaylist: startPlaylistCurrent,
      stopPlaylist: stopPlaylistCurrent,
      skipPlaylistNext: skipPlaylistNextCurrent,
      skipPlaylistPrev: skipPlaylistPrevCurrent,
    }),
    [
      soundStates,
      savedMixes,
      toggleSound,
      setVolume,
      stopAll,
      saveCurrentMix,
      activeMixId,
      mixTimerSeconds,
      playMix,
      deleteMix,
      playlistItems,
      playlistMode,
      isPlaylistRunning,
      currentPlaylistIndex,
      playlistRemainingSeconds,
      currentPlaylistSound,
      nextPlaylistSound,
      addToPlaylist,
      removeFromPlaylist,
      movePlaylistItem,
      clearPlaylist,
      setPlaylistItemDuration,
      setPlaylistMode,
      startPlaylistCurrent,
      stopPlaylistCurrent,
      skipPlaylistNextCurrent,
      skipPlaylistPrevCurrent,
    ]
  );

  return <DreamSoundContext.Provider value={value}>{children}</DreamSoundContext.Provider>;
}

export function useDreamSound() {
  const context = useContext(DreamSoundContext);
  if (!context) {
    throw new Error('useDreamSound must be used within DreamSoundProvider');
  }
  return context;
}
