// App.tsx — Pure Web KinsFolk 2025
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import LottieView from 'lottie-react-native';

import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { FamilyProvider } from './contexts/FamilyContext';
import RootNavigator from './navigation/RootNavigator';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <FamilyProvider>
          {/* Subtle background animation */}
          <LottieView
            source={require('./assets/lottie/bg-family-tree.json')}
            autoPlay
            loop
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              opacity: 0.08,
              pointerEvents: 'none',
            }}
          />

          {/* Confetti on load */}
          <LottieView
            source={require('./assets/lottie/confetti.json')}
            autoPlay
            loop={false}
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          />

          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        </FamilyProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}