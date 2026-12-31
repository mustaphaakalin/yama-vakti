import React, { createContext, useContext } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextProps, View, ViewStyle } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { STRINGS, Strings } from './i18n';
import type { Seviye, Siddet } from './tur';

/* Namaz Vakti ile aynı İznik ailesi: orada ana renk kobalt, burada firuze. Mercan aciliyeti gösterir. */
export const light = {
  ground: '#FFFFFF',
  band: '#0B4E57',
  bandText: '#FFFFFF',
  bandSoft: '#BCE0E2',
  bandLine: '#5E9CA3',
  ink: '#0F2A2E',
  soft: '#526A6E',
  line: '#D9E6E7',
  accent: '#0B5C66',
  field: '#EAF3F4',
  coral: '#FF7A5C',
  hemen: '#B93218',
  hafta: '#8A5200',
  planla: '#0B5C66',
  izle: '#526A6E',
};
export const dark: typeof light = {
  ground: '#06191C',
  band: '#0A353B',
  bandText: '#F1FBFB',
  bandSoft: '#A5CDD0',
  bandLine: '#437A81',
  ink: '#E6F4F5',
  soft: '#9DB9BC',
  line: '#17393E',
  accent: '#8FD6DB',
  field: '#0E2A2F',
  coral: '#FF7A5C',
  hemen: '#FF9C86',
  hafta: '#F2C48E',
  planla: '#8FD6DB',
  izle: '#9DB9BC',
};
export type Colors = typeof light;
export const siddetRengi = (c: Colors, s: Siddet) => ({ kritik: c.hemen, yuksek: c.hafta, orta: c.planla, dusuk: c.izle, puansiz: c.izle })[s];
export const seviyeRengi = (c: Colors, s: Seviye) => c[s];

/** Ekran genişliğine göre düzen. Telefonda ölçek 1'dir; tablette yazılar büyür, yan yatınca ekran ikiye bölünür. */
export type Duzen = {
  k: number;
  en: number;
  tablet: boolean;
  cift: boolean;
  /** Düğmelerin ölçeği ve altta sistem tuşlarının kapladığı pay. */
  dk: number;
  alt: number;
};
const olcu = (w: number) =>
  w >= 900 ? { k: 1.15, en: 760, tablet: true, cift: true }
  : w >= 700 ? { k: 1.25, en: 720, tablet: true, cift: false }
  : w >= 600 ? { k: 1.12, en: 600, tablet: true, cift: false }
  : { k: 1, en: 520, tablet: false, cift: false };
export const duzen = (w: number, alt = 0): Duzen => {
  const o = olcu(w);
  return { ...o, dk: o.k, alt };
};

export const Theme = createContext<{ c: Colors; t: Strings; d: Duzen }>({ c: light, t: STRINGS.tr, d: duzen(0) });
export const useTheme = () => useContext(Theme);
/** Kaydırılan sayfalarda içeriği ortalar; kaydırma alanı ekranın tamamı kalır. */
export const icerik = (d: Duzen): ViewStyle => ({ width: '100%', maxWidth: d.en, alignSelf: 'center', paddingBottom: 40 + d.alt });

export const F = { regular: 'Readex400', medium: 'Readex500', bold: 'Readex600' };

type TProps = TextProps & { size?: number; w?: 'regular' | 'medium' | 'bold'; color?: string; lh?: number; center?: boolean };

export function T({ size = 16, w = 'regular', color, lh = 1.45, center, style, ...rest }: TProps) {
  const { c, d } = useTheme();
  const boy = size * d.k;
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[
        { fontFamily: F[w], fontSize: boy, lineHeight: boy * lh, color: color ?? c.ink },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}

export function Btn({
  label,
  onPress,
  bg,
  color,
  style,
  selected,
  a11y,
}: {
  label: string;
  onPress: () => void;
  bg?: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
  selected?: boolean;
  a11y?: string;
}) {
  const { c, d } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      aria-selected={selected}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [bg ? styles.solid : styles.plain, { minHeight: (bg ? 50 : 48) * d.dk, backgroundColor: bg, opacity: pressed ? 0.7 : 1 }, style]}
    >
      <T size={(16 * d.dk) / d.k} w="medium" color={color ?? c.accent} center>
        {label}
      </T>
    </Pressable>
  );
}

export function Head({ title, onBack }: { title: string; onBack?: () => void }) {
  const { t } = useTheme();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 2 }}>
      {onBack ? (
        <Btn label={t.back} onPress={onBack} style={{ marginLeft: -12, alignSelf: 'flex-start' }} />
      ) : (
        <View style={{ height: 48 }} />
      )}
      <T size={28} w="medium" style={{ marginTop: 8, marginBottom: 12 }} accessibilityRole="header">
        {title}
      </T>
    </View>
  );
}

export function Ok({ acik, color }: { acik: boolean; color: string }) {
  const { d } = useTheme();
  return (
    <Svg width={14 * d.k} height={14 * d.k} viewBox="0 0 14 14" accessible={false} style={{ transform: [{ rotate: acik ? '180deg' : '0deg' }] }}>
      <Path d="M3 5l4 4 4-4" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Önümüzdeki 14 gün: her nokta, son tarihi o güne düşen bir zafiyet. */
export function SureCizgisi({ w, gunler, bugun, c }: { w: number; gunler: number[]; bugun: string; c: Colors }) {
  const { d } = useTheme();
  const N = gunler.length;
  const P = 26;
  const H = 104 * d.k;
  const taban = H - 14;
  const px = (i: number) => P + (i / (N - 1)) * (w - 2 * P);
  const r = 5 * d.k;
  const sigan = 7;
  return (
    <Svg width={w} height={H} accessible={false}>
      <Line x1={0} y1={taban} x2={w} y2={taban} stroke={c.bandLine} strokeWidth={2} />
      {gunler.map((n, i) => (
        <React.Fragment key={i}>
          <Line x1={px(i)} y1={taban - 4} x2={px(i)} y2={taban + 4} stroke={c.bandLine} strokeWidth={2} />
          {Array.from({ length: Math.min(n, sigan) }, (_, j) => (
            <Circle key={j} cx={px(i)} cy={taban - 14 * d.k - j * (r * 2 + 1.5)} r={r} fill={i <= 3 ? c.coral : c.bandSoft} />
          ))}
        </React.Fragment>
      ))}
      <Circle cx={px(0)} cy={taban} r={8} fill={c.bandText} stroke={c.band} strokeWidth={3} />
    </Svg>
  );
}

/** Yan yana seçenekler; biri seçilidir. */
export function Secenek<V extends string>({ deger, sec, opts, renk }: { deger: V; sec: (v: V) => void; opts: [V, string][]; renk?: (v: V) => string }) {
  const { c, d } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="tablist">
      {opts.map(([v, ad]) => (
        <Btn
          key={v}
          label={ad}
          selected={deger === v}
          bg={deger === v ? (renk?.(v) ?? c.accent) : c.field}
          color={deger === v ? c.ground : c.ink}
          onPress={() => sec(v)}
          style={{ flex: 1, paddingHorizontal: 4, minHeight: 48 * d.k }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  solid: { borderRadius: 40, paddingHorizontal: 24, justifyContent: 'center' },
  plain: { paddingHorizontal: 12, justifyContent: 'center' },
});
