import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { api } from '../../src/services/api';
import { useStore } from '../../src/store/useStore';
import { Size } from '../../src/types';

const SIZES: Size[] = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

const GIFT_PLANS = [
  { key: '3_month', months: 3, tees: 3, price: 74.99, color: '#00D4AA', desc: '1 tee every month' },
  { key: '6_month', months: 6, tees: 6, price: 149.99, color: '#7C4DFF', desc: '1 tee every month' },
  { key: '12_month', months: 12, tees: 12, price: 249.99, color: '#FF3366', desc: '1 tee every month' },
];

export default function GiftScreen() {
  const { selectedSize, setSelectedSize } = useStore();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [giftCode, setGiftCode] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [message, setMessage] = useState('');

  const handleContinue = async () => {
    if (step === 1 && !selectedPlan) {
      Alert.alert('Pick a gift', 'Select a gift package.');
      return;
    }
    if (step === 3) {
      if (!recipientName || !senderName || !senderEmail) {
        Alert.alert('Missing info', 'Enter all required fields to continue.');
        return;
      }
      // Move to payment step
      setStep(4);
      return;
    }
    if (step === 4) {
      // Initiate payment
      await initiatePayment();
      return;
    }
    setStep(step + 1);
  };

  const initiatePayment = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    
    try {
      const plan = GIFT_PLANS.find(p => p.key === selectedPlan)!;
      const amountInCents = Math.round(plan.price * 100);
      
      // Create checkout session for gift card
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL || ''}/api/create-checkout-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountInCents,
          plan_name: `Gift Card - ${plan.months} months`,
          plan_tees: plan.tees,
          size: selectedSize,
          customer_email: senderEmail,
          customer_name: senderName,
          is_gift: true,
          gift_recipient: recipientName,
          gift_message: message,
          success_url: 'https://surprisetee.com/gift-success',
          cancel_url: 'https://surprisetee.com/gift-cancel',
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
          await checkPaymentAndCreateGift(data.session_id);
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

  const checkPaymentAndCreateGift = async (sessionId: string) => {
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL || ''}/api/checkout-session/${sessionId}`);
      const data = await response.json();
      
      if (data.status === 'paid') {
        await handlePurchase();
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
    }
  };

  const handlePurchase = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    try {
      const plan = GIFT_PLANS.find(p => p.key === selectedPlan)!;
      const result = await api.createGiftCard({
        plan_type: selectedPlan,
        months: plan.months,
        price: plan.price,
        recipient_name: recipientName,
        sender_name: senderName,
        message: message,
        size: selectedSize,
      }) as any;
      setGiftCode(result.code);
      setStep(5);
    } catch (error) {
      Alert.alert('Error', 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Pick a gift</Text>
      
      <View style={styles.giftsContainer}>
        {GIFT_PLANS.map((plan) => (
          <TouchableOpacity
            key={plan.key}
            style={[
              styles.giftCard,
              selectedPlan === plan.key && { borderColor: plan.color },
            ]}
            onPress={() => setSelectedPlan(plan.key)}
            activeOpacity={0.8}
          >
            <View style={[styles.giftIconCircle, { backgroundColor: plan.color + '20' }]}>
              <Ionicons name="gift" size={24} color={plan.color} />
            </View>
            <Text style={styles.giftMonths}>{plan.months}</Text>
            <Text style={styles.giftMonthsLabel}>months</Text>
            <Text style={styles.giftDesc}>{plan.desc}</Text>
            <Text style={[styles.giftPrice, { color: plan.color }]}>${plan.price}</Text>
            {selectedPlan === plan.key && (
              <View style={[styles.checkCircle, { backgroundColor: plan.color }]}>
                <Ionicons name="checkmark" size={14} color="#000" />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Their size?</Text>
      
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
      
      <View style={styles.hint}>
        <Ionicons name="bulb" size={18} color="#7C4DFF" />
        <Text style={styles.hintText}>Not sure? M fits most people</Text>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.stepContent}>
      <Text style={styles.stepTitle}>Gift details</Text>
      
      <View style={styles.form}>
        <TextInput
          style={styles.input}
          value={recipientName}
          onChangeText={setRecipientName}
          placeholder="To (their name)"
          placeholderTextColor="#444"
        />
        <TextInput
          style={styles.input}
          value={senderName}
          onChangeText={setSenderName}
          placeholder="From (your name)"
          placeholderTextColor="#444"
        />
        <TextInput
          style={[styles.input, styles.textArea]}
          value={message}
          onChangeText={setMessage}
          placeholder="Add a message (optional)"
          placeholderTextColor="#444"
          multiline
          numberOfLines={3}
        />
        <TextInput
          style={styles.input}
          value={senderEmail}
          onChangeText={setSenderEmail}
          placeholder="Your email (for receipt)"
          placeholderTextColor="#444"
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>
    </KeyboardAvoidingView>
  );

  const renderStep4 = () => {
    const plan = GIFT_PLANS.find(p => p.key === selectedPlan);
    return (
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>Confirm & Pay</Text>
        
        <View style={styles.orderCard}>
          <View style={styles.orderHeader}>
            <Ionicons name="gift" size={32} color={plan?.color} />
            <View style={styles.orderInfo}>
              <Text style={styles.orderPlanName}>{plan?.months} Month Gift</Text>
              <Text style={styles.orderDetails}>{plan?.tees} tees • Size {selectedSize}</Text>
            </View>
          </View>
          
          <View style={styles.orderDivider} />
          
          <View style={styles.orderRow}>
            <Text style={styles.orderLabel}>For</Text>
            <Text style={styles.orderValue}>{recipientName}</Text>
          </View>
          
          <View style={styles.orderRow}>
            <Text style={styles.orderLabel}>From</Text>
            <Text style={styles.orderValue}>{senderName}</Text>
          </View>
          
          <View style={styles.orderDivider} />
          
          <View style={styles.orderRow}>
            <Text style={styles.orderTotalLabel}>Total</Text>
            <Text style={styles.orderTotalPrice}>${plan?.price}</Text>
          </View>
        </View>
        
        <View style={styles.secureNote}>
          <Ionicons name="lock-closed" size={16} color="#00D4AA" />
          <Text style={styles.secureNoteText}>Secure payment via Stripe</Text>
        </View>

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#7C4DFF" />
            <Text style={styles.loadingText}>Opening payment...</Text>
          </View>
        )}
      </View>
    );
  };

  const renderStep5 = () => {
    const plan = GIFT_PLANS.find(p => p.key === selectedPlan);
    return (
      <View style={styles.successContainer}>
        <View style={[styles.successIconBg, { backgroundColor: plan?.color + '20' }]}>
          <Ionicons name="gift" size={50} color={plan?.color} />
        </View>
        <Text style={styles.successTitle}>Gift ready!</Text>
        
        <View style={styles.codeCard}>
          <Text style={styles.codeLabel}>GIFT CODE</Text>
          <Text style={styles.codeText}>{giftCode}</Text>
          <Text style={styles.codeHint}>Share this with {recipientName}</Text>
        </View>
        
        <View style={styles.successDetails}>
          <Text style={styles.successDetailText}>{plan?.months} months • Size {selectedSize}</Text>
          <Text style={styles.successDetailText}>For {recipientName} from {senderName}</Text>
        </View>
        
        <TouchableOpacity 
          style={styles.doneButton}
          onPress={() => {
            setStep(1);
            setSelectedPlan(null);
            setRecipientName('');
            setSenderName('');
            setSenderEmail('');
            setMessage('');
            setGiftCode('');
          }}
        >
          <Text style={styles.doneButtonText}>Done</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const getButtonText = () => {
    if (loading) return 'Opening Stripe...';
    if (step === 4) {
      const plan = GIFT_PLANS.find(p => p.key === selectedPlan);
      return `Pay $${plan?.price}`;
    }
    return 'Next';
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
                  colors={step === 4 ? ['#00D4AA', '#00B894'] : ['#7C4DFF', '#448AFF']}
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
    backgroundColor: '#7C4DFF',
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
  giftsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  giftCard: {
    flex: 1,
    backgroundColor: '#151515',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#222',
    position: 'relative',
  },
  giftIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  giftMonths: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  giftMonthsLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  giftDesc: {
    fontSize: 10,
    color: '#555',
    marginBottom: 8,
  },
  giftPrice: {
    fontSize: 16,
    fontWeight: '700',
  },
  checkCircle: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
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
    borderColor: '#7C4DFF',
    backgroundColor: '#7C4DFF',
  },
  sizeText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#666',
  },
  sizeTextSelected: {
    color: '#FFFFFF',
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
  },
  hintText: {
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
  textArea: {
    minHeight: 90,
    textAlignVertical: 'top',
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
    paddingTop: 40,
  },
  successIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 24,
  },
  codeCard: {
    backgroundColor: '#151515',
    padding: 24,
    borderRadius: 20,
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#222',
  },
  codeLabel: {
    fontSize: 11,
    color: '#666',
    letterSpacing: 2,
    marginBottom: 8,
  },
  codeText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 2,
    marginBottom: 8,
  },
  codeHint: {
    fontSize: 13,
    color: '#666',
  },
  successDetails: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 32,
  },
  successDetailText: {
    fontSize: 15,
    color: '#999',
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
  // Payment confirmation styles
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
});
