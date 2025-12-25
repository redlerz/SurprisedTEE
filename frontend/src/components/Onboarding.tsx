import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

interface OnboardingProps {
  onComplete: () => void;
}

interface SlideItem {
  id: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  bgGradient: [string, string];
  description: string;
}

const SLIDES: SlideItem[] = [
  {
    id: '1',
    title: 'Surprise',
    subtitle: 'Yourself',
    icon: 'gift',
    iconColor: '#FF3366',
    bgGradient: ['#0a0a0a', '#1a0a10'],
    description: 'Mystery tees delivered to your door every month',
  },
  {
    id: '2',
    title: 'You Pick Size',
    subtitle: 'We Pick Awesome',
    icon: 'resize',
    iconColor: '#7C4DFF',
    bgGradient: ['#0a0a0a', '#0a0a1a'],
    description: 'XS to 3XL — Perfect fit guaranteed',
  },
  {
    id: '3',
    title: 'No Boring',
    subtitle: 'Tees',
    icon: 'sparkles',
    iconColor: '#00D4AA',
    bgGradient: ['#0a0a0a', '#0a1a15'],
    description: 'Unique designs you won\'t find anywhere else',
  },
  {
    id: '4',
    title: 'Ready?',
    subtitle: '',
    icon: 'rocket',
    iconColor: '#FF3366',
    bgGradient: ['#0a0a0a', '#1a0a10'],
    description: 'Join thousands getting monthly surprises',
  },
];

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / width);
    if (index !== currentIndex && index >= 0 && index < SLIDES.length) {
      setCurrentIndex(index);
    }
  };

  const scrollToIndex = (index: number) => {
    scrollViewRef.current?.scrollTo({ x: index * width, animated: true });
  };

  const scrollToNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      scrollToIndex(currentIndex + 1);
    } else {
      onComplete();
    }
  };

  const renderSlide = (item: SlideItem, index: number) => {
    return (
      <View key={item.id} style={styles.slideWrapper}>
        <LinearGradient
          colors={item.bgGradient}
          style={styles.slide}
        >
          <View style={styles.slideContent}>
            {/* Icon with glow */}
            <View style={[styles.iconContainer]}>
              <View style={[styles.iconBg, { backgroundColor: item.iconColor + '20' }]}>
                <Ionicons name={item.icon} size={80} color={item.iconColor} />
              </View>
            </View>

            {/* Title */}
            <View style={styles.titleContainer}>
              <Text style={styles.title}>{item.title}</Text>
              {item.subtitle ? (
                <Text style={[styles.subtitle, { color: item.iconColor }]}>
                  {item.subtitle}
                </Text>
              ) : null}
            </View>

            {/* Description */}
            <Text style={styles.description}>{item.description}</Text>

            {/* CTA on last slide */}
            {index === SLIDES.length - 1 && (
              <TouchableOpacity
                style={styles.ctaButton}
                onPress={onComplete}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={['#FF3366', '#FF6B6B']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.ctaGradient}
                >
                  <Ionicons name="flash" size={24} color="#FFFFFF" />
                  <Text style={styles.ctaText}>DROP ME TEES</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>
        </LinearGradient>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Skip button */}
        <TouchableOpacity style={styles.skipButton} onPress={onComplete}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        {/* Slides */}
        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          decelerationRate="fast"
          snapToInterval={width}
          snapToAlignment="center"
          contentContainerStyle={styles.scrollContent}
        >
          {SLIDES.map((item, index) => renderSlide(item, index))}
        </ScrollView>

        {/* Bottom section */}
        <View style={styles.bottomSection}>
          {/* Dot indicators */}
          <View style={styles.dotsContainer}>
            {SLIDES.map((_, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => scrollToIndex(index)}
                style={[
                  styles.dot,
                  {
                    width: currentIndex === index ? 24 : 8,
                    backgroundColor: currentIndex === index ? '#FF3366' : '#444',
                  },
                ]}
              />
            ))}
          </View>

          {/* Next button (not on last slide) */}
          {currentIndex < SLIDES.length - 1 && (
            <TouchableOpacity
              style={styles.nextButton}
              onPress={scrollToNext}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-forward" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  safeArea: {
    flex: 1,
  },
  skipButton: {
    position: 'absolute',
    top: 16,
    right: 24,
    zIndex: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  skipText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  scrollContent: {
    alignItems: 'center',
  },
  slideWrapper: {
    width: width,
    height: height * 0.8,
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slideContent: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconContainer: {
    marginBottom: 40,
  },
  iconBg: {
    width: 160,
    height: 160,
    borderRadius: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 38,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 38,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 1,
  },
  description: {
    fontSize: 18,
    color: '#888',
    textAlign: 'center',
    lineHeight: 26,
    marginTop: 8,
  },
  ctaButton: {
    marginTop: 48,
    borderRadius: 30,
    overflow: 'hidden',
  },
  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 36,
    gap: 12,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
  },
  bottomSection: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  nextButton: {
    position: 'absolute',
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF3366',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
