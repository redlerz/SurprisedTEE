import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../src/store/useStore';
import { api } from '../../src/services/api';
import { Size } from '../../src/types';

const SIZES: Size[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

const PLANS = [
  { key: 'starter', name: 'Starter', tees: 1, price: 29.99 },
  { key: 'regular', name: 'Regular', tees: 2, price: 44.99, popular: true },
  { key: 'super', name: 'Super', tees: 3, price: 69.99 },
];

export default function SubscribeScreen() {
  const { user, selectedSize, setSelectedSize, saveUserToStorage } = useStore();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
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
    }
  }, [user]);

  const handleContinue = async () => {
    if (step === 1 && !selectedPlan) {
      Alert.alert('Pick a plan', 'Select how many tees you want per month.');
      return;
    }
    if (step === 3) {
      if (!name || !email || !address || !city || !state || !zipCode) {
        Alert.alert('Missing info', 'Fill in all fields to continue.');
        return;
      }
      await handleCheckout();
      return;
    }
    setStep(step + 1);
  };

  const handleCheckout = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    try {
      const userData = {
        email, name, address_line1: address, city, state, zip_code: zipCode, preferred_size: selectedSize,
      };
      const createdUser = await api.createUser(userData) as any;
      await saveUserToStorage(createdUser);
      
      const plan = PLANS.find(p => p.key === selectedPlan)!;
      await api.createSubscription({
        user_id: createdUser.id,
        plan_name: selectedPlan,
        tees_per_month: plan.tees,
        size: selectedSize,
        price_monthly: plan.price,
      });
      setStep(4);
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>How many tees?</Text>
      
      <View style={styles.plansContainer}>
        {PLANS.map((plan) => (
          <TouchableOpacity
            key={plan.key}
            style={[
              styles.planCard,
              selectedPlan === plan.key && styles.planCardSelected,
            ]}
            onPress={() => setSelectedPlan(plan.key)}
            activeOpacity={0.8}
          >
            {plan.popular && (
              <View style={styles.popularBadge}>
                <Text style={styles.popularText}>POPULAR</Text>
              </View>
            )}
            <Text style={styles.planTees}>{plan.tees}</Text>
            <Text style={styles.planTeesLabel}>tee{plan.tees > 1 ? 's' : ''}/mo</Text>
            <Text style={styles.planPrice}>${plan.price}</Text>
            {selectedPlan === plan.key && (
              <View style={styles.checkCircle}>
                <Ionicons name="checkmark" size={16} color="#000" />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Your size?</Text>
      
      <View style={styles.sizesGrid}>
        {SIZES.map((size) => (
          <TouchableOpacity
            key={size}
            style={[
              styles.sizeButton,
              selectedSize === size && styles.sizeButtonSelected,
            ]}
            onPress={() => setSelectedSize(size)}
            activeOpacity={0.8}
          >
            <Text style={[
              styles.sizeText,
              selectedSize === size && styles.sizeTextSelected,
            ]}>
              {size}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <View style={styles.sizeHint}>
        <Ionicons name="information-circle" size={18} color="#666" />
        <Text style={styles.sizeHintText}>Unisex fit, true to size</Text>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.stepContent}>
      <Text style={styles.stepTitle}>Ship to?</Text>
      
      <View style={styles.form}>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Name"
          placeholderTextColor="#444"
        />
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor="#444"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          value={address}
          onChangeText={setAddress}
          placeholder="Address"
          placeholderTextColor="#444"
        />
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 2 }]}
            value={city}
            onChangeText={setCity}
            placeholder="City"
            placeholderTextColor="#444"
          />
          <TextInput
            style={[styles.input, { flex: 1, marginLeft: 12 }]}
            value={state}
            onChangeText={setState}
            placeholder="ST"
            placeholderTextColor="#444"
            maxLength={2}
            autoCapitalize="characters"
          />
        </View>
        <TextInput
          style={[styles.input, { width: 120 }]}
          value={zipCode}
          onChangeText={setZipCode}
          placeholder="ZIP"
          placeholderTextColor="#444"
          keyboardType="number-pad"
          maxLength={5}
        />
      </View>
      
      {selectedPlan && (
        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{PLANS.find(p => p.key === selectedPlan)?.tees} tee/mo • {selectedSize}</Text>
            <Text style={styles.summaryPrice}>${PLANS.find(p => p.key === selectedPlan)?.price}/mo</Text>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );

  const renderStep4 = () => (
    <View style={styles.successContainer}>
      <View style={styles.successIcon}>
        <Ionicons name="checkmark-circle" size={80} color="#00D4AA" />
      </View>
      <Text style={styles.successTitle}>You're in!</Text>
      <Text style={styles.successText}>Your first surprise drops soon</Text>
      
      <View style={styles.successDetails}>
        <View style={styles.successRow}>
          <Ionicons name="shirt" size={22} color="#FF3366" />
          <Text style={styles.successDetailText}>
            {PLANS.find(p => p.key === selectedPlan)?.tees} tee{PLANS.find(p => p.key === selectedPlan)?.tees! > 1 ? 's' : ''}/month
          </Text>
        </View>
        <View style={styles.successRow}>
          <Ionicons name="resize" size={22} color="#7C4DFF" />
          <Text style={styles.successDetailText}>Size {selectedSize}</Text>
        </View>
      </View>
      
      <TouchableOpacity 
        style={styles.doneButton}
        onPress={() => { setStep(1); setSelectedPlan(null); }}
      >
        <Text style={styles.doneButtonText}>Done</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            {step < 4 && (
              <View style={styles.progressBar}>
                {[1, 2, 3].map((s) => (
                  <View
                    key={s}
                    style={[
                      styles.progressDot,
                      s <= step && styles.progressDotActive,
                    ]}
                  />
                ))}
              </View>
            )}
          </View>

          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}

          {step < 4 && (
            <View style={styles.footer}>
              {step > 1 && (
                <TouchableOpacity style={styles.backButton} onPress={() => setStep(step - 1)}>
                  <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              )}
              <TouchableOpacity 
                style={[styles.continueButton, loading && styles.buttonDisabled]}
                onPress={handleContinue}
                disabled={loading}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={['#FF3366', '#FF6B6B']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.continueGradient}
                >
                  <Text style={styles.continueText}>
                    {loading ? 'Processing...' : step === 3 ? 'Subscribe' : 'Next'}
                  </Text>
                  {!loading && <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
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
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  progressBar: {
    flexDirection: 'row',
    gap: 8,
  },
  progressDot: {
    height: 4,
    flex: 1,
    borderRadius: 2,
    backgroundColor: '#222',
  },
  progressDotActive: {
    backgroundColor: '#FF3366',
  },
  stepContent: {
    padding: 20,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 32,
  },
  plansContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  planCard: {
    flex: 1,
    backgroundColor: '#151515',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#222',
    position: 'relative',
  },
  planCardSelected: {
    borderColor: '#FF3366',
    backgroundColor: '#1a1a1a',
  },
  popularBadge: {
    position: 'absolute',
    top: -10,
    backgroundColor: '#FF3366',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  popularText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  planTees: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 8,
  },
  planTeesLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 12,
  },
  planPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#00D4AA',
  },
  checkCircle: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FF3366',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sizesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  sizeButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#151515',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#222',
  },
  sizeButtonSelected: {
    borderColor: '#FF3366',
    backgroundColor: '#FF3366',
  },
  sizeText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#666',
  },
  sizeTextSelected: {
    color: '#FFFFFF',
  },
  sizeHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
  },
  sizeHintText: {
    fontSize: 14,
    color: '#666',
  },
  form: {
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
  summary: {
    marginTop: 24,
    padding: 20,
    backgroundColor: '#151515',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 15,
    color: '#999',
  },
  summaryPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#00D4AA',
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
  },
  backButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueButton: {
    flex: 1,
    borderRadius: 28,
    overflow: 'hidden',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  continueGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 8,
  },
  continueText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  successContainer: {
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
  },
  successIcon: {
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  successText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 40,
  },
  successDetails: {
    backgroundColor: '#151515',
    padding: 24,
    borderRadius: 20,
    width: '100%',
    gap: 16,
    marginBottom: 32,
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  successDetailText: {
    fontSize: 16,
    color: '#FFFFFF',
  },
  doneButton: {
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#333',
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
