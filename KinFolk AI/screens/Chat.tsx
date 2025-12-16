// screens/Chat.tsx — Real-Time Family Chat (Group + DMs)
import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import VoiceRecorder from '../components/VoiceRecorder';

type Message = {
  id: string;
  text?: string;
  image?: string;
  voice?: string;
  senderId: string;
  senderName: string;
  senderPhoto: string;
  timestamp: any;
};

export default function Chat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // Load messages in real-time
  useEffect(() => {
    const q = query(collection(db, 'chat'), orderBy('timestamp', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as Message));
      setMessages(msgs);
      // Auto-scroll to bottom
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return unsubscribe;
  }, []);

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    await addDoc(collection(db, 'chat'), {
      text: inputText,
      senderId: user?.uid,
      senderName: user?.name || 'Family Member',
      senderPhoto: user?.photoURL || 'https://via.placeholder.com/40',
      timestamp: serverTimestamp(),
    });
    setInputText('');
  };

  const sendImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.7,
      allowsEditing: true,
    });

    if (!result.canceled) {
      // In real app: upload to Firebase Storage first
      const fakeImageUrl = result.assets[0].uri;

      await addDoc(collection(db, 'chat'), {
        image: fakeImageUrl,
        senderId: user?.uid,
        senderName: user?.name || 'Family Member',
        senderPhoto: user?.photoURL || 'https://via.placeholder.com/40',
        timestamp: serverTimestamp(),
      });
    }
  };

  const sendVoice = async (uri: string) => {
    await addDoc(collection(db, 'chat'), {
      voice: uri,
      senderId: user?.uid,
      senderName: user?.name || 'Family Member',
      senderPhoto: user?.photoURL || 'https://via.placeholder.com/40',
      timestamp: serverTimestamp(),
    });
    setIsRecording(false);
  };

  const playVoice = async (uri: string) => {
    const { sound } = await Audio.Sound.createAsync({ uri });
    await sound.playAsync();
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMe = item.senderId === user?.uid;

    return (
      <View style={{
        alignSelf: isMe ? 'flex-end' : 'flex-start',
        backgroundColor: isMe ? '#F4A38B' : 'white',
        padding: 12,
        borderRadius: 18,
        marginVertical: 6,
        marginHorizontal: 16,
        maxWidth: '80%',
        shadowColor: '#000',
        shadowOpacity: 0.1,
        elevation: 2,
      }}>
        {!isMe && (
          <Text style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
            {item.senderName}
          </Text>
        )}

        {item.text && (
          <Text style={{ color: isMe ? 'white' : '#333', fontSize: 16 }}>
            {item.text}
          </Text>
        )}

        {item.image && (
          <Image
            source={{ uri: item.image }}
            style={{ width: 200, height: 200, borderRadius: 12, marginTop: 8 }}
          />
        )}

        {item.voice && (
          <TouchableOpacity
            onPress={() => playVoice(item.voice!)}
            style={{
              backgroundColor: isMe ? '#8FA186' : '#E0D6C9',
              padding: 12,
              borderRadius: 20,
              marginTop: 8,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: 'white', fontWeight: 'bold' }}>Play Voice Message</Text>
          </TouchableOpacity>
        )}

        <Text style={{
          fontSize: 10,
          color: isMe ? '#fff8' : '#999',
          marginTop: 4,
          alignSelf: 'flex-end',
        }}>
          {item.timestamp?.toDate?.().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || '...'}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#F8F1E9' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={{
        padding: 20,
        backgroundColor: '#0A3D2E',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        alignItems: 'center',
      }}>
        <Text style={{ fontSize: 24, fontWeight: 'bold', color: 'white' }}>
          Family Chat
        </Text>
        <Text style={{ color: '#F4A38B', marginTop: 4 }}>
          {messages.length} messages • All family
        </Text>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 20 }}
      />

      {/* Voice Recorder Modal */}
      {isRecording && (
        <View style={{
          position: 'absolute',
          bottom: 80,
          left: 20,
          right: 20,
          backgroundColor: 'white',
          padding: 20,
          borderRadius: 20,
          alignItems: 'center',
          shadowColor: '#000',
          shadowOpacity: 0.3,
          elevation: 10,
        }}>
          <VoiceRecorder onRecordingComplete={sendVoice} />
          <TouchableOpacity onPress={() => setIsRecording(false)}>
            <Text style={{ color: '#D32F2F', marginTop: 12 }}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Input Bar */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: 'white',
        borderTopWidth: 1,
        borderColor: '#E0D6C9',
      }}>
        <TouchableOpacity onPress={sendImage} style={{ marginRight: 12 }}>
          <Text style={{ fontSize: 28 }}>Photo</Text>
        </TouchableOpacity>

        <TextInput
          placeholder="Type a message..."
          value={inputText}
          onChangeText={setInputText}
          style={{
            flex: 1,
            backgroundColor: '#F5F0E8',
            borderRadius: 25,
            paddingHorizontal: 20,
            paddingVertical: 12,
            marginHorizontal: 8,
          }}
          onSubmitEditing={sendMessage}
        />

        <TouchableOpacity onPress={() => setIsRecording(true)} style={{ marginRight: 12 }}>
          <Text style={{ fontSize: 28 }}>Microphone</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={sendMessage}
          style={{
            backgroundColor: '#F4A38B',
            width: 50,
            height: 50,
            borderRadius: 25,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: 'white', fontSize: 20 }}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}