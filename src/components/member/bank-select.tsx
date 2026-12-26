import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { SelectBox } from '@/components/select-box';
import { BANKS } from '@/constants/bank';
import { Spacing } from '@/constants/theme';

type BankSelectProps = {
  bankCode: string | null;
  onSelect: (bankCode: string) => void;
  /** 켜면 목록을 열 수 없습니다. */
  disabled?: boolean;
  /** 선택 상자 오른쪽에 놓는 계좌번호 입력칸 */
  children: ReactNode;
};

const BANK_OPTIONS = BANKS.map(bank => ({
  value: bank.code,
  label: bank.label,
}));

/** 은행 선택 상자와 계좌번호 입력칸 한 줄 */
export function BankSelect({
  bankCode,
  onSelect,
  disabled,
  children,
}: BankSelectProps) {
  return (
    <View style={styles.row}>
      <View style={styles.box}>
        <SelectBox<string>
          label="은행 선택"
          options={BANK_OPTIONS}
          value={bankCode}
          isDisabled={disabled}
          onSelect={onSelect}
        />
      </View>
      <View style={styles.side}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.sm },
  box: { width: 125 },
  side: { flex: 1 },
});
