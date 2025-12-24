import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Alert, Share, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import ViewShot from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ShareStoryProps {
  visible: boolean;
  onClose: () => void;
  monthNumber?: number;
  size?: string;
  userName?: string;
}

// Story Templates
const STORY_TEMPLATES = [
  {
    id: 'unboxing',
    title: 'UNBOXING DAY',
    subtitle: 'Another mystery tee arrived!',
    emoji: '📦',
    gradient: ['#FF3366', '#FF6B6B'],
  },
  {
    id: 'reveal',
    title: 'THE REVEAL',
    subtitle: "Can't wait to see what's inside",
    emoji: '🎁',
    gradient: ['#7C4DFF', '#448AFF'],
  },
  {
    id: 'streak',
    title: 'MONTH',
    subtitle: 'Still getting surprised!',
    emoji: '🔥',
    gradient: ['#00D4AA', '#00B894'],
    showMonth: true,
  },
  {
    id: 'flex',
    title: 'NEW TEE DROP',
    subtitle: 'SURPRISEtee never disappoints',
    emoji: '👕',
    gradient: ['#FF3366', '#7C4DFF'],
  },
];

export default function ShareStory({ visible, onClose, monthNumber = 1, size = 'L', userName = '' }: ShareStoryProps) {
  const [selectedTemplate, setSelectedTemplate] = useState(0);
  const [saving, setSaving] = useState(false);
  const viewShotRef = useRef<ViewShot>(null);

  const currentTemplate = STORY_TEMPLATES[selectedTemplate];

  const captureAndShare = async (platform: 'instagram' | 'tiktok' | 'general') => {
    try {
      setSaving(true);
      
      // Request permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please allow access to save the image.');
        return;
      }

      // Capture the view as image
      if (viewShotRef.current) {
        const uri = await viewShotRef.current.capture?.();
        
        if (uri) {
          // Save to media library
          const asset = await MediaLibrary.createAssetAsync(uri);
          
          if (platform === 'instagram') {
            // Open Instagram Stories with the image
            const instagramUrl = Platform.select({
              ios: `instagram-stories://share?source_application=com.surprisetee.app`,
              android: `instagram://story-camera`,
            });
            
            const canOpen = await Linking.canOpenURL(instagramUrl || '');
            if (canOpen) {
              await Linking.openURL(instagramUrl || '');
              Alert.alert('Image saved!', 'Select the image from your gallery in Instagram Stories.');
            } else {
              // Fallback to sharing
              if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, {
                  mimeType: 'image/png',
                  dialogTitle: 'Share to Instagram',
                });
              }
            }
          } else if (platform === 'tiktok') {
            // TikTok doesn't have direct story sharing API, use general share
            if (await Sharing.isAvailableAsync()) {
              await Sharing.shareAsync(uri, {
                mimeType: 'image/png',
                dialogTitle: 'Share to TikTok',
              });
            }
          } else {
            // General share
            await Share.share({
              message: '🎁 Just got my SURPRISEtee! Mystery tees delivered monthly. Check it out at surprisetee.com',
            });
            
            if (await Sharing.isAvailableAsync()) {
              await Sharing.shareAsync(uri, {
                mimeType: 'image/png',
              });
            }
          }
        }
      }
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'Could not share. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveToGallery = async () => {
    try {
      setSaving(true);
      
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please allow access to save the image.');
        return;
      }

      if (viewShotRef.current) {
        const uri = await viewShotRef.current.capture?.();
        if (uri) {
          await MediaLibrary.createAssetAsync(uri);
          Alert.alert('Saved!', 'Story saved to your gallery. Share it anywhere!');
        }
      }
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Error', 'Could not save image.');
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Share Story</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Story Preview */}
      <View style={styles.previewContainer}>
        <ViewShot ref={viewShotRef} options={{ format: 'png', quality: 1.0 }}>
          <LinearGradient
            colors={currentTemplate.gradient as [string, string]}
            style={styles.storyCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            {/* Top branding */}
            <View style={styles.brandBar}>
              <View style={styles.brandLogo}>
                <Ionicons name="shirt" size={16} color="#FF3366" />
              </View>
              <Text style={styles.brandText}>SURPRISEtee</Text>
            </View>

            {/* Main content */}
            <View style={styles.storyContent}>
              <Text style={styles.storyEmoji}>{currentTemplate.emoji}</Text>
              <Text style={styles.storyTitle}>
                {currentTemplate.showMonth ? `MONTH ${monthNumber}` : currentTemplate.title}
              </Text>
              <Text style={styles.storySubtitle}>{currentTemplate.subtitle}</Text>
            </View>

            {/* Bottom CTA */}
            <View style={styles.storyCta}>
              <Text style={styles.ctaText}>surprisetee.com</Text>
            </View>
          </LinearGradient>
        </ViewShot>
      </View>

      {/* Template Selector */}
      <View style={styles.templateSelector}>
        {STORY_TEMPLATES.map((template, index) => (
          <TouchableOpacity
            key={template.id}
            style={[
              styles.templateThumb,
              selectedTemplate === index && styles.templateThumbSelected,
            ]}
            onPress={() => setSelectedTemplate(index)}
          >
            <LinearGradient
              colors={template.gradient as [string, string]}
              style={styles.templateThumbInner}
            >
              <Text style={styles.templateThumbEmoji}>{template.emoji}</Text>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </View>

      {/* Share Buttons */}
      <View style={styles.shareButtons}>
        <TouchableOpacity
          style={[styles.shareBtn, styles.instagramBtn]}
          onPress={() => captureAndShare('instagram')}
          disabled={saving}
        >
          <LinearGradient
            colors={['#833AB4', '#FD1D1D', '#F77737']}
            style={styles.shareBtnGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="logo-instagram" size={24} color="#FFFFFF" />
            <Text style={styles.shareBtnText}>Instagram</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.shareBtn, styles.tiktokBtn]}
          onPress={() => captureAndShare('tiktok')}
          disabled={saving}
        >
          <View style={styles.tiktokBtnInner}>
            <Ionicons name="musical-notes" size={24} color="#FFFFFF" />
            <Text style={styles.shareBtnText}>TikTok</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Secondary actions */}
      <View style={styles.secondaryActions}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={saveToGallery} disabled={saving}>
          <Ionicons name="download-outline" size={22} color="#FFFFFF" />
          <Text style={styles.secondaryBtnText}>Save to Gallery</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryBtn} onPress={() => captureAndShare('general')} disabled={saving}>
          <Ionicons name="share-outline" size={22} color="#FFFFFF" />
          <Text style={styles.secondaryBtnText}>More Options</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  previewContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  storyCard: {
    width: SCREEN_WIDTH * 0.65,
    aspectRatio: 9 / 16,
    borderRadius: 20,
    padding: 20,
    justifyContent: 'space-between',
  },
  brandBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandLogo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  storyContent: {
    alignItems: 'center',
  },
  storyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  storyTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 2,
  },
  storySubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginTop: 8,
  },
  storyCta: {
    alignItems: 'center',
  },
  ctaText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '600',
  },
  templateSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 32,
  },
  templateThumb: {
    width: 56,
    height: 56,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  templateThumbSelected: {
    borderColor: '#FFFFFF',
  },
  templateThumbInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  templateThumbEmoji: {
    fontSize: 24,
  },
  shareButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  shareBtn: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
  },
  instagramBtn: {},
  shareBtnGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tiktokBtn: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#333',
  },
  tiktokBtnInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    paddingHorizontal: 20,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: '#222',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
