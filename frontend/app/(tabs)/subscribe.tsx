import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../src/store/useStore';
import { api } from '../../src/services/api';
import { SizeSelector } from '../../src/components/SizeSelector';
import { PlanCard } from '../../src/components/PlanCard';
import { Button } from '../../src/components/Button';
import { Size, SubscriptionPlan } from '../../src/types';

const SUBSCRIPTION_PLANS: Record<string, SubscriptionPlan> = {
  starter: {
    name: 'Starter',
    tees_per_month: 1,
    price: 24.99,
    description: '1 surprise tee every month',
  },
  regular: {
    name: 'Regular',
    tees_per_month: 2,
    price: 44.99,
    description: '2 surprise tees every month',
  },
  super: {
    name: 'Super Fan',
    tees_per_month: 3,
    price: 59.99,
    description: '3 surprise tees every month',
  },
};

export default function SubscribeScreen() {
  const { user, selectedSize, setSelectedSize, saveUserToStorage } = useStore();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [step, setStep] = useState(1); // 1: Plan, 2: Size, 3: Info, 4: Checkout
  const [loading, setLoading] = useState(false);
  
  // User info form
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
    }
  }, [user]);

  const handleContinue = async () => {
    if (step === 1 && !selectedPlan) {
      Alert.alert('Select a Plan', 'Please select a subscription plan to continue.');
      return;
    }
    
    if (step === 3) {
      // Validate form
      if (!name || !email || !address || !city || !state || !zipCode) {
        Alert.alert('Missing Information', 'Please fill in all fields.');
        return;
      }
      
      // Create/update user and subscription
      await handleCheckout();
      return;
    }
    
    setStep(step + 1);
  };

  const handleCheckout = async () => {
    if (!selectedPlan) return;
    
    setLoading(true);
    try {
      // Create or get user
      const userData = {
        email,
        name,
        address_line1: address,
        city,
        state,
        zip_code: zipCode,
        preferred_size: selectedSize,
      };
      
      const createdUser = await api.createUser(userData) as any;
      await saveUserToStorage(createdUser);
      
      // Create subscription
      const plan = SUBSCRIPTION_PLANS[selectedPlan];
      const subscriptionData = {
        user_id: createdUser.id,
        plan_name: selectedPlan,
        tees_per_month: plan.tees_per_month,
        size: selectedSize,
        price_monthly: plan.price,
      };
      
      await api.createSubscription(subscriptionData);
      
      setStep(4); // Success step
    } catch (error) {
      console.error('Checkout error:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View>
      <Text style={styles.stepTitle}>Choose Your Plan</Text>
      <Text style={styles.stepSubtitle}>How many tees do you want each month?</Text>
      
      {Object.entries(SUBSCRIPTION_PLANS).map(([key, plan], index) => (
        <PlanCard
          key={key}
          title={plan.name}
          price={plan.price}
          description={plan.description}
          teesCount={plan.tees_per_month}
          isSelected={selectedPlan === key}
          onSelect={() => setSelectedPlan(key)}
          highlight={index === 1}
        />
      ))}
    </View>
  );

  const renderStep2 = () => (
    <View>
      <Text style={styles.stepTitle}>Select Your Size</Text>
      <Text style={styles.stepSubtitle}>We'll send this size for all your tees</Text>
      
      <SizeSelector
        selectedSize={selectedSize}
        onSelect={setSelectedSize}
      />
      
      <View style={styles.sizeGuide}>
        <Ionicons name="information-circle" size={20} color="#666" />
        <Text style={styles.sizeGuideText}>All tees are unisex, true to size</Text>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Text style={styles.stepTitle}>Shipping Details</Text>
      <Text style={styles.stepSubtitle}>Where should we send your tees?</Text>
      
      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="John Doe"
            placeholderTextColor="#999"
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="john@example.com"
            placeholderTextColor="#999"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Street Address</Text>
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholder="123 Main Street"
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
              placeholder="New York"
              placeholderTextColor="#999"
            />
          </View>
          
          <View style={[styles.inputGroup, { flex: 1, marginLeft: 12 }]}>
            <Text style={styles.inputLabel}>State</Text>
            <TextInput
              style={styles.input}
              value={state}
              onChangeText={setState}
              placeholder="NY"
              placeholderTextColor="#999"
              maxLength={2}
              autoCapitalize="characters"
            />
          </View>
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>ZIP Code</Text>
          <TextInput
            style={styles.input}
            value={zipCode}
            onChangeText={setZipCode}
            placeholder="10001"
            placeholderTextColor="#999"
            keyboardType="number-pad"
            maxLength={5}
          />
        </View>
      </View>
      
      {selectedPlan && (
        <View style={styles.orderSummary}>
          <Text style={styles.summaryTitle}>Order Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{SUBSCRIPTION_PLANS[selectedPlan].name} Plan</Text>
            <Text style={styles.summaryValue}>${SUBSCRIPTION_PLANS[selectedPlan].price}/mo</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Size</Text>
            <Text style={styles.summaryValue}>{selectedSize}</Text>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );

  const renderStep4 = () => (
    <View style={styles.successContainer}>
      <View style={styles.successIcon}>
        <Ionicons name="checkmark-circle" size={80} color="#4CAF50" />
      </View>
      <Text style={styles.successTitle}>You're Subscribed!</Text>
      <Text style={styles.successText}>
        Get ready for your first surprise tee. We'll email you when it ships!
      </Text>
      
      <View style={styles.successDetails}>
        <View style={styles.successRow}>
          <Ionicons name="shirt" size={24} color="#1A1A2E" />
          <Text style={styles.successDetailText}>
            {SUBSCRIPTION_PLANS[selectedPlan!]?.tees_per_month} tee(s) per month
          </Text>
        </View>
        <View style={styles.successRow}>
          <Ionicons name="resize" size={24} color="#1A1A2E" />
          <Text style={styles.successDetailText}>Size: {selectedSize}</Text>
        </View>
      </View>
      
      <Button
        title="View My Subscription"
        onPress={() => {
          setStep(1);
          setSelectedPlan(null);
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
          <Text style={styles.headerTitle}>Subscribe</Text>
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
              title={step === 3 ? 'Complete Order' : 'Continue'}
              onPress={handleContinue}
              loading={loading}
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
    backgroundColor: '#1A1A2E',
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
  sizeGuide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    padding: 16,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
  },
  sizeGuideText: {
    fontSize: 14,
    color: '#666',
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
  row: {
    flexDirection: 'row',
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
    paddingHorizontal: 24,
    marginBottom: 32,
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
