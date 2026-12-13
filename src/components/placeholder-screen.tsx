import { Link, type Href } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { AppText } from '@/components/app-text';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type PlaceholderScreenProps = {
  title: string;
  description: string;
  links?: { label: string; href: Href }[];
  /** 헤더가 없는 화면(하단 탭)에서 상단 안전 영역을 확보합니다. */
  safeTop?: boolean;
};

/** 화면 구현 전 임시 화면. 담당자가 실제 화면으로 교체합니다. */
export function PlaceholderScreen({
  title,
  description,
  links = [],
  safeTop = false,
}: PlaceholderScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={safeTop ? ['top'] : []}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText style={styles.title}>{title}</AppText>
        <AppText style={styles.description}>{description}</AppText>
        {links.map(link => (
          <Link key={link.label} href={link.href} asChild>
            <Button title={link.label} variant="secondary" />
          </Link>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, gap: Spacing.sm },
  title: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  description: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
});
