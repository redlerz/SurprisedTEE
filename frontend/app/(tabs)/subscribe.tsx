import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { useStore } from '../../src/store/useStore';
import { api } from '../../src/services/api';
import { Size } from '../../src/types';

const SIZES: Size[] = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

const PLANS = [
  { key: 'starter', name: 'Starter', tees: 1, price: 29.99 },
  { key: 'regular', name: 'Regular', tees: 2, price: 44.99, popular: true },
  { key: 'super', name: 'Super', tees: 3, price: 69.99 },
];

const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || 'pk_live_51QsVndGGgXbUR659iqnMzARI34lsut0sQqr8JGIsr0XqPsQaVLOSsHpsZjXSPjz9ziYplvZWprFFFJ2Nn6peJelt008aYkkhNb';

export default function SubscribeScreen() {
  const { user, selectedSize, setSelectedSize, saveUserToStorage } = useStore();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentClientSecret, setPaymentClientSecret] = useState('');
  const initialLoadDone = useRef(false);
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');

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
    setLoading(false);
    setShowPaymentModal(false);
    setPaymentClientSecret('');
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
      
      const { client_secret } = await api.createPaymentIntent(
        amountInCents,
        `SURPRISEtee ${plan.name} subscription`
      );
      
      setPaymentClientSecret(client_secret);
      setShowPaymentModal(true);
    } catch (error) {
      console.error('Payment init error:', error);
      Alert.alert('Error', 'Could not initialize payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = async () => {
    setShowPaymentModal(false);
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
      Alert.alert('Error', 'Payment received but failed to create subscription. Please contact support.');
    } finally {
      setLoading(false);
    }
  };

  const getStripeCheckoutHTML = () => {
    const plan = PLANS.find(p => p.key === selectedPlan);
    return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <script src="https://js.stripe.com/v3/"></script>
  <style>
    * { box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      margin: 0; 
      padding: 20px; 
      background: #0a0a0a; 
      color: #fff;
      min-height: 100vh;
    }
    .header {
      text-align: center;
      margin-bottom: 24px;
    }
    .header h2 {
      margin: 0 0 8px 0;
      font-size: 24px;
      font-weight: 800;
    }
    .header p {
      margin: 0;
      color: #666;
      font-size: 14px;
    }
    .amount {
      color: #00D4AA;
      font-size: 32px;
      font-weight: 800;
      margin: 16px 0;
    }
    #payment-form {
      max-width: 400px;
      margin: 0 auto;
    }
    #payment-element {
      margin-bottom: 24px;
    }
    #submit {
      width: 100%;
      padding: 16px;
      background: linear-gradient(90deg, #00D4AA, #00B894);
      color: white;
      border: none;
      border-radius: 28px;
      font-size: 17px;
      font-weight: 700;
      cursor: pointer;
    }
    #submit:disabled {
      opacity: 0.6;
    }
    #error-message {
      color: #FF3366;
      margin-top: 16px;
      text-align: center;
      font-size: 14px;
    }
    .spinner {
      display: inline-block;
      width: 20px;
      height: 20px;
      border: 2px solid #fff;
      border-radius: 50%;
      border-top-color: transparent;
      animation: spin 1s linear infinite;
      margin-right: 8px;
      vertical-align: middle;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .cancel-btn {
      display: block;
      width: 100%;
      padding: 14px;
      margin-top: 12px;
      background: transparent;
      color: #666;
      border: 2px solid #333;
      border-radius: 28px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <h2>Complete Payment</h2>
    <p>${plan?.name} Plan - ${plan?.tees} tee${plan?.tees! > 1 ? 's' : ''}/month</p>
    <div class="amount">$${plan?.price}</div>
  </div>
  
  <form id="payment-form">
    <div id="payment-element"></div>
    <button id="submit" type="submit">
      <span id="button-text">Pay Now</span>
    </button>
    <div id="error-message"></div>
  </form>
  
  <button class="cancel-btn" onclick="window.ReactNativeWebView.postMessage('CANCEL')">Cancel</button>

  <script>
    const stripe = Stripe('${STRIPE_PUBLISHABLE_KEY}');
    const clientSecret = '${paymentClientSecret}';
    
    const appearance = {
      theme: 'night',
      variables: {
        colorPrimary: '#FF3366',
        colorBackground: '#151515',
        colorText: '#ffffff',
        colorDanger: '#FF3366',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        borderRadius: '14px',
      },
      rules: {
        '.Input': {
          backgroundColor: '#151515',
          border: '1px solid #333',
        },
        '.Input:focus': {
          border: '1px solid #FF3366',
        },
        '.Label': {
          color: '#999',
        }
      }
    };
    
    const elements = stripe.elements({ clientSecret, appearance });
    const paymentElement = elements.create('payment');
    paymentElement.mount('#payment-element');
    
    const form = document.getElementById('payment-form');
    const submitBtn = document.getElementById('submit');
    const buttonText = document.getElementById('button-text');
    const errorMessage = document.getElementById('error-message');
    
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      submitBtn.disabled = true;
      buttonText.innerHTML = '<span class="spinner"></span>Processing...';
      errorMessage.textContent = '';
      
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: 'https://surprisetee.com/success',
          receipt_email: '${email}',
        },
        redirect: 'if_required',
      });
      
      if (error) {
        errorMessage.textContent = error.message;
        submitBtn.disabled = false;
        buttonText.textContent = 'Pay Now';
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        window.ReactNativeWebView.postMessage('SUCCESS');
      } else {
        errorMessage.textContent = 'Payment processing. Please wait...';
      }
    });
  </script>
</body>
</html>
    `;
  };

  const handleWebViewMessage = (event: any) => {
    const message = event.nativeEvent.data;
    if (message === 'SUCCESS') {
      handlePaymentSuccess();
    } else if (message === 'CANCEL') {
      setShowPaymentModal(false);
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
                  {step === 4 && <Ionicons name="lock-closed" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />}
                  <Text style={styles.continueText}>{getButtonText()}</Text>
                  {!loading && step < 4 && <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Payment Modal with WebView */}
      <Modal
        visible={showPaymentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalContainer}>
          <SafeAreaView style={styles.modalSafeArea}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowPaymentModal(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Secure Checkout</Text>
              <View style={{ width: 40 }} />
            </View>
            
            {paymentClientSecret ? (
              <WebView
                source={{ html: getStripeCheckoutHTML() }}
                style={styles.webview}
                onMessage={handleWebViewMessage}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                startInLoadingState={true}
                renderLoading={() => (
                  <View style={styles.webviewLoading}>
                    <ActivityIndicator size="large" color="#FF3366" />
                    <Text style={styles.webviewLoadingText}>Loading payment form...</Text>
                  </View>
                )}
              />
            ) : (
              <View style={styles.webviewLoading}>
                <ActivityIndicator size="large" color="#FF3366" />
              </View>
            )}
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
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  modalSafeArea: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  modalCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  webview: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  webviewLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0a0a0a',
  },
  webviewLoadingText: {
    color: '#666',
    marginTop: 16,
    fontSize: 14,
  },
});
