import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { FormScreen } from '@/components/member/form-screen';
import { ProfileForm } from '@/components/member/profile-form';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useMember } from '@/hooks/use-member';

export default function ProfileEditScreen() {
  const { returnTripId } = useLocalSearchParams<{ returnTripId?: string }>();
  const { data, error, isFetching, refetch } = useMember();

  return (
    <FormScreen>
      {data ? (
        <ProfileForm member={data} returnTripId={returnTripId} />
      ) : error && !isFetching ? (
        <View style={styles.center}>
          <AppText accessibilityRole="alert" style={styles.message}>
            {error.message}
          </AppText>
          <Button
            title="다시 시도"
            variant="secondary"
            onPress={() => void refetch()}
          />
        </View>
      ) : (
        <ActivityIndicator style={styles.center} color={Colors.main} />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', gap: Spacing.md },
  message: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
