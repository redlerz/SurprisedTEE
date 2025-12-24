import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../src/store/useStore';
import { api } from '../../src/services/api';
import { Button } from '../../src/components/Button';
import { SizeSelector } from '../../src/components/SizeSelector';
import { Size, Subscription } from '../../src/types';

export default function ProfileScreen() {
  const { user, clearUser, saveUserToStorage, selectedSize, setSelectedSize, subscriptions, setSubscriptions } = useStore();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [redeemCode, setRedeemCode] = useState('');
  const [showRedeem, setShowRedeem] = useState(false);
  
  // Edit form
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
      if (user.preferred_size) {
        setSelectedSize(user.preferred_size as Size);
      }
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
        name,
        email,
        address_line1: address,
        city,
        state,
        zip_code: zipCode,
        preferred_size: selectedSize,
      }) as any;
      
      await saveUserToStorage(updatedUser);
      setEditing(false);
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async () => {
    if (!user || !redeemCode.trim()) {
      Alert.alert('Enter Code', 'Please enter a gift card code.');
      return;
    }
    
    setLoading(true);
    try {
      await api.redeemGiftCard(redeemCode.trim(), user.id);
      Alert.alert('Success!', 'Gift card redeemed successfully! Your subscription is now active.');
      setRedeemCode('');
      setShowRedeem(false);
      loadSubscriptions();
    } catch (error: any) {
      console.error('Redeem error:', error);
      Alert.alert('Error', error.message || 'Invalid or already redeemed gift card.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: clearUser },
      ]
    );
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Profile</Text>
          </View>
          
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="person-circle" size={80} color="#E0E0E0" />
            </View>
            <Text style={styles.emptyTitle}>No Account Yet</Text>
            <Text style={styles.emptyText}>
              Subscribe to a plan or redeem a gift card to create your profile.
            </Text>
            
            {/* Redeem Gift Card Section */}
            <View style={styles.redeemSection}>
              <Text style={styles.redeemTitle}>Have a Gift Card?</Text>
              <View style={styles.redeemInputRow}>
                <TextInput
                  style={styles.redeemInput}
                  value={redeemCode}
                  onChangeText={setRedeemCode}
                  placeholder="Enter gift code"
                  placeholderTextColor="#999"
                  autoCapitalize="characters"
                />
              </View>
              <Button
                title="Redeem Gift Card"
                onPress={() => {
                  if (!redeemCode.trim()) {
                    Alert.alert('Enter Code', 'Please enter a gift card code.');
                    return;
                  }
                  Alert.alert(
                    'Create Account',
                    'To redeem a gift card, please subscribe first or enter your email.',
                    [{ text: 'OK' }]
                  );
                }}
                variant="secondary"
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
          {!editing && (
            <TouchableOpacity onPress={() => setEditing(true)} style={styles.editButton}>
              <Ionicons name="pencil" size={20} color="#1A1A2E" />
            </TouchableOpacity>
          )}
        </View>

        {/* Profile Info */}
        <View style={styles.section}>
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {name.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{name}</Text>
              <Text style={styles.profileEmail}>{email}</Text>
            </View>
          </View>

          {editing ? (
            <View style={styles.editForm}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Your name"
                  placeholderTextColor="#999"
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email"
                  placeholderTextColor="#999"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Address</Text>
                <TextInput
                  style={styles.input}
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Street address"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 2 }]}>
                  <Text style={styles.inputLabel}>City</Text>
                  <TextInput
                    style={styles.input}
                    value={city}
                    onChangeText={setCity}
                    placeholder="City"
                    placeholderTextColor="#999"
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 1, marginLeft: 12 }]}>
                  <Text style={styles.inputLabel}>State</Text>
                  <TextInput
                    style={styles.input}
                    value={state}
                    onChangeText={setState}
                    placeholder="ST"
                    placeholderTextColor="#999"
                    maxLength={2}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>ZIP Code</Text>
                <TextInput
                  style={styles.input}
                  value={zipCode}
                  onChangeText={setZipCode}
                  placeholder="ZIP"
                  placeholderTextColor="#999"
                  keyboardType="number-pad"
                  maxLength={5}
                />
              </View>

              <SizeSelector
                selectedSize={selectedSize}
                onSelect={setSelectedSize}
              />

              <View style={styles.editButtons}>
                <Button
                  title="Cancel"
                  onPress={() => setEditing(false)}
                  variant="outline"
                  style={{ flex: 1, marginRight: 12 }}
                />
                <Button
                  title="Save"
                  onPress={handleSave}
                  loading={loading}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          ) : (
            <View style={styles.detailsList}>
              <View style={styles.detailItem}>
                <Ionicons name="location" size={20} color="#666" />
                <Text style={styles.detailText}>
                  {address ? `${address}, ${city}, ${state} ${zipCode}` : 'No address saved'}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="resize" size={20} color="#666" />
                <Text style={styles.detailText}>Size: {selectedSize}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Subscriptions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Subscriptions</Text>
          
          {subscriptions.length > 0 ? (
            subscriptions.map((sub) => (
              <View key={sub.id} style={styles.subscriptionCard}>
                <View style={styles.subscriptionHeader}>
                  <Ionicons name="shirt" size={24} color="#1A1A2E" />
                  <View style={styles.subscriptionInfo}>
                    <Text style={styles.subscriptionName}>
                      {sub.plan_name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} Plan
                    </Text>
                    <Text style={styles.subscriptionDetails}>
                      {sub.tees_per_month} tee(s)/month • Size {sub.size}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: sub.status === 'active' ? '#E8F5E9' : '#FFF3E0' }
                  ]}>
                    <Text style={[
                      styles.statusText,
                      { color: sub.status === 'active' ? '#4CAF50' : '#FF9800' }
                    ]}>
                      {sub.status}
                    </Text>
                  </View>
                </View>
                {sub.price_monthly > 0 && (
                  <Text style={styles.subscriptionPrice}>
                    ${sub.price_monthly.toFixed(2)}/month
                  </Text>
                )}
              </View>
            ))
          ) : (
            <View style={styles.noSubs}>
              <Text style={styles.noSubsText}>No active subscriptions</Text>
            </View>
          )}
        </View>

        {/* Redeem Gift Card */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.redeemButton}
            onPress={() => setShowRedeem(!showRedeem)}
          >
            <Ionicons name="gift" size={24} color="#FF6B6B" />
            <Text style={styles.redeemButtonText}>Redeem Gift Card</Text>
            <Ionicons name={showRedeem ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
          </TouchableOpacity>
          
          {showRedeem && (
            <View style={styles.redeemForm}>
              <TextInput
                style={styles.input}
                value={redeemCode}
                onChangeText={setRedeemCode}
                placeholder="Enter gift card code (e.g., TEE-XXXXXXXX)"
                placeholderTextColor="#999"
                autoCapitalize="characters"
              />
              <Button
                title="Redeem"
                onPress={handleRedeem}
                loading={loading}
                variant="secondary"
                style={{ marginTop: 12 }}
              />
            </View>
          )}
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out" size={20} color="#FF5252" />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A2E',
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    padding: 24,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 16,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#1A1A2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  profileInfo: {
    marginLeft: 16,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  profileEmail: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  detailsList: {
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailText: {
    fontSize: 15,
    color: '#333',
    flex: 1,
  },
  editForm: {
    gap: 12,
  },
  inputGroup: {
    marginBottom: 4,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1A1A2E',
  },
  row: {
    flexDirection: 'row',
  },
  editButtons: {
    flexDirection: 'row',
    marginTop: 16,
  },
  subscriptionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  subscriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subscriptionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  subscriptionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  subscriptionDetails: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  subscriptionPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A2E',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  noSubs: {
    padding: 24,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    alignItems: 'center',
  },
  noSubsText: {
    fontSize: 14,
    color: '#666',
  },
  redeemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  redeemButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  redeemForm: {
    marginTop: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF5252',
  },
  emptyState: {
    padding: 24,
    alignItems: 'center',
  },
  emptyIcon: {
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
  },
  redeemSection: {
    width: '100%',
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  redeemTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 16,
    textAlign: 'center',
  },
  redeemInputRow: {
    marginBottom: 16,
  },
  redeemInput: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1A1A2E',
    textAlign: 'center',
    letterSpacing: 2,
  },
  bottomPadding: {
    height: 32,
  },
});
