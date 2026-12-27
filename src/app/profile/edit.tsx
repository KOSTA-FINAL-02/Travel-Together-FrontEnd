import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { LoadingScreen } from '@/components/loading-screen';
import { FormScreen } from '@/components/member/form-screen';
import { ProfileForm } from '@/components/member/profile-form';
import { Skeleton } from '@/components/skeleton';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useMember } from '@/hooks/use-member';

export default function ProfileEditScreen() {
  const { returnTripId } = useLocalSearchParams<{ returnTripId?: string }>();
  const { data, error, isFetching, refetch } = useMember();

  if (!data && (isFetching || !error)) {
    return (
      <LoadingScreen>
        <Skeleton style={styles.loadingInput} />
        <Skeleton style={styles.loadingInput} />
        <Skeleton style={styles.loadingInput} />
      </LoadingScreen>
    );
  }

  return (
    <FormScreen>
      {data ? (
        <ProfileForm member={data} returnTripId={returnTripId} />
      ) : (
        <View style={styles.center}>
          <AppText accessibilityRole="alert" style={styles.message}>
            {error?.message}
          </AppText>
          <Button
            title="다시 시도"
            variant="secondary"
            onPress={() => void refetch()}
          />
        </View>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  loadingInput: { height: 48, borderRadius: Radius.md },
  center: { flex: 1, justifyContent: 'center', gap: Spacing.md },
  message: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
