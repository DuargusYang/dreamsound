import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { useDreamSound } from '@/context/dreamsound-context';
import { useLanguage } from '@/context/i18n-context';
import { DREAM_SOUNDS } from '@/data/sounds';

export default function HomeScreen() {
  const {
    soundStates,
    toggleSound,
    stopAll,
    playlistItems,
    playlistMode,
    isPlaylistRunning,
    playlistRemainingSeconds,
    currentPlaylistSound,
    nextPlaylistSound,
    addToPlaylist,
    removeFromPlaylist,
    movePlaylistItem,
    clearPlaylist,
    setPlaylistItemDuration,
    setPlaylistMode,
    startPlaylist,
    stopPlaylist,
    skipPlaylistNext,
    skipPlaylistPrev,
  } = useDreamSound();

  const { language, setLanguage, t } = useLanguage();

  const activeCount = useMemo(
    () => Object.values(soundStates).filter((s) => s.isPlaying).length,
    [soundStates]
  );

  // per-sound duration modal
  const [timerModalIndex, setTimerModalIndex] = useState<number | null>(null);
  const [timerCustomInput, setTimerCustomInput] = useState('');
  const [timerInputError, setTimerInputError] = useState<string | null>(null);

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const openTimerModal = (index: number) => {
    setTimerCustomInput('');
    setTimerInputError(null);
    setTimerModalIndex(index);
  };

  const closeTimerModal = () => {
    setTimerInputError(null);
    setTimerModalIndex(null);
  };

  const confirmDuration = (minutes: number) => {
    if (timerModalIndex !== null) {
      setPlaylistItemDuration(timerModalIndex, minutes);
    }
    closeTimerModal();
  };

  const confirmCustomDuration = () => {
    const trimmed = timerCustomInput.trim();
    const mins = Number(trimmed);
    if (!trimmed || isNaN(mins) || !Number.isFinite(mins) || mins < 1 || mins > 480) {
      setTimerInputError(t('validationError'));
      return;
    }
    setTimerInputError(null);
    confirmDuration(Math.round(mins));
  };

  const modalSoundName =
    timerModalIndex !== null
      ? t(`sound.${playlistItems[timerModalIndex]?.soundId}`) || 'this sound'
      : 'this sound';

  return (
    <ImageBackground
      source={require('../../assets/backgroud.jpg')}
      style={styles.background}
      imageStyle={styles.backgroundImage}
      resizeMode="cover">
      <View style={styles.overlay} />

      {/* Per-sound duration modal */}
      <Modal
        visible={timerModalIndex !== null}
        transparent
        animationType="fade"
        onRequestClose={closeTimerModal}>
        <Pressable style={styles.modalBackdrop} onPress={closeTimerModal}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>{t('setDuration')}</Text>
            <Text style={styles.modalSubtitle}>
              {t('howLongPlay').replace('{name}', modalSoundName)}
            </Text>
            <View style={styles.modalPresets}>
              {[5, 10, 20, 30].map((min) => (
                <Pressable key={min} style={styles.modalPresetChip} onPress={() => confirmDuration(min)}>
                  <Text style={styles.modalPresetText}>{min}m</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.modalCustomRow}>
              <TextInput
                value={timerCustomInput}
                onChangeText={(text) => {
                  setTimerCustomInput(text);
                  if (timerInputError) setTimerInputError(null);
                }}
                keyboardType="numeric"
                placeholder="e.g. 15"
                placeholderTextColor="#8796ca"
                style={styles.modalInput}
                returnKeyType="done"
                onSubmitEditing={confirmCustomDuration}
              />
              <Text style={styles.modalInputLabel}>{t('min')}</Text>
              <Pressable onPress={confirmCustomDuration}>
                <LinearGradient colors={['#84a1ff', '#a88bff']} style={styles.modalConfirmBtn}>
                  <Text style={styles.modalConfirmText}>{t('set')}</Text>
                </LinearGradient>
              </Pressable>
            </View>
            {timerInputError !== null && (
              <Text style={styles.modalInputError}>{timerInputError}</Text>
            )}
            <Pressable onPress={closeTimerModal} style={styles.modalCancelBtn}>
              <Text style={styles.modalCancelText}>{t('cancel')}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.glowOrbOne} />
        <View style={styles.glowOrbTwo} />

        <View style={styles.titleRow}>
          <View>
            <Text style={styles.title}>DreamSound</Text>
            <Text style={styles.subtitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{t('subtitle')}</Text>
          </View>
          <Pressable
            style={styles.globeBtn}
            onPress={() => setLanguage(language === 'en' ? 'zh' : 'en')}>
            <Text style={styles.globeBtnText}>🌐</Text>
          </Pressable>
        </View>

        <BlurView intensity={35} tint="dark" style={styles.activePill}>
          <Text style={styles.activePillText}>
            {t('soundsActive').replace('{n}', String(activeCount))}
          </Text>
          <Pressable onPress={stopAll}>
            <Text style={styles.stopText}>{t('stopAll')}</Text>
          </Pressable>
        </BlurView>

        {/* ── Sound Library ── */}
        <Text style={styles.sectionTitle}>{t('soundLibrary')}</Text>
        <Animated.View style={styles.grid} layout={LinearTransition.duration(250)}>
          {DREAM_SOUNDS.map((sound) => {
            const isPlaying = soundStates[sound.id]?.isPlaying;
            return (
              <Animated.View key={sound.id} style={styles.gridItem} entering={FadeInDown.delay(70).duration(300)}>
                <Pressable style={styles.cardWrap} onPress={() => toggleSound(sound.id)}>
                  <View style={[styles.card, isPlaying && styles.cardActive]}>
                    <Text style={styles.cardIcon}>{sound.icon}</Text>
                    <Text style={styles.cardText} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.9}>
                      {t(`sound.${sound.id}`)}
                    </Text>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
        </Animated.View>

        {/* ── Queue ── */}
        <Animated.View entering={FadeInDown.delay(180).duration(350)}>
          <BlurView intensity={28} tint="dark" style={styles.queuePanel}>
            <Text style={styles.sectionTitle}>{t('queue')}</Text>

            {/* Add sounds */}
            <Text style={styles.queueSubLabel}>{t('addSounds')}</Text>
            <View style={styles.addChipRow}>
              {DREAM_SOUNDS.map((sound) => (
                <Pressable key={sound.id} style={styles.addChip} onPress={() => addToPlaylist(sound.id)}>
                  <Text style={styles.chipIcon}>{sound.icon}</Text>
                  <Text style={styles.addChipText} numberOfLines={1}>
                    {t(`sound.${sound.id}`)}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Queue list */}
            {playlistItems.length > 0 && (
              <View style={styles.queueList}>
                {playlistItems.map((item, index) => {
                  const sound = DREAM_SOUNDS.find((s) => s.id === item.soundId);
                  const isCurrentlyPlaying = isPlaylistRunning && index === Math.min(
                    playlistItems.length - 1,
                    (playlistItems.indexOf(item))
                  );
                  return (
                    <View key={`${item.soundId}-${index}`} style={styles.queueRow}>
                      <Text style={styles.rowIcon}>{sound?.icon ?? '🎵'}</Text>
                      <Text style={[styles.queueRowName, isCurrentlyPlaying && styles.queueRowNameActive]} numberOfLines={1}>
                        {t(`sound.${item.soundId}`) || (sound?.name ?? item.soundId)}
                      </Text>
                      <Pressable style={styles.timerChip} onPress={() => openTimerModal(index)}>
                        <Text style={styles.timerChipText}>⏱ {item.durationMinutes}m</Text>
                      </Pressable>
                      <Pressable onPress={() => movePlaylistItem(index, Math.max(0, index - 1))}>
                        <Text style={styles.queueBtn}>↑</Text>
                      </Pressable>
                      <Pressable onPress={() => movePlaylistItem(index, Math.min(playlistItems.length - 1, index + 1))}>
                        <Text style={styles.queueBtn}>↓</Text>
                      </Pressable>
                      <Pressable onPress={() => removeFromPlaylist(index)}>
                        <Text style={[styles.queueBtn, styles.queueBtnRemove]}>✕</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}

            {playlistItems.length === 0 && (
              <Text style={styles.queueEmpty}>{t('addSoundsHint')}</Text>
            )}

            {/* Now playing / next */}
            {(isPlaylistRunning || playlistRemainingSeconds !== null) && currentPlaylistSound && (
              <View style={styles.nowPlayingRow}>
                <Text style={styles.nowPlayingText}>
                  ▶ {t(`sound.${currentPlaylistSound.id}`)}
                  {playlistRemainingSeconds !== null ? `  •  ${formatCountdown(playlistRemainingSeconds)}` : ''}
                </Text>
                {nextPlaylistSound && (
                  <Text style={styles.nextText}>{t('nextUp')} {t(`sound.${nextPlaylistSound.id}`)}</Text>
                )}
              </View>
            )}

            {/* Controls */}
            <View style={styles.controlsRow}>
              <Pressable style={styles.controlChip} onPress={skipPlaylistPrev}>
                <Text style={styles.controlChipText}>{t('prev')}</Text>
              </Pressable>
              {isPlaylistRunning ? (
                <Pressable onPress={stopPlaylist}>
                  <LinearGradient colors={['#84a1ff', '#a88bff']} style={styles.controlMainBtn}>
                    <Text style={styles.controlMainText}>{t('stop')}</Text>
                  </LinearGradient>
                </Pressable>
              ) : (
                <Pressable onPress={startPlaylist} disabled={playlistItems.length === 0}>
                  <LinearGradient
                    colors={playlistItems.length > 0 ? ['#84a1ff', '#a88bff'] : ['#333', '#444']}
                    style={styles.controlMainBtn}>
                    <Text style={styles.controlMainText}>{t('start')}</Text>
                  </LinearGradient>
                </Pressable>
              )}
              <Pressable style={styles.controlChip} onPress={skipPlaylistNext}>
                <Text style={styles.controlChipText}>{t('next')}</Text>
              </Pressable>
            </View>

            {/* Loop / Once + Clear */}
            <View style={styles.modeRow}>
              <Pressable
                style={[styles.modeChip, playlistMode === 'loop' && styles.modeChipActive]}
                onPress={() => setPlaylistMode('loop')}>
                <Text style={styles.modeChipText}>{t('loop')}</Text>
              </Pressable>
              <Pressable
                style={[styles.modeChip, playlistMode === 'once' && styles.modeChipActive]}
                onPress={() => setPlaylistMode('once')}>
                <Text style={styles.modeChipText}>{t('once')}</Text>
              </Pressable>
              {playlistItems.length > 0 && (
                <Pressable style={styles.clearChip} onPress={clearPlaylist}>
                  <Text style={styles.clearChipText}>{t('clear')}</Text>
                </Pressable>
              )}
            </View>
          </BlurView>
        </Animated.View>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  backgroundImage: { resizeMode: 'cover' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 20, 0.35)',
  },
  container: {
    padding: 20,
    paddingBottom: 130,
    gap: 12,
  },
  glowOrbOne: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(141, 162, 255, 0.18)',
    top: -40,
    right: -50,
  },
  glowOrbTwo: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(182, 130, 255, 0.16)',
    top: 280,
    left: -50,
  },
  titleRow: {
    position: 'relative',
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: '#f2f6ff',
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 16,
    color: '#b8c4ef',
    marginBottom: 6,
  },
  globeBtn: {
    position: 'absolute',
    top: 0,
    right: 0,
    padding: 12,
  },
  globeBtnText: {
    fontSize: 22,
  },
  activePill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(130, 152, 223, 0.35)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    overflow: 'hidden',
  },
  activePillText: { color: '#d6defa', fontWeight: '600' },
  stopText: { color: '#ffc4d8', fontWeight: '700' },
  sectionTitle: {
    color: '#edf2ff',
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: { width: '48%' },
  cardWrap: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#8f9eff',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 7,
  },
  card: {
    width: '100%',
    minHeight: 108,
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    overflow: 'hidden',
  },
  cardActive: {
    borderColor: 'rgba(199, 210, 255, 0.8)',
    shadowColor: '#bdc8ff',
    shadowOpacity: 0.42,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 9,
  },
  cardIcon: { fontSize: 24 },
  cardText: {
    color: '#f5f7ff',
    fontWeight: '700',
    letterSpacing: 0.2,
    textAlign: 'center',
    width: '100%',
  },

  // ── Queue panel ────────────────────────────────────────────────────────────
  queuePanel: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(140, 164, 240, 0.28)',
    padding: 16,
    overflow: 'hidden',
    gap: 12,
    backgroundColor: 'rgba(10, 18, 45, 0.55)',
  },
  queueSubLabel: {
    color: '#c6d3ff',
    fontWeight: '600',
    fontSize: 13,
    marginTop: -4,
  },
  addChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(185, 200, 255, 0.3)',
    backgroundColor: 'rgba(80, 100, 180, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipIcon: { fontSize: 14 },
  addChipText: {
    color: '#d8e2ff',
    fontSize: 12,
    fontWeight: '600',
  },
  queueList: { gap: 6 },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(140, 164, 240, 0.22)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  rowIcon: { fontSize: 15 },
  queueRowName: {
    flex: 1,
    color: '#c8d4f8',
    fontWeight: '600',
    fontSize: 14,
  },
  queueRowNameActive: { color: '#ffffff' },
  timerChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(165, 185, 255, 0.5)',
    backgroundColor: 'rgba(80, 100, 200, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  timerChipText: { color: '#d0dcff', fontSize: 12, fontWeight: '700' },
  queueBtn: { color: '#b0bfef', fontWeight: '800', fontSize: 15, paddingHorizontal: 2 },
  queueBtnRemove: { color: '#ff9aad' },
  queueEmpty: { color: '#8899c4', fontSize: 13 },
  nowPlayingRow: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(140, 200, 160, 0.3)',
    backgroundColor: 'rgba(20, 60, 40, 0.35)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 3,
  },
  nowPlayingText: { color: '#9effce', fontWeight: '700', fontSize: 14 },
  nextText: { color: '#b0c8b8', fontSize: 12 },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  controlChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(185, 200, 255, 0.4)',
    backgroundColor: 'rgba(60, 80, 160, 0.35)',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  controlChipText: { color: '#d8e2ff', fontWeight: '700' },
  controlMainBtn: {
    borderRadius: 999,
    paddingHorizontal: 28,
    paddingVertical: 12,
    alignItems: 'center',
  },
  controlMainText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(185, 200, 255, 0.35)',
    backgroundColor: 'rgba(30, 45, 100, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  modeChipActive: { backgroundColor: 'rgba(100, 120, 255, 0.5)', borderColor: 'rgba(180, 195, 255, 0.7)' },
  modeChipText: { color: '#d8e2ff', fontWeight: '700', fontSize: 13 },
  clearChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 150, 170, 0.4)',
    backgroundColor: 'rgba(80, 20, 40, 0.35)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginLeft: 'auto',
  },
  clearChipText: { color: '#ffb3c4', fontWeight: '700', fontSize: 13 },

  // ── Duration modal ─────────────────────────────────────────────────────────
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  modalCard: {
    width: '100%',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(140, 164, 240, 0.4)',
    backgroundColor: 'rgba(14, 22, 56, 0.96)',
    padding: 22,
    gap: 14,
  },
  modalTitle: { color: '#edf2ff', fontWeight: '800', fontSize: 18 },
  modalSubtitle: { color: '#b0bfe0', fontSize: 14 },
  modalPresets: { flexDirection: 'row', gap: 10 },
  modalPresetChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(160, 180, 255, 0.45)',
    backgroundColor: 'rgba(70, 90, 190, 0.4)',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  modalPresetText: { color: '#d8e2ff', fontWeight: '700' },
  modalCustomRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  modalInput: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(138, 159, 226, 0.4)',
    color: '#edf2ff',
    backgroundColor: 'rgba(17, 28, 58, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  modalConfirmBtn: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 64,
  },
  modalConfirmText: { color: '#ffffff', fontWeight: '700' },
  modalInputLabel: {
    color: '#b0bfe0',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 4,
  },
  modalInputError: {
    color: '#ff7096',
    fontSize: 13,
    fontWeight: '500',
    marginTop: -6,
  },
  modalCancelBtn: { alignItems: 'center', paddingVertical: 4 },
  modalCancelText: { color: '#8899c4', fontWeight: '600' },
});
