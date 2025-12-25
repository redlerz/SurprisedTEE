import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput, Modal, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as WebBrowser from 'expo-web-browser';
import { useStore } from '../../src/store/useStore';
import { api } from '../../src/services/api';
import { Size, Subscription } from '../../src/types';

const SIZES: Size[] = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

const TAWK_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    body { margin: 0; padding: 0; background: #0a0a0a; height: 100vh; }
  </style>
</head>
<body>
  <script type="text/javascript">
    var Tawk_API=Tawk_API||{}, Tawk_LoadStart=new Date();
    Tawk_API.onLoad = function(){ Tawk_API.maximize(); };
    (function(){
      var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
      s1.async=true;
      s1.src='https://embed.tawk.to/694c67969914c8197bb973a2/1jd9799t9';
      s1.charset='UTF-8';
      s1.setAttribute('crossorigin','*');
      s0.parentNode.insertBefore(s1,s0);
    })();
  </script>
</body>
</html>
`;

export default function ProfileScreen() {
  const { user, clearUser, saveUserToStorage, selectedSize, setSelectedSize, subscriptions, setSubscriptions } = useStore();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [redeemCode, setRedeemCode] = useState('');
  const [showRedeem, setShowRedeem] = useState(false);
  const [showChat, setShowChat] = useState(false);
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setAddress(user.address_line1 || '');
      setCity(user.city || '');
      setState(user.state || '');
      setZipCode(user.zip_code || '');
      if (user.preferred_size) setSelectedSize(user.preferred_size as Size);
      loadSubscriptions();
    }
  }, [user]);

  const loadSubscriptions = async () => {
    if (!user) return;
    try {
      const subs = await api.getUserSubscriptions(user.id) as Subscription[];
      setSubscriptions(subs);
    } catch (error) {
      console.error('Error loading subscriptions:', error);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const updatedUser = await api.updateUser(user.id, {
        name, email, address_line1: address, city, state, zip_code: zipCode, preferred_size: selectedSize,
      }) as any;
      await saveUserToStorage(updatedUser);
      setEditing(false);
      Alert.alert('Saved', 'Profile updated!');
    } catch (error) {
      Alert.alert('Error', 'Failed to update.');
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async () => {
    if (!user || !redeemCode.trim()) {
      Alert.alert('Enter code', 'Enter a gift card code.');
      return;
    }
    setLoading(true);
    try {
      await api.redeemGiftCard(redeemCode.trim(), user.id);
      Alert.alert('Redeemed!', 'Your subscription is now active.');
      setRedeemCode('');
      setShowRedeem(false);
      loadSubscriptions();
    } catch (error: any) {
      Alert.alert('Error', 'Invalid or used code.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = (sub: Subscription) => {
    Alert.alert(
      'Cancel Subscription',
      'Are you sure you want to cancel this subscription? You can resubscribe anytime.',
      [
        { text: 'Keep It', style: 'cancel' },
        { 
          text: 'Cancel Subscription', 
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await api.updateSubscriptionStatus(sub.id, 'cancelled');
              Alert.alert('Cancelled', 'Your subscription has been cancelled.');
              loadSubscriptions();
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel subscription.');
            } finally {
              setLoading(false);
            }
          }
        },
      ]
    );
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <SafeAreaView edges={['top']} style={styles.safeArea}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBg}>
                <Ionicons name="person" size={50} color="#333" />
              </View>
              <Text style={styles.emptyTitle}>No account yet</Text>
              <Text style={styles.emptyText}>Subscribe or redeem a gift to get started</Text>
              
              <View style={styles.redeemSection}>
                <Text style={styles.redeemTitle}>Have a gift code?</Text>
                <TextInput
                  style={styles.redeemInput}
                  value={redeemCode}
                  onChangeText={setRedeemCode}
                  placeholder="TEE-XXXXXXXX"
                  placeholderTextColor="#444"
                  autoCapitalize="characters"
                />
                <TouchableOpacity style={styles.redeemButton} onPress={() => Alert.alert('Subscribe first', 'Create an account by subscribing first.')}>
                  <LinearGradient
                    colors={['#7C4DFF', '#448AFF']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.redeemGradient}
                  >
                    <Text style={styles.redeemButtonText}>Redeem</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Support Section - Available even without login */}
              <View style={[styles.section, { width: '100%', marginTop: 24 }]}>
                <Text style={styles.sectionTitle}>NEED HELP?</Text>
                <TouchableOpacity 
                  style={styles.supportButton} 
                  onPress={() => {
                    if (Platform.OS === 'web') {
                      WebBrowser.openBrowserAsync('https://tawk.to/chat/694c67969914c8197bb973a2/1jd9799t9');
                    } else {
                      setShowChat(true);
                    }
                  }}
                >
                  <View style={styles.supportIconBg}>
                    <Ionicons name="chatbubbles" size={22} color="#00D4AA" />
                  </View>
                  <View style={styles.supportInfo}>
                    <Text style={styles.supportTitle}>Chat with us</Text>
                    <Text style={styles.supportDesc}>We typically reply within minutes</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#666" />
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>

        {/* Chat Modal */}
        <Modal
          visible={showChat}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowChat(false)}
        >
          <View style={styles.chatModalContainer}>
            <SafeAreaView style={styles.chatModalSafeArea}>
              <View style={styles.chatModalHeader}>
                <TouchableOpacity onPress={() => setShowChat(false)} style={styles.chatCloseBtn}>
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.chatModalTitle}>Support Chat</Text>
                <View style={{ width: 40 }} />
              </View>
              <WebView
                source={{ html: TAWK_HTML }}
                style={styles.chatWebview}
                javaScriptEnabled={true}
                domStorageEnabled={true}
              />
            </SafeAreaView>
          </View>
        </Modal>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={styles.profileName}>{name}</Text>
            <Text style={styles.profileEmail}>{email}</Text>
            
            {!editing && (
              <TouchableOpacity style={styles.editButton} onPress={() => setEditing(true)}>
                <Ionicons name="pencil" size={18} color="#FFFFFF" />
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>

          {editing ? (
            <View style={styles.editSection}>
              <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Name" placeholderTextColor="#444" />
              <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor="#444" keyboardType="email-address" autoCapitalize="none" />
              <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="Address" placeholderTextColor="#444" />
              <View style={styles.row}>
                <TextInput style={[styles.input, { flex: 2 }]} value={city} onChangeText={setCity} placeholder="City" placeholderTextColor="#444" />
                <TextInput style={[styles.input, { flex: 1, marginLeft: 12 }]} value={state} onChangeText={setState} placeholder="ST" placeholderTextColor="#444" maxLength={2} />
              </View>
              <TextInput style={[styles.input, { width: 120 }]} value={zipCode} onChangeText={setZipCode} placeholder="ZIP" placeholderTextColor="#444" keyboardType="number-pad" maxLength={5} />
              
              <Text style={styles.sectionLabel}>Size</Text>
              <View style={styles.sizesRow}>
                {SIZES.map((size) => (
                  <TouchableOpacity
                    key={size}
                    style={[styles.sizeChip, selectedSize === size && styles.sizeChipSelected]}
                    onPress={() => setSelectedSize(size)}
                  >
                    <Text style={[styles.sizeChipText, selectedSize === size && styles.sizeChipTextSelected]}>{size}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              <View style={styles.editActions}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => setEditing(false)}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={loading}>
                  <LinearGradient colors={['#FF3366', '#FF6B6B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveGradient}>
                    <Text style={styles.saveButtonText}>{loading ? 'Saving...' : 'Save'}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              {/* Subscriptions */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>SUBSCRIPTIONS</Text>
                {subscriptions.length > 0 ? (
                  subscriptions.map((sub) => (
                    <View key={sub.id} style={styles.subCard}>
                      <View style={styles.subHeader}>
                        <View style={styles.subIconBg}>
                          <Ionicons name="shirt" size={22} color={sub.status === 'active' ? '#FF3366' : '#666'} />
                        </View>
                        <View style={styles.subInfo}>
                          <Text style={styles.subName}>{sub.tees_per_month} tee{sub.tees_per_month > 1 ? 's' : ''}/mo • {sub.size}</Text>
                          <Text style={[styles.subStatus, sub.status === 'cancelled' && styles.subStatusCancelled]}>
                            {sub.status}
                          </Text>
                        </View>
                        {sub.price_monthly > 0 && (
                          <Text style={styles.subPrice}>${sub.price_monthly}</Text>
                        )}
                      </View>
                      {sub.status === 'active' && (
                        <TouchableOpacity 
                          style={styles.cancelSubButton}
                          onPress={() => handleCancelSubscription(sub)}
                        >
                          <Text style={styles.cancelSubText}>Cancel subscription</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyCardText}>No active subscriptions</Text>
                  </View>
                )}
              </View>

              {/* Redeem */}
              <View style={styles.section}>
                <TouchableOpacity style={styles.redeemToggle} onPress={() => setShowRedeem(!showRedeem)}>
                  <Ionicons name="gift" size={22} color="#7C4DFF" />
                  <Text style={styles.redeemToggleText}>Redeem gift card</Text>
                  <Ionicons name={showRedeem ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
                </TouchableOpacity>
                
                {showRedeem && (
                  <View style={styles.redeemForm}>
                    <TextInput
                      style={styles.input}
                      value={redeemCode}
                      onChangeText={setRedeemCode}
                      placeholder="TEE-XXXXXXXX"
                      placeholderTextColor="#444"
                      autoCapitalize="characters"
                    />
                    <TouchableOpacity style={styles.redeemSubmit} onPress={handleRedeem} disabled={loading}>
                      <Text style={styles.redeemSubmitText}>{loading ? 'Redeeming...' : 'Redeem'}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Share Section - Viral Feature */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>SHARE THE LOVE</Text>
                <TouchableOpacity 
                  style={styles.shareStoryButton} 
                  onPress={() => setShowShare(true)}
                >
                  <LinearGradient
                    colors={['#FF3366', '#7C4DFF']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.shareStoryGradient}
                  >
                    <View style={styles.shareStoryContent}>
                      <View style={styles.shareIconBg}>
                        <Ionicons name="share-social" size={22} color="#FFFFFF" />
                      </View>
                      <View style={styles.shareInfo}>
                        <Text style={styles.shareTitle}>Create Story</Text>
                        <Text style={styles.shareDesc}>Share to Instagram & TikTok</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.6)" />
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Support Section */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>SUPPORT</Text>
                <TouchableOpacity 
                  style={styles.supportButton} 
                  onPress={() => {
                    if (Platform.OS === 'web') {
                      WebBrowser.openBrowserAsync('https://tawk.to/chat/694c67969914c8197bb973a2/1jd9799t9');
                    } else {
                      setShowChat(true);
                    }
                  }}
                >
                  <View style={styles.supportIconBg}>
                    <Ionicons name="chatbubbles" size={22} color="#00D4AA" />
                  </View>
                  <View style={styles.supportInfo}>
                    <Text style={styles.supportTitle}>Chat with us</Text>
                    <Text style={styles.supportDesc}>We typically reply within minutes</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#666" />
                </TouchableOpacity>
              </View>

              {/* Logout */}
              <TouchableOpacity style={styles.logoutButton} onPress={() => Alert.alert('Log out?', '', [{ text: 'Cancel' }, { text: 'Log Out', style: 'destructive', onPress: clearUser }])}>
                <Ionicons name="log-out" size={20} color="#FF3366" />
                <Text style={styles.logoutText}>Log out</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Share Story Modal */}
      <Modal
        visible={showShare}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setShowShare(false)}
      >
        <ShareStory
          visible={showShare}
          onClose={() => setShowShare(false)}
          monthNumber={subscriptions.length > 0 ? subscriptions.length : 1}
          size={selectedSize}
          userName={name}
        />
      </Modal>

      {/* Chat Modal */}
      <Modal
        visible={showChat}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowChat(false)}
      >
        <View style={styles.chatModalContainer}>
          <SafeAreaView style={styles.chatModalSafeArea}>
            <View style={styles.chatModalHeader}>
              <TouchableOpacity onPress={() => setShowChat(false)} style={styles.chatCloseBtn}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.chatModalTitle}>Support Chat</Text>
              <View style={{ width: 40 }} />
            </View>
            <WebView
              source={{ html: TAWK_HTML }}
              style={styles.chatWebview}
              javaScriptEnabled={true}
              domStorageEnabled={true}
            />
          </SafeAreaView>
        </View>
      </Modal>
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
  scrollContent: {
    paddingBottom: 120,
  },
  profileHeader: {
    alignItems: 'center',
    padding: 24,
    paddingTop: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FF3366',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  profileName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#222',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  section: {
    padding: 20,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#666',
    letterSpacing: 2,
    marginBottom: 16,
  },
  subCard: {
    backgroundColor: '#151515',
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#222',
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subIconBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF336620',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subInfo: {
    flex: 1,
    marginLeft: 14,
  },
  subName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  subStatus: {
    fontSize: 13,
    color: '#00D4AA',
    marginTop: 2,
    textTransform: 'capitalize',
  },
  subStatusCancelled: {
    color: '#FF3366',
  },
  subPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cancelSubButton: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#222',
    alignItems: 'center',
  },
  cancelSubText: {
    fontSize: 13,
    color: '#666',
  },
  emptyCard: {
    backgroundColor: '#151515',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyCardText: {
    fontSize: 14,
    color: '#666',
  },
  redeemToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#151515',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  redeemToggleText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  redeemForm: {
    marginTop: 12,
    gap: 12,
  },
  redeemSubmit: {
    backgroundColor: '#7C4DFF',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  redeemSubmitText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 20,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FF3366',
  },
  emptyState: {
    alignItems: 'center',
    padding: 24,
    paddingTop: 60,
  },
  emptyIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#151515',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#666',
    marginBottom: 40,
  },
  redeemSection: {
    width: '100%',
    backgroundColor: '#151515',
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#222',
  },
  redeemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  redeemInput: {
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 14,
    padding: 16,
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 2,
    marginBottom: 16,
  },
  redeemButton: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  redeemGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  redeemButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  editSection: {
    padding: 20,
    gap: 14,
  },
  input: {
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 14,
    padding: 16,
    fontSize: 16,
    color: '#FFFFFF',
  },
  row: {
    flexDirection: 'row',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 8,
    marginBottom: 12,
  },
  sizesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sizeChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#222',
  },
  sizeChipSelected: {
    backgroundColor: '#FF3366',
  },
  sizeChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  sizeChipTextSelected: {
    color: '#FFFFFF',
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#333',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveButton: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  saveGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // Share Story Button Styles
  shareStoryButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  shareStoryGradient: {
    padding: 16,
  },
  shareStoryContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shareIconBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareInfo: {
    flex: 1,
    marginLeft: 14,
  },
  shareTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  shareDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
});
