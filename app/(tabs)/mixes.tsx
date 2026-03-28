import React, { useState } from 'react';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { SavedMix, useDreamSound } from '@/context/dreamsound-context';
import { useLanguage } from '@/context/i18n-context';
import { DREAM_SOUNDS } from '@/data/sounds';

function FormatMixSubtitle({ mix }: { mix: SavedMix }) {
  const { t } = useLanguage();
  const text = mix.items
    .map((item) => {
      const sound = DREAM_SOUNDS.find((s) => s.id === item.soundId);
      const name = t(`sound.${item.soundId}`) || sound?.name || item.soundId;
      return `${name} ${Math.round(item.volume * 100)}%`;
    })
    .join(' • ');
  return <Text style={styles.mixMeta}>{text}</Text>;
}

const formatCountdown = (seconds: number) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

export default function MyMixesScreen() {
  const { savedMixes, playMix, deleteMix, activeMixId, mixTimerSeconds } = useDreamSound();
  const { language, setLanguage, t } = useLanguage();

  const [timerModalMix, setTimerModalMix] = useState<SavedMix | null>(null);
  const [customTimerInput, setCustomTimerInput] = useState('');
  const [timerInputError, setTimerInputError] = useState<string | null>(null);

  const openTimerModal = (mix: SavedMix) => {
    setCustomTimerInput('');
    setTimerInputError(null);
    setTimerModalMix(mix);
  };

  const closeTimerModal = () => {
    setTimerInputError(null);
    setTimerModalMix(null);
  };

  const confirmDuration = (minutes: number | null) => {
    if (timerModalMix) {
      playMix(timerModalMix, minutes);
    }
    closeTimerModal();
  };

  const confirmCustomDuration = () => {
    const trimmed = customTimerInput.trim();
    const mins = Number(trimmed);
    if (!trimmed || isNaN(mins) || !Number.isFinite(mins) || mins < 1 || mins > 480) {
      setTimerInputError(t('validationError'));
      return;
    }
    setTimerInputError(null);
    confirmDuration(Math.round(mins));
  };

  return (
    <ImageBackground
      source={require('../../assets/backgroud.jpg')}
      style={styles.background}
      imageStyle={styles.backgroundImage}
      resizeMode="cover">
      <View style={styles.overlay} />

      {/* Play Timer Modal */}
      <Modal
        visible={timerModalMix !== null}
        transparent
        animationType="fade"
        onRequestClose={closeTimerModal}>
        <Pressable style={styles.modalBackdrop} onPress={closeTimerModal}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>{t('howLongMix')}</Text>
            <View style={styles.modalPresets}>
              {[15, 30, 45, 60].map((min) => (
                <TouchableOpacity
                  key={min}
                  style={styles.modalPresetChip}
                  onPress={() => confirmDuration(min)}
                  activeOpacity={0.75}>
                  <Text style={styles.modalPresetText}>{min}m</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalCustomRow}>
              <TextInput
                value={customTimerInput}
                onChangeText={(text) => {
                  setCustomTimerInput(text);
                  if (timerInputError) setTimerInputError(null);
                }}
                keyboardType="numeric"
                placeholder="e.g. 20"
                placeholderTextColor="#8796ca"
                style={styles.modalInput}
                returnKeyType="done"
                onSubmitEditing={confirmCustomDuration}
              />
              <Text style={styles.modalInputLabel}>{t('min')}</Text>
              <TouchableOpacity onPress={confirmCustomDuration} activeOpacity={0.75}>
                <LinearGradient colors={['#84a1ff', '#a88bff']} style={styles.modalConfirmBtn}>
                  <Text style={styles.modalConfirmText}>{t('set')}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
            {timerInputError !== null && (
              <Text style={styles.modalInputError}>{timerInputError}</Text>
            )}
            <TouchableOpacity
              onPress={() => confirmDuration(null)}
              style={styles.noTimerBtn}
              activeOpacity={0.75}>
              <Text style={styles.noTimerText}>{t('noTimer')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={closeTimerModal} style={styles.modalCancelBtn} activeOpacity={0.75}>
              <Text style={styles.modalCancelText}>{t('cancel')}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.title}>{t('myMixes')}</Text>
            <Text style={styles.subtitle}>{t('myMixesSubtitle')}</Text>
          </View>
          <Pressable
            style={styles.globeBtn}
            onPress={() => setLanguage(language === 'en' ? 'zh' : 'en')}>
            <Text style={styles.globeBtnText}>🌐</Text>
          </Pressable>
        </View>

        {!savedMixes.length ? (
          <BlurView intensity={35} tint="dark" style={styles.empty}>
            <Text style={styles.emptyText}>{t('noMixesYet')}</Text>
          </BlurView>
        ) : (
          <View style={styles.list}>
            {savedMixes.map((mix, index) => {
              const isActive = activeMixId === mix.id;
              return (
                <Animated.View key={mix.id} entering={FadeInDown.delay(40 * index).duration(340)}>
                  <BlurView
                    intensity={35}
                    tint="dark"
                    style={[styles.mixCard, isActive && styles.mixCardActive]}>
                    {isActive && (
                      <View style={styles.playingBadge}>
                        <Text style={styles.playingBadgeText}>{t('nowPlayingBadge')}</Text>
                        {mixTimerSeconds !== null && (
                          <Text style={styles.timerText}>
                            {t('stopsIn').replace('{time}', formatCountdown(mixTimerSeconds))}
                          </Text>
                        )}
                      </View>
                    )}
                    <Text style={styles.mixName}>{mix.name}</Text>
                    <FormatMixSubtitle mix={mix} />
                    <View style={styles.actions}>
                      <Pressable onPress={() => openTimerModal(mix)}>
                        <LinearGradient colors={['#84a1ff', '#a88bff']} style={styles.playBtn}>
                          <Text style={styles.playText}>{t('playMix')}</Text>
                        </LinearGradient>
                      </Pressable>
                      <Pressable style={styles.deleteBtn} onPress={() => deleteMix(mix.id)}>
                        <Text style={styles.deleteText}>{t('delete')}</Text>
                      </Pressable>
                    </View>
                  </BlurView>
                </Animated.View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  backgroundImage: {
    resizeMode: 'cover',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 20, 0.35)',
  },
  container: {
    padding: 20,
    paddingBottom: 130,
    gap: 10,
  },
  titleRow: {
    position: 'relative',
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#f2f6ff',
    letterSpacing: 0.4,
  },
  subtitle: {
    color: '#b8c4ef',
    marginBottom: 10,
    fontSize: 15,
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
  empty: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(140, 164, 240, 0.28)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
    overflow: 'hidden',
  },
  emptyText: {
    color: '#b7c4ec',
  },
  list: {
    gap: 12,
  },
  mixCard: {
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(140, 164, 240, 0.28)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    gap: 8,
    overflow: 'hidden',
  },
  mixCardActive: {
    borderColor: 'rgba(140, 200, 160, 0.55)',
  },
  playingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(140, 200, 160, 0.5)',
    backgroundColor: 'rgba(20, 60, 40, 0.4)',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  playingBadgeText: {
    color: '#9effce',
    fontWeight: '700',
    fontSize: 13,
  },
  timerText: {
    color: '#b0c8b8',
    fontSize: 12,
    fontWeight: '600',
  },
  mixName: {
    color: '#edf2ff',
    fontSize: 18,
    fontWeight: '700',
  },
  mixMeta: {
    color: '#b5c3ec',
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  playBtn: {
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  playText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  deleteBtn: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(202, 214, 255, 0.55)',
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(18, 30, 68, 0.62)',
  },
  deleteText: {
    color: '#dce5ff',
    fontWeight: '700',
  },

  // ── Timer modal ────────────────────────────────────────────────────────────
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
  modalTitle: { color: '#edf2ff', fontWeight: '800', fontSize: 17 },
  modalPresets: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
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
  modalInputLabel: {
    color: '#b0bfe0',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 4,
  },
  modalConfirmBtn: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 64,
  },
  modalConfirmText: { color: '#ffffff', fontWeight: '700' },
  modalInputError: {
    color: '#ff7096',
    fontSize: 13,
    fontWeight: '500',
    marginTop: -6,
  },
  noTimerBtn: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(185, 200, 255, 0.35)',
    backgroundColor: 'rgba(30, 45, 100, 0.4)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    alignSelf: 'flex-start',
  },
  noTimerText: { color: '#d8e2ff', fontWeight: '700', fontSize: 14 },
  modalCancelBtn: { alignItems: 'center', paddingVertical: 4 },
  modalCancelText: { color: '#8899c4', fontWeight: '600' },
});
