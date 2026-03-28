import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Language = 'en' | 'zh';

type Translations = Record<string, string>;

const EN: Translations = {
  subtitle: 'A luxurious soundscape for deep sleep and calm nights',
  soundLibrary: 'Sound Library',
  queue: 'Queue',
  addSounds: 'Add sounds',
  addSoundsHint: 'Add sounds above to build a queue.',
  nowPlaying: 'Now Playing',
  nextUp: 'Next:',
  loop: 'Loop',
  once: 'Once',
  clear: 'Clear',
  stopAll: 'Stop all',
  soundsActive: '{n} sound(s) active',
  start: 'Start',
  stop: 'Stop',
  prev: 'Prev',
  next: 'Next',
  setDuration: 'Set Duration',
  howLongPlay: 'How long should {name} play?',
  set: 'Set',
  cancel: 'Cancel',
  min: 'min',
  validationError: 'Please enter a valid number between 1 and 480',
  soundMixer: 'Sound Mixer',
  mixerSubtitle: 'Layer your ambience with elegant precision.',
  play: 'Play',
  volume: 'Volume',
  saveCurrentMix: 'Save Current Mix',
  mixNamePlaceholder: 'Ex: Velvet Rain',
  save: 'Save',
  mixSaved: 'Mix saved.',
  mixSaveError: 'Play at least one sound and add a name.',
  myMixes: 'My Mixes',
  myMixesSubtitle: 'Your handcrafted sleep sessions.',
  noMixesYet: 'No saved mixes yet. Create one in Mixer.',
  playMix: 'Play mix',
  delete: 'Delete',
  tabHome: 'Home',
  tabMixer: 'Mixer',
  tabMyMixes: 'My Mixes',
  selectLanguage: 'Select Language',
  selectLanguageHint: 'Choose your preferred language.',
  howLongMix: 'How long should this mix play?',
  noTimer: 'No Timer',
  nowPlayingBadge: '▶ Playing',
  stopsIn: 'Stops in {time}',
  'sound.rain': 'Rain',
  'sound.ocean': 'Ocean',
  'sound.wind': 'Wind',
  'sound.forest': 'Forest',
  'sound.fireplace': 'Fireplace',
  'sound.thunderstorm': 'Thunderstorm',
  'sound.cafe': 'Cafe',
};

const ZH: Translations = {
  subtitle: '深度睡眠与平静夜晚的音景',
  soundLibrary: '音效库',
  queue: '队列',
  addSounds: '添加音效',
  addSoundsHint: '在上方添加音效以创建队列。',
  nowPlaying: '正在播放',
  nextUp: '下一个：',
  loop: '循环',
  once: '单次',
  clear: '清除',
  stopAll: '全部停止',
  soundsActive: '{n} 个音效播放中',
  start: '开始',
  stop: '停止',
  prev: '上一个',
  next: '下一个',
  setDuration: '设置时长',
  howLongPlay: '{name} 播放多久？',
  set: '设置',
  cancel: '取消',
  min: '分钟',
  validationError: '请输入1到480之间的有效数字',
  soundMixer: '音效混音器',
  mixerSubtitle: '精准叠加您的氛围音效。',
  play: '播放',
  volume: '音量',
  saveCurrentMix: '保存当前混音',
  mixNamePlaceholder: '例如：丝绒雨声',
  save: '保存',
  mixSaved: '混音已保存。',
  mixSaveError: '请至少播放一个音效并添加名称。',
  myMixes: '我的混音',
  myMixesSubtitle: '您精心打造的睡眠音效组合。',
  noMixesYet: '暂无保存的混音，请在混音器中创建。',
  playMix: '播放混音',
  delete: '删除',
  tabHome: '主页',
  tabMixer: '混音器',
  tabMyMixes: '我的混音',
  selectLanguage: '选择语言',
  selectLanguageHint: '请选择您偏好的语言。',
  howLongMix: '此混音播放多久？',
  noTimer: '不限时',
  nowPlayingBadge: '▶ 播放中',
  stopsIn: '{time} 后停止',
  'sound.rain': '雨声',
  'sound.ocean': '海浪',
  'sound.wind': '风声',
  'sound.forest': '森林',
  'sound.fireplace': '壁炉',
  'sound.thunderstorm': '雷雨',
  'sound.cafe': '咖啡馆',
};

const DICT: Record<Language, Translations> = { en: EN, zh: ZH };

const STORAGE_KEY = 'dreamsound.language';

type I18nContextType = {
  language: Language;
  isLanguageLoaded: boolean;
  isLanguageSelected: boolean;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
};

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [isLanguageLoaded, setIsLanguageLoaded] = useState(false);
  const [isLanguageSelected, setIsLanguageSelected] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored === 'en' || stored === 'zh') {
          setLanguageState(stored);
          setIsLanguageSelected(true);
        }
      })
      .catch(() => {})
      .finally(() => setIsLanguageLoaded(true));
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    setIsLanguageSelected(true);
    AsyncStorage.setItem(STORAGE_KEY, lang).catch(() => {});
  }, []);

  const t = useCallback(
    (key: string) => DICT[language][key] ?? key,
    [language]
  );

  const value = useMemo(
    () => ({ language, isLanguageLoaded, isLanguageSelected, setLanguage, t }),
    [language, isLanguageLoaded, isLanguageSelected, setLanguage, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
