import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useStripe } from '@stripe/stripe-react-native';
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
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const { user, selectedSize, setSelectedSize, saveUserToStorage } = useStore();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [paymentReady, setPaymentReady] = useState(false);
  const initialLoadDone = useRef(false);
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');

  // Only load user data once on mount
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

  const resetForm = () => {
    setStep(1);
    setSelectedPlan(null);
    setPaymentReady(false);
    setLoading(false);
  };

  const initializePaymentSheet = async () => {
    if (!selectedPlan || !email) return false;
    
    try {
      const plan = PLANS.find(p => p.key === selectedPlan)!;
      const amountInCents = Math.round(plan.price * 100);
      
      // Get payment sheet params from backend
      const { payment_intent, ephemeral_key, customer, publishable_key } = await api.createPaymentSheet(
        amountInCents,
        email,
        `SURPRISEtee ${plan.name} subscription`
      );
      
      // Initialize the payment sheet
      const { error } = await initPaymentSheet({
        merchantDisplayName: 'SURPRISEtee',
        customerId: customer,
        customerEphemeralKeySecret: ephemeral_key,
        paymentIntentClientSecret: payment_intent,
        allowsDelayedPaymentMethods: false,
        defaultBillingDetails: {
          name: name,
          email: email,
          address: {
            city: city,
            state: state,
            postalCode: zipCode,
            country: 'US',
          },
        },
        appearance: {
          colors: {
            primary: '#FF3366',
            background: '#0a0a0a',
            componentBackground: '#151515',
            componentText: '#FFFFFF',
            secondaryText: '#666666',
            componentBorder: '#222222',
            icon: '#FF3366',
          },
          shapes: {
            borderRadius: 14,
          },
        },
      });
      
      if (error) {
        console.error('PaymentSheet init error:', error);
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Payment init error:', error);
      return false;
    }
  };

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
      // Move to payment step and initialize payment sheet
      setStep(4);
      setLoading(true);
      const success = await initializePaymentSheet();
      setPaymentReady(success);
      setLoading(false);
      if (!success) {
        Alert.alert('Payment Error', 'Could not initialize payment. Please try again.');
      }
      return;
    }
    if (step === 4) {
      // Open payment sheet
      await handlePayment();
      return;
    }
    setStep(step + 1);
  };

  const handlePayment = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    
    try {
      // Present the payment sheet
      const { error } = await presentPaymentSheet();
      
      if (error) {
        if (error.code === 'Canceled') {
          // User cancelled - that's okay
          console.log('Payment cancelled by user');
        } else {
          Alert.alert('Payment Failed', error.message);
        }
        setLoading(false);
        return;
      }
      
      // Payment successful! Create user and subscription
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
      console.error('Payment error:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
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
          <Text style={styles.secureNoteText}>Secure payment powered by Stripe</Text>
        </View>
        
        {!paymentReady && !loading && (
          <View style={styles.loadingPayment}>
            <Text style={styles.loadingPaymentText}>Preparing payment...</Text>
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
    if (loading) return 'Processing...';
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
          {/* Header */}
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
                style={[styles.continueButton, (loading || (step === 4 && !paymentReady)) && styles.buttonDisabled]}
                onPress={handleContinue}
                disabled={loading || (step === 4 && !paymentReady)}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={step === 4 ? ['#00D4AA', '#00B894'] : ['#FF3366', '#FF6B6B']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.continueGradient}
                >
                  {step === 4 && <Ionicons name="lock-closed" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />}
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
  loadingPayment: {
    marginTop: 16,
    alignItems: 'center',
  },
  loadingPaymentText: {
    fontSize: 14,
    color: '#666',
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
