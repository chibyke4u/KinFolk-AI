// components/AnimatedButton.tsx
import React from 'react';
import { TouchableOpacity, Text } from 'react-native';
import { MotiView } from 'moti';

export default function AnimatedButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <MotiView
      from={{ scale: 1 }}
      animate={{ scale: 1 }}
      transition={{ loop: false }}
      whileTap={{ scale: 0.95 }}
    >
      <TouchableOpacity
        onPress={onPress}
        style={{
          backgroundColor: '#F4A38B',
          paddingHorizontal: 32,
          paddingVertical: 16,
          borderRadius: 30,
          shadowColor: '#000',
          shadowOpacity: 0.3,
          elevation: 10,
        }}
      >
        <Text style={{ color: 'white', fontSize: 18, fontWeight: 'bold' }}>
          {title}
        </Text>
      </TouchableOpacity>
    </MotiView>
  );
}