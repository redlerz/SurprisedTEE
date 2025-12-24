import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { ChatButton } from '../../src/components/ChatButton';

const { width, height } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const { loadUserFromStorage } = useStore();

  useEffect(() => {
    loadUserFromStorage();
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Hero Section */}
        <LinearGradient
          colors={['#1a1a1a', '#0a0a0a']}
          style={styles.heroSection}
        >
          <SafeAreaView edges={['top']}>
            <View style={styles.heroContent}>
              {/* Logo/Brand */}
              <View style={styles.logoContainer}>
                <View style={styles.logoIcon}>
                  <Ionicons name="shirt" size={32} color="#FF3366" />
                </View>
              </View>
              
              <Text style={styles.brandName}>SURPRISE</Text>
              <Text style={styles.brandNameAccent}>tee</Text>
              
              <Text style={styles.tagline}>Mystery tees. Monthly drops.</Text>

              {/* Main CTA */}
              <TouchableOpacity 
                style={styles.ctaButton}
                onPress={() => router.push('/(tabs)/subscribe')}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={['#FF3366', '#FF6B6B']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.ctaGradient}
                >
                  <Ionicons name="flash" size={22} color="#FFFFFF" />
                  <Text style={styles.ctaText}>DROP ME TEES</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </LinearGradient>

        {/* Quick Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>1-3</Text>
            <Text style={styles.statLabel}>tees/mo</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>XS-XXL</Text>
            <Text style={styles.statLabel}>sizes</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>100%</Text>
            <Text style={styles.statLabel}>surprise</Text>
          </View>
        </View>

        {/* How It Works - Visual */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>HOW IT WORKS</Text>
          
          <View style={styles.stepsContainer}>
            <View style={styles.step}>
              <View style={[styles.stepIcon, { backgroundColor: '#FF336620' }]}>
                <Ionicons name="resize-outline" size={28} color="#FF3366" />
              </View>
              <Text style={styles.stepText}>Pick size</Text>
            </View>
            
            <Ionicons name="chevron-forward" size={20} color="#333" />
            
            <View style={styles.step}>
              <View style={[styles.stepIcon, { backgroundColor: '#00D4AA20' }]}>
                <Ionicons name="card-outline" size={28} color="#00D4AA" />
              </View>
              <Text style={styles.stepText}>Subscribe</Text>
            </View>
            
            <Ionicons name="chevron-forward" size={20} color="#333" />
            
            <View style={styles.step}>
              <View style={[styles.stepIcon, { backgroundColor: '#7C4DFF20' }]}>
                <Ionicons name="gift-outline" size={28} color="#7C4DFF" />
              </View>
              <Text style={styles.stepText}>Unwrap</Text>
            </View>
          </View>
        </View>

        {/* Gift Card Banner */}
        <TouchableOpacity 
          style={styles.giftBanner}
          onPress={() => router.push('/(tabs)/gift')}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={['#7C4DFF', '#448AFF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.giftGradient}
          >
            <View style={styles.giftContent}>
              <View>
                <Text style={styles.giftTitle}>GIFT A FRIEND</Text>
                <Text style={styles.giftSubtitle}>3, 6, or 12 months</Text>
              </View>
              <View style={styles.giftIconCircle}>
                <Ionicons name="gift" size={28} color="#7C4DFF" />
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Features Pills */}
        <View style={styles.pillsContainer}>
          <View style={styles.pill}>
            <Ionicons name="leaf" size={16} color="#00D4AA" />
            <Text style={styles.pillText}>Premium cotton</Text>
          </View>
          <View style={styles.pill}>
            <Ionicons name="airplane" size={16} color="#FF3366" />
            <Text style={styles.pillText}>Free shipping</Text>
          </View>
          <View style={styles.pill}>
            <Ionicons name="close-circle" size={16} color="#7C4DFF" />
            <Text style={styles.pillText}>Cancel anytime</Text>
          </View>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
      
      {/* Floating Chat Button */}
      <ChatButton />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  scrollContent: {
    paddingBottom: 100,
  },
  heroSection: {
    minHeight: height * 0.55,
    paddingHorizontal: 24,
  },
  heroContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 40,
  },
  logoContainer: {
    marginBottom: 24,
  },
  logoIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#FF3366',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontSize: 52,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 8,
    marginBottom: -10,
  },
  brandNameAccent: {
    fontSize: 52,
    fontWeight: '900',
    color: '#FF3366',
    letterSpacing: 8,
    marginBottom: 16,
  },
  tagline: {
    fontSize: 16,
    color: '#666',
    letterSpacing: 2,
    marginBottom: 40,
    textTransform: 'uppercase',
  },
  ctaButton: {
    borderRadius: 30,
    overflow: 'hidden',
  },
  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 36,
    gap: 10,
  },
  ctaText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 24,
    backgroundColor: '#111',
    marginHorizontal: 16,
    marginTop: -30,
    borderRadius: 20,
    gap: 24,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#222',
  },
  section: {
    padding: 24,
    paddingTop: 32,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#666',
    letterSpacing: 3,
    marginBottom: 24,
  },
  stepsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  step: {
    alignItems: 'center',
    gap: 10,
  },
  stepIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  giftBanner: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
  },
  giftGradient: {
    padding: 24,
  },
  giftContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  giftTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  giftSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  giftIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    padding: 24,
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#151515',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#222',
  },
  pillText: {
    fontSize: 13,
    color: '#999',
    fontWeight: '500',
  },
  bottomPadding: {
    height: 20,
  },
});
