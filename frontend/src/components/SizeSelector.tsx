import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Size } from '../types';

const SIZES: Size[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

interface SizeSelectorProps {
  selectedSize: Size;
  onSelect: (size: Size) => void;
}

export const SizeSelector: React.FC<SizeSelectorProps> = ({ selectedSize, onSelect }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Select Your Size</Text>
      <View style={styles.sizesRow}>
        {SIZES.map((size) => (
          <TouchableOpacity
            key={size}
            style={[
              styles.sizeButton,
              selectedSize === size && styles.sizeButtonActive,
            ]}
            onPress={() => onSelect(size)}
          >
            <Text
              style={[
                styles.sizeText,
                selectedSize === size && styles.sizeTextActive,
              ]}
            >
              {size}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  sizesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sizeButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
  },
  sizeButtonActive: {
    backgroundColor: '#1A1A2E',
    borderColor: '#1A1A2E',
  },
  sizeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  sizeTextActive: {
    color: '#FFFFFF',
  },
});
