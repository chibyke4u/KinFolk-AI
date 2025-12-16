// components/VoiceRecorder.tsx — Web Browser Recording
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import LottieView from 'lottie-react-native';

export default function VoiceRecorder({ onRecordingComplete }: { onRecordingComplete: (uri: string) => void }) {
  const [isRecording, setIsRecording] = useState(false);

  const startRecording = () => {
    setIsRecording(true);
    Alert.alert('Recording Started', 'Speak your memory! Release to save.');
  };

  const stopRecording = () => {
    setIsRecording(false);
    // In real web app, use Web Audio API
    // For now, simulate
    onRecordingComplete('web-voice-memory.webm');
    Alert.alert('Memory Saved', 'Your voice is preserved forever ❤️');
  };

  return (
    <View style={{ alignItems: 'center', padding: 30 }}>
      <TouchableOpacity
        onPressIn={startRecording}
        onPressOut={stopRecording}
      >
        <LottieView
          source={require('../assets/lottie/voice-ripple.json')}
          autoPlay={isRecording}
          loop={isRecording}
          style={{ width: 140, height: 140 }}
        />
      </TouchableOpacity>
      <Text style={{ marginTop: 20, fontSize: 18, color: isRecording ? '#F4A38B' : '#666' }}>
        {isRecording ? 'Recording... Release to save' : 'Hold to Record Memory'}
      </Text>
    </View>
  );
}