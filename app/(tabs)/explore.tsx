import React, { useState } from 'react';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Slider from '@react-native-community/slider';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useDreamSound } from '@/context/dreamsound-context';
import { useLanguage } from '@/context/i18n-context';
import { DREAM_SOUNDS } from '@/data/sounds';

export default function MixerScreen() {
  const { soundStates, toggleSound, setVolume, saveCurrentMix, stopAll } = useDreamSound();
  const { language, setLanguage, t } = useLanguage();
  const anyPlaying = Object.values(soundStates).some((s) => s.isPlaying);
  const [mixName, setMixName] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  return (
    <ImageBackground
      source={require('../../assets/backgroud.jpg')}
      style={styles.background}
      imageStyle={styles.backgroundImage}
      resizeMode="cover">
      <View style={styles.overlay} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.titleRow}>
          <View style={styles.headerWrapper}>
            <Text style={styles.title}>{t('soundMixer')}</Text>
            <Text style={styles.subtitle}>{t('mixerSubtitle')}</Text>
            <Pressable
              style={styles.globeBtn}
              onPress={() => setLanguage(language === 'en' ? 'zh' : 'en')}>
              <Text style={styles.globeBtnText}>🌐</Text>
            </Pressable>
          </View>
          {anyPlaying && (
            <Pressable style={styles.stopAllBtn} onPress={stopAll}>
              <Text style={styles.stopAllText}>{t('stopAll')}</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.section}>
          {DREAM_SOUNDS.map((sound, index) => {
            const state = soundStates[sound.id];
            const isPlaying = state?.isPlaying;

            return (
              <Animated.View key={sound.id} entering={FadeInDown.delay(30 * index).duration(320)}>
                <View style={styles.rowCard}>
                  <LinearGradient
                    colors={isPlaying ? ['#6f86ff', '#9f9cff'] : ['rgba(24,39,85,0.65)', 'rgba(16,26,58,0.65)']}
                    style={styles.rowTop}>
                    <View style={styles.leftMeta}>
                      <Text style={styles.rowIcon}>{sound.icon}</Text>
                      <Text style={styles.soundName}>{t(`sound.${sound.id}`)}</Text>
                    </View>
                    <Pressable
                      style={[styles.rowBtn, isPlaying && styles.rowBtnActive]}
                      onPress={() => toggleSound(sound.id)}>
                      <Text style={[styles.rowBtnText, isPlaying && styles.rowBtnTextActive]}>
                        {isPlaying ? t('stop') : t('play')}
                      </Text>
                    </Pressable>
                  </LinearGradient>
                  <Slider
                    minimumValue={0}
                    maximumValue={1}
                    value={state?.volume ?? 0.8}
                    minimumTrackTintColor="#b5c6ff"
                    maximumTrackTintColor="#465a99"
                    thumbTintColor="#e4ebff"
                    onSlidingComplete={(value) => setVolume(sound.id, value)}
                  />
                  <Text style={styles.valueText}>
                    {t('volume')} {Math.round((state?.volume ?? 0.8) * 100)}%
                  </Text>
                </View>
              </Animated.View>
            );
          })}
        </View>

        <BlurView intensity={32} tint="dark" style={styles.saveCard}>
          <Text style={styles.saveTitle}>{t('saveCurrentMix')}</Text>
          <View style={styles.saveRow}>
            <TextInput
              placeholder={t('mixNamePlaceholder')}
              placeholderTextColor="#8b98c9"
              value={mixName}
              onChangeText={setMixName}
              style={styles.input}
            />
            <Pressable
              onPress={async () => {
                const saved = await saveCurrentMix(mixName);
                setSaveMessage(saved ? t('mixSaved') : t('mixSaveError'));
                if (saved) setMixName('');
              }}>
              <LinearGradient colors={['#84a1ff', '#a88bff']} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>{t('save')}</Text>
              </LinearGradient>
            </Pressable>
          </View>
          {!!saveMessage && <Text style={styles.message}>{saveMessage}</Text>}
        </BlurView>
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
  },
  titleRow: {
    marginBottom: 14,
  },
  headerWrapper: {
    position: 'relative',
  },
  stopAllBtn: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 150, 170, 0.5)',
    backgroundColor: 'rgba(80, 20, 40, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  stopAllText: {
    color: '#ffb3c4',
    fontWeight: '700',
    fontSize: 13,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#f2f6ff',
    letterSpacing: 0.4,
  },
  subtitle: {
    marginTop: 6,
    color: '#b8c4ef',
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
  section: {
    gap: 12,
  },
  rowCard: {
    borderRadius: 24,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  rowTop: {
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  leftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  rowIcon: { fontSize: 18 },
  soundName: {
    color: '#f5f7ff',
    fontSize: 16,
    fontWeight: '700',
  },
  rowBtn: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(202, 214, 255, 0.55)',
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(18, 30, 68, 0.62)',
  },
  rowBtnActive: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
  },
  rowBtnText: {
    color: '#e4ebff',
    fontWeight: '700',
  },
  rowBtnTextActive: {
    color: '#3a4a83',
  },
  valueText: {
    color: '#bbcaf8',
    marginTop: 4,
    marginLeft: 4,
    fontWeight: '600',
  },
  saveCard: {
    marginTop: 18,
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(140, 164, 240, 0.28)',
    gap: 10,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  saveTitle: {
    color: '#edf2ff',
    fontSize: 17,
    fontWeight: '700',
  },
  saveRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(138, 159, 226, 0.4)',
    color: '#edf2ff',
    backgroundColor: 'rgba(17, 28, 58, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  saveBtn: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minWidth: 74,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  message: {
    color: '#b5c3ec',
  },
});
