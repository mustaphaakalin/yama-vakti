import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, TextInput, View } from 'react-native';
import app from '../app.json';
import { ac } from './Screens';
import type { Konu } from './i18n';
import { epostaBaglantisi, EPOSTA } from './eposta';
import { Btn, F, Head, icerik, T, useTheme } from './ui';

const KONULAR: Konu[] = ['oneri', 'istek', 'veri', 'hata'];

export function Oneri({ onBack }: { onBack: () => void }) {
  const { c, t, d } = useTheme();
  const [konu, setKonu] = useState<Konu>('oneri');
  const [metin, setMetin] = useState('');
  const [uyari, setUyari] = useState('');

  const gonder = async () => {
    if (!metin.trim()) return setUyari(t.fbEmpty);
    setUyari('');
    const ek = [`${t.app} ${app.expo.version}`, `${Platform.OS} ${Platform.Version ?? ''}`.trim()];
    try {
      const u = epostaBaglantisi(`${t.fbSubject}: ${t.fbKinds[konu]}`, metin, ek);
      if (Platform.OS === 'web') ac(u);
      else await Linking.openURL(u);
    } catch {
      setUyari(t.fbFail(EPOSTA));
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={icerik(d)} keyboardShouldPersistTaps="handled">
        <Head title={t.feedback} onBack={onBack} />
        <View style={{ paddingHorizontal: 20 }}>
          <T color={c.soft}>{t.fbHelp}</T>
          <T size={17} style={{ marginTop: 20 }}>
            {t.fbKind}
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {KONULAR.map((k) => (
              <Btn
                key={k}
                label={t.fbKinds[k]}
                selected={k === konu}
                bg={k === konu ? c.accent : c.field}
                color={k === konu ? c.ground : c.ink}
                onPress={() => setKonu(k)}
                style={{ flexGrow: 1, flexBasis: '45%', paddingHorizontal: 6, minHeight: 48 * d.k }}
              />
            ))}
          </View>
          <TextInput
            testID="oneri-metin"
            accessibilityLabel={t.fbHint[konu]}
            value={metin}
            onChangeText={setMetin}
            multiline
            maxLength={1500}
            placeholder={t.fbHint[konu]}
            placeholderTextColor={c.soft}
            textAlignVertical="top"
            style={{ fontFamily: F.regular, fontSize: 17 * d.k, lineHeight: 25 * d.k, minHeight: 170, borderRadius: 14, padding: 16, marginTop: 16, backgroundColor: c.field, color: c.ink }}
          />
          {uyari ? (
            <T size={15} color={c.hemen} selectable accessibilityLiveRegion="polite" style={{ marginTop: 10 }}>
              {uyari}
            </T>
          ) : null}
          <Btn label={t.fbSend} bg={c.accent} color={c.ground} onPress={gonder} style={{ marginTop: 16 }} />
          <T size={14} color={c.soft} style={{ marginTop: 14 }}>
            {t.fbNote(EPOSTA)}
          </T>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
