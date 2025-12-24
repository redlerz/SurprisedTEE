import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const { loadUserFromStorage, user } = useStore();

  useEffect(() => {
    loadUserFromStorage();
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <LinearGradient
          colors={['#1A1A2E', '#16213E']}
          style={styles.heroSection}
        >
          <View style={styles.heroContent}>
            <Text style={styles.brandName}>TEE SURPRISE</Text>
            <Text style={styles.tagline}>Monthly Mystery Tees</Text>
            <Text style={styles.heroDescription}>
              Get unique, hand-picked designs delivered to your door. Every month is a surprise!
            </Text>
            
            <TouchableOpacity 
              style={styles.ctaButton}
              onPress={() => router.push('/(tabs)/subscribe')}
            >
              <Text style={styles.ctaButtonText}>Start Your Subscription</Text>
              <Ionicons name="arrow-forward" size={20} color="#1A1A2E" />
            </TouchableOpacity>
          </View>

          {/* Floating Tee Icons */}
          <View style={styles.floatingIcons}>
            <View style={[styles.floatingIcon, { top: 40, left: 30 }]}>
              <Ionicons name="shirt" size={40} color="rgba(255,255,255,0.1)" />
            </View>
            <View style={[styles.floatingIcon, { top: 120, right: 20 }]}>
              <Ionicons name="shirt" size={56} color="rgba(255,255,255,0.08)" />
            </View>
            <View style={[styles.floatingIcon, { bottom: 60, left: 50 }]}>
              <Ionicons name="shirt" size={32} color="rgba(255,255,255,0.12)" />
            </View>
          </View>
        </LinearGradient>

        {/* How It Works */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>How It Works</Text>
          
          <View style={styles.stepsContainer}>
            <View style={styles.step}>
              <View style={[styles.stepIcon, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="resize" size={28} color="#4CAF50" />
              </View>
              <Text style={styles.stepNumber}>1</Text>
              <Text style={styles.stepTitle}>Pick Your Size</Text>
              <Text style={styles.stepDesc}>Choose from XS to XXL</Text>
            </View>

            <View style={styles.step}>
              <View style={[styles.stepIcon, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="calendar" size={28} color="#2196F3" />
              </View>
              <Text style={styles.stepNumber}>2</Text>
              <Text style={styles.stepTitle}>Choose Your Plan</Text>
              <Text style={styles.stepDesc}>1, 2, or 3 tees monthly</Text>
            </View>

            <View style={styles.step}>
              <View style={[styles.stepIcon, { backgroundColor: '#FFF3E0' }]}>
                <Ionicons name="sparkles" size={28} color="#FF9800" />
              </View>
              <Text style={styles.stepNumber}>3</Text>
              <Text style={styles.stepTitle}>Get Surprised!</Text>
              <Text style={styles.stepDesc}>Unique designs each month</Text>
            </View>
          </View>
        </View>

        {/* Gift Section */}
        <View style={styles.giftSection}>
          <LinearGradient
            colors={['#FF6B6B', '#FF8E8E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.giftCard}
          >
            <View style={styles.giftContent}>
              <Ionicons name="gift" size={48} color="#FFFFFF" />
              <Text style={styles.giftTitle}>Give the Gift of Surprise</Text>
              <Text style={styles.giftDesc}>
                3, 6, or 12 month gift packages available
              </Text>
              <TouchableOpacity 
                style={styles.giftButton}
                onPress={() => router.push('/(tabs)/gift')}
              >
                <Text style={styles.giftButtonText}>Shop Gifts</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>

        {/* Features */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Why Tee Surprise?</Text>
          
          <View style={styles.featuresList}>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
              <Text style={styles.featureText}>100% Cotton Premium Quality</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
              <Text style={styles.featureText}>Exclusive Designs You Won't Find Elsewhere</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
              <Text style={styles.featureText}>Free Shipping on All Orders</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
              <Text style={styles.featureText}>Cancel Anytime, No Commitment</Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  heroSection: {
    minHeight: 380,
    paddingHorizontal: 24,
    paddingVertical: 40,
    position: 'relative',
    overflow: 'hidden',
  },
  heroContent: {
    zIndex: 10,
  },
  brandName: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 3,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 18,
    color: '#FF6B6B',
    fontWeight: '600',
    marginBottom: 16,
  },
  heroDescription: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 24,
    marginBottom: 32,
    maxWidth: 300,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 30,
    alignSelf: 'flex-start',
    gap: 8,
  },
  ctaButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  floatingIcons: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  floatingIcon: {
    position: 'absolute',
  },
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 24,
  },
  stepsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  step: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  stepIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepNumber: {
    fontSize: 12,
    fontWeight: '800',
    color: '#999',
    marginBottom: 4,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A2E',
    textAlign: 'center',
    marginBottom: 4,
  },
  stepDesc: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  giftSection: {
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  giftCard: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  giftContent: {
    padding: 32,
    alignItems: 'center',
  },
  giftTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  giftDesc: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 20,
    textAlign: 'center',
  },
  giftButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 25,
  },
  giftButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF6B6B',
  },
  featuresList: {
    gap: 16,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 15,
    color: '#333',
    flex: 1,
  },
  bottomPadding: {
    height: 32,
  },
});
