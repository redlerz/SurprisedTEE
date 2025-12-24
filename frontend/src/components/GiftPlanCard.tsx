import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface GiftPlanCardProps {
  title: string;
  price: number;
  months: number;
  teesTotal: number;
  description: string;
  isSelected?: boolean;
  onSelect: () => void;
  color?: string;
}

export const GiftPlanCard: React.FC<GiftPlanCardProps> = ({
  title,
  price,
  months,
  teesTotal,
  description,
  isSelected,
  onSelect,
  color = '#FF6B6B',
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.container,
        isSelected && styles.containerSelected,
        { borderColor: isSelected ? color : '#E8E8E8' },
      ]}
      onPress={onSelect}
      activeOpacity={0.8}
    >
      <View style={[styles.iconContainer, { backgroundColor: color }]}>
        <Ionicons name="gift" size={32} color="#FFFFFF" />
      </View>

      <Text style={styles.title}>{title}</Text>
      
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{months}</Text>
          <Text style={styles.statLabel}>Months</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{teesTotal}</Text>
          <Text style={styles.statLabel}>Tees</Text>
        </View>
      </View>

      <Text style={styles.description}>{description}</Text>

      <View style={styles.priceRow}>
        <Text style={styles.price}>${price.toFixed(2)}</Text>
        {isSelected && (
          <Ionicons name="checkmark-circle" size={24} color={color} />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginVertical: 8,
    borderWidth: 3,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  containerSelected: {
    shadowOpacity: 0.15,
    elevation: 5,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stat: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A2E',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#E8E8E8',
  },
  description: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  price: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A2E',
  },
});
