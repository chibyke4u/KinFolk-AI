import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, ScrollView } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

export default function Onboarding({ navigation }: any) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const { signup } = useAuth();

  const steps = [
    { title: "Welcome to Your Family Album", desc: "Private. Beautiful. Forever." },
    { title: "One Tree. Every Story.", desc: "We’ll help you build it in under 2 minutes." },
    { title: "Who are you starting this for?", desc: "Choose your role" },
    { title: "Just a few details...", desc: "We’ll auto-fill the rest" },
    { title: "Welcome home, [Name]!", desc: "Your tree is ready" },
  ];

  const next = async () => {
    if (step === 4) {
      await signup(email, password, name);
      navigation.replace('Main');
    } else {
      setStep(step + 1);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, backgroundColor: '#F8F1E9', padding: 20 }}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Text style={{ fontSize: 32, fontWeight: 'bold', textAlign: 'center', color: '#0A3D2E', marginBottom: 20 }}>
          {steps[step - 1].title}
        </Text>
        <Text style={{ fontSize: 18, textAlign: 'center', color: '#666', marginBottom: 40 }}>
          {steps[step - 1].desc}
        </Text>

        {step === 3 && (
          <View style={{ gap: 16 }}>
            <TouchableOpacity
              onPress={() => setRole('member')}
              style={{ padding: 20, backgroundColor: role === 'member' ? '#F4A38B' : '#fff', borderRadius: 15, borderWidth: 2, borderColor: '#F4A38B' }}
            >
              <Text style={{ textAlign: 'center', fontWeight: 'bold' }}>Family Member</Text>
              <Text style={{ textAlign: 'center', color: '#666' }}>Post photos & text</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setRole('admin')}
              style={{ padding: 20, backgroundColor: role === 'admin' ? '#F4A38B' : '#fff', borderRadius: 15, borderWidth: 2, borderColor: '#F4A38B' }}
            >
              <Text style={{ textAlign: 'center', fontWeight: 'bold' }}>Family Admin</Text>
              <Text style={{ textAlign: 'center', color: '#666' }}>Full control + export data</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 4 && (
          <View style={{ gap: 16 }}>
            <TextInput placeholder="Your Name" value={name} onChangeText={setName} style={{ padding: 16, backgroundColor: '#fff', borderRadius: 12 }} />
            <TextInput placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" style={{ padding: 16, backgroundColor: '#fff', borderRadius: 12 }} />
            <TextInput placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry style={{ padding: 16, backgroundColor: '#fff', borderRadius: 12 }} />
          </View>
        )}

        <TouchableOpacity
          onPress={next}
          style={{ marginTop: 40, backgroundColor: '#F4A38B', padding: 18, borderRadius: 15 }}
        >
          <Text style={{ color: 'white', textAlign: 'center', fontSize: 18, fontWeight: 'bold' }}>
            {step === 4 ? 'Create Family' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}