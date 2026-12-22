import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { FormScreen } from '@/components/member/form-screen';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useUpdateMemberPassword } from '@/hooks/use-member';

// 백엔드 UpdateMemberPasswordRequest 의 검증 규칙과 맞춥니다.
const PASSWORD_PATTERN = /^[!-~]{8,64}$/;

export default function PasswordScreen() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const update = useUpdateMemberPassword();

  const isWrongPassword =
    update.error instanceof ApiError &&
    update.error.code === ErrorCode.WRONG_PASSWORD;
  const currentError = isWrongPassword
    ? update.error?.message
    : isSubmitted && currentPassword === ''
      ? '기존 비밀번호를 입력해주세요.'
      : undefined;
  const newError =
    (newPassword || isSubmitted) && !PASSWORD_PATTERN.test(newPassword)
      ? '영문, 숫자, 기호로 8~64자를 입력해주세요.'
      : undefined;
  const confirmError =
    (newPasswordConfirm || isSubmitted) && newPasswordConfirm !== newPassword
      ? '비밀번호가 일치하지 않습니다.'
      : undefined;

  function handleChangeCurrent(value: string) {
    setCurrentPassword(value);
    // 진행 중에 reset() 하면 요청은 계속되는데 결과를 잃으므로, 끝난 오류만 지웁니다.
    if (update.isError) update.reset();
  }

  function handleSubmit() {
    if (update.isPending) return;
    setIsSubmitted(true);
    const isValid =
      currentPassword !== '' &&
      PASSWORD_PATTERN.test(newPassword) &&
      newPasswordConfirm === newPassword;
    if (!isValid) return;
    update.mutate(
      { current_password: currentPassword, new_password: newPassword },
      {
        onSuccess: () => router.back(),
      },
    );
  }

  return (
    <FormScreen>
      <View style={styles.form}>
        <View style={styles.fields}>
          <Input
            label="기존 비밀번호"
            value={currentPassword}
            onChangeText={handleChangeCurrent}
            error={currentError}
            autoCapitalize="none"
            autoComplete="current-password"
            secureTextEntry
            // 처리 중에 고친 값은 보낸 값과 달라지므로 막습니다.
            editable={!update.isPending}
          />
          <Input
            label="새로운 비밀번호"
            value={newPassword}
            onChangeText={setNewPassword}
            error={newError}
            autoCapitalize="none"
            autoComplete="new-password"
            secureTextEntry
            editable={!update.isPending}
          />
          <Input
            label="새로운 비밀번호 확인"
            value={newPasswordConfirm}
            onChangeText={setNewPasswordConfirm}
            onSubmitEditing={handleSubmit}
            error={confirmError}
            autoCapitalize="none"
            autoComplete="new-password"
            secureTextEntry
            editable={!update.isPending}
          />
        </View>

        <View style={styles.actions}>
          {update.error && !isWrongPassword ? (
            <AppText accessibilityRole="alert" style={styles.error}>
              {update.error.message}
            </AppText>
          ) : null}
          <Button
            size="lg"
            title={update.isPending ? '변경 중…' : '변경하기'}
            disabled={update.isPending}
            onPress={handleSubmit}
          />
        </View>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  form: { flexGrow: 1, justifyContent: 'space-between', gap: Spacing.lg },
  fields: { gap: Spacing.md },
  actions: { gap: Spacing.sm },
  error: { fontSize: FontSize.body, color: Colors.errorText },
});
