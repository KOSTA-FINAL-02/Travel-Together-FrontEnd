import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { OptionChip } from '@/components/option-chip';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useCreateReport } from '@/hooks/use-report';
import type { ReportReason, ReportTarget } from '@/types/report';

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'SPAM', label: '광고·도배' },
  { value: 'ABUSE', label: '욕설·괴롭힘' },
  { value: 'HATE', label: '혐오 표현' },
  { value: 'SEXUAL', label: '음란물' },
  { value: 'PRIVACY', label: '개인정보 노출' },
  { value: 'FALSE_INFO', label: '거짓 정보' },
  { value: 'ETC', label: '기타' },
];

/** 서버가 받는 자세한 내용의 최대 길이 */
const MAX_DETAIL_LENGTH = 500;

type ReportSheetProps = {
  target: ReportTarget;
  onClose: () => void;
};

/** 후기·채팅·AI 답변을 신고하는 하단 창. 열 때만 렌더링합니다. */
export function ReportSheet({ target, onClose }: ReportSheetProps) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [detail, setDetail] = useState('');
  const { mutate, isPending, isSuccess, error } = useCreateReport();

  const handleSubmit = () => {
    if (reason === null || isPending) return;
    const trimmedDetail = detail.trim();
    mutate({
      ...target,
      reason,
      ...(trimmedDetail !== '' && { detail: trimmedDetail }),
    });
  };

  return (
    <BottomSheet
      onClose={onClose}
      header={() => (
        <View style={styles.heading}>
          <AppText accessibilityRole="header" style={styles.title}>
            {isSuccess ? '신고를 접수했어요' : '신고하기'}
          </AppText>
        </View>
      )}
    >
      {close =>
        isSuccess ? (
          <View style={styles.content}>
            <AppText accessibilityLiveRegion="polite" style={styles.guide}>
              알려 주셔서 고마워요. 내용을 확인한 뒤 조치할게요.
            </AppText>
            <Button title="닫기" size="lg" onPress={close} />
          </View>
        ) : (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={styles.scroll}
            contentContainerStyle={styles.content}
          >
            <AppText style={styles.guide}>신고하는 이유를 골라 주세요.</AppText>
            <View style={styles.reasons}>
              {REASONS.map(({ value, label }) => (
                <OptionChip
                  key={value}
                  label={label}
                  isSelected={reason === value}
                  onPress={() => setReason(value)}
                />
              ))}
            </View>
            <Input
              accessibilityLabel="자세한 내용"
              placeholder="자세한 내용 (선택)"
              value={detail}
              maxLength={MAX_DETAIL_LENGTH}
              multiline
              style={styles.detail}
              onChangeText={setDetail}
              error={error?.message}
            />
            <Button
              title={isPending ? '보내는 중…' : '신고하기'}
              size="lg"
              disabled={reason === null || isPending}
              onPress={handleSubmit}
            />
          </ScrollView>
        )
      }
    </BottomSheet>
  );
}

const DETAIL_HEIGHT = 96;

const styles = StyleSheet.create({
  heading: { paddingTop: Spacing.sm, paddingHorizontal: Spacing.md },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  scroll: { flexShrink: 1 },
  content: { padding: Spacing.md, gap: Spacing.md },
  guide: { fontSize: FontSize.body, color: Colors.textSecondary },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  detail: {
    height: DETAIL_HEIGHT,
    paddingVertical: Spacing.sm + Spacing.xs,
    textAlignVertical: 'top',
  },
});
