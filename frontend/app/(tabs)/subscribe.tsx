import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { useStore } from '../../src/store/useStore';
import { api } from '../../src/services/api';
import { Size } from '../../src/types';

const SIZES: Size[] = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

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
  const initialLoadDone = useRef(false);
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (user && !initialLoadDone.current) {
      initialLoadDone.current = true;
      setName(user.name || '');
      setEmail(user.email || '');
      setAddress(user.address_line1 || '');
      setCity(user.city || '');
      setState(user.state || '');
      setZipCode(user.zip_code || '');
      if (user.preferred_size) setSelectedSize(user.preferred_size as Size);
    }
  }, []);

  // Listen for deep link return from Stripe
  useEffect(() => {
    const handleDeepLink = async (event: { url: string }) => {
      if (event.url.includes('payment-success')) {
        // Extract session_id from URL
        const url = new URL(event.url.replace('surprisetee://', 'https://'));
        const sessionId = url.searchParams.get('session_id');
        
        if (sessionId) {
          await handlePaymentSuccess(sessionId);
        }
      }
    };

    const subscription = Linking.addEventListener('url', handleDeepLink);
    return () => subscription.remove();
  }, [selectedPlan, name, email, address, city, state, zipCode, selectedSize]);

  const resetForm = () => {
    setStep(1);
    setSelectedPlan(null);
    setLoading(false);
  };

  const handleContinue = async () => {
    if (step === 1 && !selectedPlan) {
      Alert.alert('Pick a plan', 'Select how many tees you want per month.');
      return;
    }
    if (step === 3) {
      // Validate all fields
      const newErrors: Record<string, boolean> = {};
      if (!name.trim()) newErrors.name = true;
      if (!email.trim() || !email.includes('@')) newErrors.email = true;
      if (!address.trim()) newErrors.address = true;
      if (!city.trim()) newErrors.city = true;
      if (!state.trim()) newErrors.state = true;
      if (!zipCode.trim() || zipCode.length < 5) newErrors.zipCode = true;
      
      setErrors(newErrors);
      
      if (Object.keys(newErrors).length > 0) {
        return; // Don't proceed, show errors
      }
      setStep(4);
      return;
    }
    if (step === 4) {
      await initiatePayment();
      return;
    }
    setStep(step + 1);
  };

  const initiatePayment = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    
    try {
      const plan = PLANS.find(p => p.key === selectedPlan)!;
      const amountInCents = Math.round(plan.price * 100);
      
      // Create checkout session
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL || ''}/api/create-checkout-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountInCents,
          plan_name: plan.name,
          plan_tees: plan.tees,
          size: selectedSize,
          customer_email: email,
          customer_name: name,
          success_url: 'https://surprisetee.com/success',
          cancel_url: 'https://surprisetee.com/cancel',
        }),
      });
      
      const data = await response.json();
      
      if (data.checkout_url) {
        // Open Stripe Checkout in browser
        const result = await WebBrowser.openBrowserAsync(data.checkout_url, {
          dismissButtonStyle: 'close',
          presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
        });
        
        // When browser closes, check if payment was completed
        if (result.type === 'cancel' || result.type === 'dismiss') {
          // User closed browser - check session status
          await checkPaymentStatus(data.session_id);
        }
      } else {
        Alert.alert('Error', 'Could not create checkout session');
      }
    } catch (error) {
      console.error('Payment init error:', error);
      Alert.alert('Error', 'Could not initialize payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const checkPaymentStatus = async (sessionId: string) => {
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL || ''}/api/checkout-session/${sessionId}`);
      const data = await response.json();
      
      if (data.status === 'paid') {
        await handlePaymentSuccess(sessionId);
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
    }
  };

  const handlePaymentSuccess = async (sessionId: string) => {
    setLoading(true);
    
    try {
      // Create user and subscription after successful payment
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
      
      setStep(5);
    } catch (error) {
      console.error('Subscription error:', error);
      Alert.alert('Payment Received', 'Payment successful! Your subscription will be activated shortly.');
      setStep(5);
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
      
      {Object.keys(errors).length > 0 && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={18} color="#FF3366" />
          <Text style={styles.errorBannerText}>Please fill in all required fields</Text>
        </View>
      )}
      
      <View style={styles.form}>
        <View>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            value={name}
            onChangeText={(t) => { setName(t); setErrors(e => ({...e, name: false})); }}
            placeholder="Name *"
            placeholderTextColor="#444"
          />
          {errors.name && <Text style={styles.fieldError}>Name is required</Text>}
        </View>
        <View>
          <TextInput
            style={[styles.input, errors.email && styles.inputError]}
            value={email}
            onChangeText={(t) => { setEmail(t); setErrors(e => ({...e, email: false})); }}
            placeholder="Email *"
            placeholderTextColor="#444"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {errors.email && <Text style={styles.fieldError}>Valid email is required</Text>}
        </View>
        <View>
          <TextInput
            style={[styles.input, errors.address && styles.inputError]}
            value={address}
            onChangeText={(t) => { setAddress(t); setErrors(e => ({...e, address: false})); }}
            placeholder="Address *"
            placeholderTextColor="#444"
          />
          {errors.address && <Text style={styles.fieldError}>Address is required</Text>}
        </View>
        <View style={styles.row}>
          <View style={{ flex: 2 }}>
            <TextInput
              style={[styles.input, errors.city && styles.inputError]}
              value={city}
              onChangeText={(t) => { setCity(t); setErrors(e => ({...e, city: false})); }}
              placeholder="City *"
              placeholderTextColor="#444"
            />
            {errors.city && <Text style={styles.fieldError}>Required</Text>}
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <TextInput
              style={[styles.input, errors.state && styles.inputError]}
              value={state}
              onChangeText={(t) => { setState(t); setErrors(e => ({...e, state: false})); }}
              placeholder="ST *"
              placeholderTextColor="#444"
              maxLength={2}
              autoCapitalize="characters"
            />
            {errors.state && <Text style={styles.fieldError}>Required</Text>}
          </View>
        </View>
        <View>
          <TextInput
            style={[styles.input, { width: 120 }, errors.zipCode && styles.inputError]}
            value={zipCode}
            onChangeText={(t) => { setZipCode(t); setErrors(e => ({...e, zipCode: false})); }}
            placeholder="ZIP *"
            placeholderTextColor="#444"
            keyboardType="number-pad"
            maxLength={5}
          />
          {errors.zipCode && <Text style={styles.fieldError}>5-digit ZIP required</Text>}
        </View>
      </View>
    </KeyboardAvoidingView>
  );

  const renderStep4 = () => {
    const plan = PLANS.find(p => p.key === selectedPlan);
    return (
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>Confirm & Pay</Text>
        
        <View style={styles.orderCard}>
          <View style={styles.orderHeader}>
            <Ionicons name="shirt" size={32} color="#FF3366" />
            <View style={styles.orderInfo}>
              <Text style={styles.orderPlanName}>{plan?.name} Plan</Text>
              <Text style={styles.orderDetails}>{plan?.tees} tee{plan?.tees! > 1 ? 's' : ''}/month • Size {selectedSize}</Text>
            </View>
          </View>
          
          <View style={styles.orderDivider} />
          
          <View style={styles.orderRow}>
            <Text style={styles.orderLabel}>Shipping to</Text>
            <Text style={styles.orderValue}>{city}, {state}</Text>
          </View>
          
          <View style={styles.orderRow}>
            <Text style={styles.orderLabel}>Email</Text>
            <Text style={styles.orderValue}>{email}</Text>
          </View>
          
          <View style={styles.orderDivider} />
          
          <View style={styles.orderRow}>
            <Text style={styles.orderTotalLabel}>Monthly Total</Text>
            <Text style={styles.orderTotalPrice}>${plan?.price}</Text>
          </View>
        </View>
        
        <View style={styles.secureNote}>
          <Ionicons name="lock-closed" size={16} color="#00D4AA" />
          <Text style={styles.secureNoteText}>Secure payment via Stripe</Text>
        </View>

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#FF3366" />
            <Text style={styles.loadingText}>Opening payment...</Text>
          </View>
        )}
      </View>
    );
  };

  const renderStep5 = () => {
    const plan = PLANS.find(p => p.key === selectedPlan);
    return (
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
              {plan?.tees} tee{plan?.tees! > 1 ? 's' : ''}/month
            </Text>
          </View>
          <View style={styles.successRow}>
            <Ionicons name="resize" size={22} color="#7C4DFF" />
            <Text style={styles.successDetailText}>Size {selectedSize}</Text>
          </View>
          <View style={styles.successRow}>
            <Ionicons name="mail" size={22} color="#00D4AA" />
            <Text style={styles.successDetailText}>Confirmation sent to {email}</Text>
          </View>
        </View>
        
        <TouchableOpacity 
          style={styles.doneButton}
          onPress={resetForm}
        >
          <Text style={styles.doneButtonText}>Done</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const getButtonText = () => {
    if (loading) return 'Opening Stripe...';
    switch (step) {
      case 3: return 'Review Order';
      case 4: return `Pay $${PLANS.find(p => p.key === selectedPlan)?.price}`;
      default: return 'Next';
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            {step < 5 && (
              <View style={styles.progressBar}>
                {[1, 2, 3, 4].map((s) => (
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
          {step === 5 && renderStep5()}

          {step < 5 && (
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
                  colors={step === 4 ? ['#00D4AA', '#00B894'] : ['#FF3366', '#FF6B6B']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.continueGradient}
                >
                  {step === 4 && !loading && <Ionicons name="lock-closed" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />}
                  {loading && <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />}
                  <Text style={styles.continueText}>{getButtonText()}</Text>
                  {!loading && step < 4 && <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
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
    top: -8,
    backgroundColor: '#FF3366',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  popularText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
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
    gap: 10,
  },
  sizeButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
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
    fontSize: 14,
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
  inputError: {
    borderColor: '#FF3366',
    borderWidth: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FF336620',
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  errorBannerText: {
    color: '#FF3366',
    fontSize: 14,
    fontWeight: '500',
  },
  fieldError: {
    color: '#FF3366',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  row: {
    flexDirection: 'row',
  },
  orderCard: {
    backgroundColor: '#151515',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#222',
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  orderInfo: {
    marginLeft: 16,
  },
  orderPlanName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  orderDetails: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  orderDivider: {
    height: 1,
    backgroundColor: '#222',
    marginVertical: 16,
  },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  orderLabel: {
    fontSize: 14,
    color: '#666',
  },
  orderValue: {
    fontSize: 14,
    color: '#FFFFFF',
  },
  orderTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  orderTotalPrice: {
    fontSize: 24,
    fontWeight: '800',
    color: '#00D4AA',
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
  },
  secureNoteText: {
    fontSize: 13,
    color: '#666',
  },
  loadingOverlay: {
    marginTop: 20,
    alignItems: 'center',
  },
  loadingText: {
    color: '#666',
    marginTop: 12,
    fontSize: 14,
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
    opacity: 0.8,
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
