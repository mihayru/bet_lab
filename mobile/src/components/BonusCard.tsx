import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { BonusDto } from '@/api/types';
import { formatMoney } from '@/lib/format';
import { colors, radius } from '@/theme';
import { Button } from './Button';

interface BonusCardProps {
  bonus: BonusDto;
  disabled: boolean;
  onOptIn: (bonus: BonusDto) => void;
  onOptOut: (bonus: BonusDto) => void;
}

export function BonusCard({ bonus, disabled, onOptIn, onOptOut }: BonusCardProps): ReactNode {
  const id = bonus.id;
  const progress =
    bonus.wagerRequirement > 0 ? Math.min(bonus.wagerProgress / bonus.wagerRequirement, 1) : 0;

  return (
    <View testID={`bonus-card-${id}`} style={styles.card}>
      <Text testID={`bonus-title-${id}`} style={styles.title}>
        Welcome bonus {formatMoney(bonus.amount)}
      </Text>
      <View style={styles.meta}>
        <Text style={styles.muted}>Wager x{bonus.wagerMultiplier} · </Text>
        <Text testID={`bonus-status-${id}`} style={styles.muted}>
          {bonus.status}
        </Text>
        {bonus.expiresAt && (
          <Text testID={`bonus-expires-${id}`} style={styles.muted}>
            {' '}
            · expires {new Date(bonus.expiresAt).toLocaleDateString('en-GB')}
          </Text>
        )}
      </View>

      {bonus.status === 'ACTIVE' && (
        <View style={styles.progress}>
          <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
          <Text testID={`bonus-wager-progress-${id}`} style={styles.progressText}>
            {formatMoney(bonus.wagerProgress)} / {formatMoney(bonus.wagerRequirement)}
          </Text>
        </View>
      )}

      <View style={styles.actions}>
        {bonus.status === 'AVAILABLE' && (
          <Button
            testID={`bonus-opt-in-button-${id}`}
            title="Opt in"
            variant="primary"
            size="small"
            disabled={disabled}
            onPress={() => onOptIn(bonus)}
          />
        )}
        {(bonus.status === 'AVAILABLE' || bonus.status === 'ACTIVE') && (
          <Button
            testID={`bonus-opt-out-button-${id}`}
            title="Opt out"
            size="small"
            disabled={disabled}
            onPress={() => onOptOut(bonus)}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    padding: 16,
    gap: 8,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
  },
  progress: {
    height: 22,
    borderRadius: 11,
    overflow: 'hidden',
    backgroundColor: colors.bg,
    justifyContent: 'center',
  },
  progressBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.success,
    opacity: 0.6,
  },
  progressText: {
    color: colors.text,
    fontSize: 12,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
});
