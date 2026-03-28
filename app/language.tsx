import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Language, useLanguage } from '@/context/i18n-context';

export default function LanguageScreen() {
  const { setLanguage, t } = useLanguage();
  const router = useRouter();

  const choose = (lang: Language) => {
    setLanguage(lang);
    router.replace('/(tabs)');
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{t('selectLanguage')}</Text>
        <Text style={styles.hint}>{t('selectLanguageHint')}</Text>
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.btn} onPress={() => choose('en')} activeOpacity={0.75}>
            <Text style={styles.btnText}>English</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btn} onPress={() => choose('zh')} activeOpacity={0.75}>
            <Text style={styles.btnText}>中文</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#00000f',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  card: {
    width: '100%',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(140, 164, 240, 0.4)',
    backgroundColor: 'rgba(14, 22, 56, 0.98)',
    padding: 28,
    alignItems: 'center',
    gap: 18,
  },
  title: {
    color: '#edf2ff',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  hint: {
    color: '#b0bfe0',
    fontSize: 15,
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 6,
  },
  btn: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(160, 180, 255, 0.5)',
    backgroundColor: 'rgba(70, 90, 190, 0.45)',
    paddingHorizontal: 28,
    paddingVertical: 14,
  },
  btnText: {
    color: '#edf2ff',
    fontSize: 17,
    fontWeight: '700',
  },
});
