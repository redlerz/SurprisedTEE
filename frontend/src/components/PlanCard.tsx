import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PlanCardProps {
  title: string;
  price: number;
  description: string;
  teesCount: number;
  isSelected?: boolean;
  onSelect: () => void;
  highlight?: boolean;
}

export const PlanCard: React.FC<PlanCardProps> = ({
  title,
  price,
  description,
  teesCount,
  isSelected,
  onSelect,
  highlight,
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.container,
        isSelected && styles.containerSelected,
        highlight && styles.containerHighlight,
      ]}
      onPress={onSelect}
      activeOpacity={0.8}
    >
      {highlight && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>POPULAR</Text>
        </View>
      )}
      
      <View style={styles.header}>
        <Text style={[styles.title, isSelected && styles.titleSelected]}>
          {title}
        </Text>
        <View style={styles.priceContainer}>
          <Text style={[styles.price, isSelected && styles.priceSelected]}>
            ${price.toFixed(2)}
          </Text>
          <Text style={[styles.period, isSelected && styles.periodSelected]}>
            /month
          </Text>
        </View>
      </View>

      <Text style={[styles.description, isSelected && styles.descriptionSelected]}>
        {description}
      </Text>

      <View style={styles.teesContainer}>
        {Array.from({ length: teesCount }).map((_, i) => (
          <Ionicons
            key={i}
            name="shirt"
            size={24}
            color={isSelected ? '#FFFFFF' : '#1A1A2E'}
            style={styles.teeIcon}
          />
        ))}
      </View>

      {isSelected && (
        <View style={styles.checkmark}>
          <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginVertical: 8,
    borderWidth: 2,
    borderColor: '#E8E8E8',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  containerSelected: {
    backgroundColor: '#1A1A2E',
    borderColor: '#1A1A2E',
  },
  containerHighlight: {
    borderColor: '#FF6B6B',
  },
  badge: {
    position: 'absolute',
    top: -10,
    right: 16,
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  titleSelected: {
    color: '#FFFFFF',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A1A2E',
  },
  priceSelected: {
    color: '#FFFFFF',
  },
  period: {
    fontSize: 14,
    color: '#888',
    marginLeft: 2,
  },
  periodSelected: {
    color: '#CCCCCC',
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  descriptionSelected: {
    color: '#CCCCCC',
  },
  teesContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  teeIcon: {
    marginRight: 4,
  },
  checkmark: {
    position: 'absolute',
    top: 16,
    left: 16,
  },
});
