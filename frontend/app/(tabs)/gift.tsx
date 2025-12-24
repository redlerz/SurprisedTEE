import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/services/api';
import { SizeSelector } from '../../src/components/SizeSelector';
import { GiftPlanCard } from '../../src/components/GiftPlanCard';
import { Button } from '../../src/components/Button';
import { Size, GiftPlan } from '../../src/types';
import { useStore } from '../../src/store/useStore';

const GIFT_PLANS: Record<string, GiftPlan & { color: string }> = {
  '3_month': {
    name: '3 Month Gift',
    months: 3,
    tees_total: 3,
    price: 74.99,
    description: '3 months of surprises (1 tee/month)',
    color: '#4CAF50',
  },
  '6_month': {
    name: '6 Month Gift',
    months: 6,
    tees_total: 6,
    price: 139.99,
    description: '6 months of surprises (1 tee/month)',
    color: '#2196F3',
  },
  '12_month': {
    name: '12 Month Gift',
    months: 12,
    tees_total: 12,
    price: 249.99,
    description: 'Full year of surprises (1 tee/month)',
    color: '#FF6B6B',
  },
};

export default function GiftScreen() {
  const { selectedSize, setSelectedSize } = useStore();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [step, setStep] = useState(1); // 1: Plan, 2: Size, 3: Details, 4: Success
  const [loading, setLoading] = useState(false);
  const [giftCode, setGiftCode] = useState('');
  
  // Gift form
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [senderName, setSenderName] = useState('');
  const [message, setMessage] = useState('');

  const handleContinue = async () => {
    if (step === 1 && !selectedPlan) {
      Alert.alert('Select a Gift', 'Please select a gift package to continue.');
      return;
    }
    
    if (step === 3) {
      if (!recipientName || !senderName) {
        Alert.alert('Missing Information', 'Please enter recipient and sender names.');
        return;
      }
      await handlePurchase();
      return;
    }
    
    setStep(step + 1);
  };

  const handlePurchase = async () => {
    if (!selectedPlan) return;
    
    setLoading(true);
    try {
      const plan = GIFT_PLANS[selectedPlan];
      const giftData = {
        plan_type: selectedPlan,
        months: plan.months,
        price: plan.price,
        recipient_name: recipientName,
        recipient_email: recipientEmail,
        sender_name: senderName,
        message: message,
        size: selectedSize,
      };
      
      const result = await api.createGiftCard(giftData) as any;
      setGiftCode(result.code);
      setStep(4);
    } catch (error) {
      console.error('Gift purchase error:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View>
      <Text style={styles.stepTitle}>Choose a Gift Package</Text>
      <Text style={styles.stepSubtitle}>Give the gift of surprise tees!</Text>
      
      {Object.entries(GIFT_PLANS).map(([key, plan]) => (
        <GiftPlanCard
          key={key}
          title={plan.name}
          price={plan.price}
          months={plan.months}
          teesTotal={plan.tees_total}
          description={plan.description}
          isSelected={selectedPlan === key}
          onSelect={() => setSelectedPlan(key)}
          color={plan.color}
        />
      ))}
    </View>
  );

  const renderStep2 = () => (
    <View>
      <Text style={styles.stepTitle}>Recipient's Size</Text>
      <Text style={styles.stepSubtitle}>What size should we send?</Text>
      
      <SizeSelector
        selectedSize={selectedSize}
        onSelect={setSelectedSize}
      />
      
      <View style={styles.tip}>
        <Ionicons name="bulb" size={20} color="#FF9800" />
        <Text style={styles.tipText}>Not sure? Size M fits most people comfortably!</Text>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Text style={styles.stepTitle}>Gift Details</Text>
      <Text style={styles.stepSubtitle}>Add a personal touch to your gift</Text>
      
      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Recipient's Name *</Text>
          <TextInput
            style={styles.input}
            value={recipientName}
            onChangeText={setRecipientName}
            placeholder="Who's receiving this gift?"
            placeholderTextColor="#999"
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Recipient's Email (optional)</Text>
          <TextInput
            style={styles.input}
            value={recipientEmail}
            onChangeText={setRecipientEmail}
            placeholder="We'll send them the gift code"
            placeholderTextColor="#999"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Your Name *</Text>
          <TextInput
            style={styles.input}
            value={senderName}
            onChangeText={setSenderName}
            placeholder="From..."
            placeholderTextColor="#999"
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Personal Message (optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={message}
            onChangeText={setMessage}
            placeholder="Add a heartfelt message..."
            placeholderTextColor="#999"
            multiline
            numberOfLines={4}
          />
        </View>
      </View>
      
      {selectedPlan && (
        <View style={styles.orderSummary}>
          <Text style={styles.summaryTitle}>Gift Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{GIFT_PLANS[selectedPlan].name}</Text>
            <Text style={styles.summaryValue}>${GIFT_PLANS[selectedPlan].price}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Size</Text>
            <Text style={styles.summaryValue}>{selectedSize}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Tees</Text>
            <Text style={styles.summaryValue}>{GIFT_PLANS[selectedPlan].tees_total}</Text>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );

  const renderStep4 = () => (
    <View style={styles.successContainer}>
      <View style={[styles.successIcon, { backgroundColor: '#FFE8E8' }]}>
        <Ionicons name="gift" size={60} color="#FF6B6B" />
      </View>
      <Text style={styles.successTitle}>Gift Purchased!</Text>
      <Text style={styles.successText}>
        {recipientName} is going to love this!
      </Text>
      
      <View style={styles.giftCodeCard}>
        <Text style={styles.giftCodeLabel}>Gift Code</Text>
        <Text style={styles.giftCode}>{giftCode}</Text>
        <Text style={styles.giftCodeHint}>
          Share this code with {recipientName} to redeem
        </Text>
      </View>
      
      <View style={styles.successDetails}>
        <View style={styles.successRow}>
          <Ionicons name="shirt" size={24} color="#1A1A2E" />
          <Text style={styles.successDetailText}>
            {GIFT_PLANS[selectedPlan!]?.months} months of tees
          </Text>
        </View>
        <View style={styles.successRow}>
          <Ionicons name="resize" size={24} color="#1A1A2E" />
          <Text style={styles.successDetailText}>Size: {selectedSize}</Text>
        </View>
        <View style={styles.successRow}>
          <Ionicons name="person" size={24} color="#1A1A2E" />
          <Text style={styles.successDetailText}>For: {recipientName}</Text>
        </View>
      </View>
      
      <Button
        title="Buy Another Gift"
        onPress={() => {
          setStep(1);
          setSelectedPlan(null);
          setRecipientName('');
          setRecipientEmail('');
          setSenderName('');
          setMessage('');
          setGiftCode('');
        }}
        variant="outline"
        style={{ marginTop: 24 }}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Gift Cards</Text>
          {step < 4 && (
            <View style={styles.stepIndicator}>
              {[1, 2, 3].map((s) => (
                <View
                  key={s}
                  style={[
                    styles.stepDot,
                    s === step && styles.stepDotActive,
                    s < step && styles.stepDotCompleted,
                  ]}
                />
              ))}
            </View>
          )}
        </View>

        <View style={styles.content}>
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </View>

        {step < 4 && (
          <View style={styles.footer}>
            {step > 1 && (
              <Button
                title="Back"
                onPress={() => setStep(step - 1)}
                variant="outline"
                style={{ marginRight: 12, flex: 1 }}
              />
            )}
            <Button
              title={step === 3 ? 'Purchase Gift' : 'Continue'}
              onPress={handleContinue}
              loading={loading}
              variant={step === 3 ? 'secondary' : 'primary'}
              style={{ flex: step > 1 ? 1 : undefined }}
            />
          </View>
        )}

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
    padding: 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 16,
  },
  stepIndicator: {
    flexDirection: 'row',
    gap: 8,
  },
  stepDot: {
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0E0E0',
  },
  stepDotActive: {
    backgroundColor: '#FF6B6B',
    width: 48,
  },
  stepDotCompleted: {
    backgroundColor: '#4CAF50',
  },
  content: {
    padding: 24,
    paddingTop: 0,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 24,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    padding: 16,
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
  },
  tipText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  form: {
    gap: 16,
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
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  orderSummary: {
    marginTop: 24,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  footer: {
    flexDirection: 'row',
    padding: 24,
    paddingTop: 0,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 12,
  },
  successText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  giftCodeCard: {
    backgroundColor: '#1A1A2E',
    padding: 24,
    borderRadius: 16,
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
  },
  giftCodeLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  giftCode: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 2,
    marginBottom: 8,
  },
  giftCodeHint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
  },
  successDetails: {
    backgroundColor: '#F5F5F5',
    padding: 24,
    borderRadius: 16,
    width: '100%',
    gap: 16,
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  successDetailText: {
    fontSize: 16,
    color: '#1A1A2E',
  },
  bottomPadding: {
    height: 32,
  },
});
