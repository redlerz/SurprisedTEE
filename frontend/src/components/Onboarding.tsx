import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  FlatList,
  Animated,
  ViewToken,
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
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const viewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const scrollToNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      onComplete();
    }
  };

  const renderSlide = ({ item, index }: { item: SlideItem; index: number }) => {
    return (
      <LinearGradient
        colors={item.bgGradient}
        style={styles.slide}
      >
        <View style={styles.slideContent}>
          {/* Icon with glow */}
          <View style={[styles.iconContainer, { shadowColor: item.iconColor }]}>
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
        <FlatList
          ref={flatListRef}
          data={SLIDES}
          renderItem={renderSlide}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          onViewableItemsChanged={viewableItemsChanged}
          viewabilityConfig={viewConfig}
        />

        {/* Bottom section */}
        <View style={styles.bottomSection}>
          {/* Dot indicators */}
          <View style={styles.dotsContainer}>
            {SLIDES.map((_, index) => {
              const inputRange = [
                (index - 1) * width,
                index * width,
                (index + 1) * width,
              ];

              const dotWidth = scrollX.interpolate({
                inputRange,
                outputRange: [8, 24, 8],
                extrapolate: 'clamp',
              });

              const opacity = scrollX.interpolate({
                inputRange,
                outputRange: [0.3, 1, 0.3],
                extrapolate: 'clamp',
              });

              return (
                <Animated.View
                  key={index}
                  style={[
                    styles.dot,
                    {
                      width: dotWidth,
                      opacity,
                      backgroundColor:
                        index === currentIndex ? '#FF3366' : '#FFFFFF',
                    },
                  ]}
                />
              );
            })}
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
    top: 60,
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
  slide: {
    width,
    height: height * 0.85,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slideContent: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconContainer: {
    marginBottom: 40,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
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
    fontSize: 42,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 42,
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
