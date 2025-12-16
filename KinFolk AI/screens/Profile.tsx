// screens/Profile.tsx — Updated with Birthday Field + Real AI Photo ID
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useFamily } from '../contexts/FamilyContext';
import VoiceRecorder from '../components/VoiceRecorder';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db, storage, geminiModel } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

type VoiceMemory = {
  id: string;
  uri: string;
  date: string;
  transcript?: string;
};

export default function Profile({ route }: any) {
  const { user } = useAuth();
  const { familyTree } = useFamily();
  const personId = route?.params?.personId || user?.uid;

  // Find person data (self or family member)
  const person = familyTree.find(p => p.id === personId) || {
    name: user?.name || 'You',
    photo: user?.photoURL || 'https://via.placeholder.com/150',
    birthYear: '',
    birthday: '', // Full date YYYY-MM-DD
    bio: 'Tap to add your story...',
    voices: [],
  };

  const [bio, setBio] = useState(person.bio || '');
  const [birthday, setBirthday] = useState(person.birthday || '');
  const [editingBio, setEditingBio] = useState(false);
  const [voiceModal, setVoiceModal] = useState(false);
  const [playingUri, setPlayingUri] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Save bio
  const saveBio = async () => {
    await updateDoc(doc(db, 'family', personId), { bio });
    setEditingBio(false);
    Alert.alert('Saved', 'Bio updated');
  };

  // Save birthday
  const saveBirthday = async () => {
    if (!birthday.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Please use YYYY-MM-DD format');
      return;
    }
    await updateDoc(doc(db, 'family', personId), { birthday });
    Alert.alert('Birthday Saved', 'We’ll celebrate on your special day 🎉');
  };

  // Play voice memory
  const playVoice = async (uri: string) => {
    if (playingUri) {
      const { sound } = await Audio.Sound.createAsync({ uri: playingUri });
      await sound.unloadAsync();
    }
    const { sound } = await Audio.Sound.createAsync({ uri });
    setPlayingUri(uri);
    await sound.playAsync();
  };

  // Save voice memory
  const saveVoiceMemory = async (uri: string) => {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const storageRef = ref(storage, `voices/${personId}/${Date.now()}.m4a`);
      await uploadBytes(storageRef, blob);
      const downloadURL = await getDownloadURL(storageRef);

      await updateDoc(doc(db, 'family', personId), {
        voices: arrayUnion({
          id: Date.now().toString(),
          uri: downloadURL,
          date: new Date().toLocaleDateString(),
        }),
      });

      Alert.alert('Success', 'Voice memory saved forever ❤️');
      setVoiceModal(false);
    } catch (e) {
      Alert.alert('Error', 'Could not save voice');
    }
  };

  // REAL AI Photo ID with Gemini
  const identifyPhoto = async () => {
    setAiLoading(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Allow photo access to use AI ID');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        quality: 0.8,
      });

      if (result.canceled) {
        setAiLoading(false);
        return;
      }

      const imageUri = result.assets[0].uri;

      const response = await fetch(imageUri);
      const blob = await response.blob();
      const filename = imageUri.substring(imageUri.lastIndexOf('/') + 1);
      const storageRef = ref(storage, `ai-photos/${personId}/${Date.now()}_${filename}`);
      await uploadBytes(storageRef, blob);
      const imageUrl = await getDownloadURL(storageRef);

      const knownNames = familyTree.map(p => p.name).join(', ') || 'family members';

      const prompt = `
        This is an old family photo.
        Known family members: ${knownNames}
        
        Identify who is in it, suggest matches with confidence %, and possible year.
        Respond warmly.
      `;

      const geminiResponse = await geminiModel.generateContent([
        prompt,
        { inlineData: { mimeType: 'image/jpeg', data: imageUrl } },
      ]);

      const aiResult = geminiResponse.response.text();

      Alert.alert('AI Photo ID 🎉', aiResult);
    } catch (error) {
      Alert.alert('AI Error', 'Could not analyze photo');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#F8F1E9' }}>
      {/* Profile Header */}
      <View style={{ alignItems: 'center', padding: 20 }}>
        <Image
          source={{ uri: person.photo }}
          style={{
            width: 140,
            height: 140,
            borderRadius: 70,
            borderWidth: 6,
            borderColor: '#F4A38B',
            shadowColor: '#000',
            shadowOpacity: 0.3,
            shadowRadius: 10,
          }}
        />
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#0A3D2E', marginTop: 16 }}>
          {person.name}
        </Text>
      </View>

      {/* Birthday Field */}
      <View style={{ padding: 20, backgroundColor: 'white', margin: 16, borderRadius: 16 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#0A3D2E', marginBottom: 12 }}>
          Birthday 🎂
        </Text>
        <TextInput
          placeholder="YYYY-MM-DD (e.g. 1990-05-15)"
          value={birthday}
          onChangeText={setBirthday}
          style={{
            backgroundColor: '#F5F0E8',
            padding: 16,
            borderRadius: 12,
            fontSize: 16,
          }}
        />
        <TouchableOpacity
          onPress={saveBirthday}
          style={{
            backgroundColor: '#F4A38B',
            padding: 14,
            borderRadius: 12,
            marginTop: 12,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: 'white', fontWeight: 'bold' }}>
            Save Birthday
          </Text>
        </TouchableOpacity>
        {birthday && (
          <Text style={{ marginTop: 12, color: '#666', textAlign: 'center' }}>
            We’ll celebrate on {new Date(birthday).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} every year!
          </Text>
        )}
      </View>

      {/* Bio */}
      <View style={{ padding: 20, backgroundColor: 'white', margin: 16, borderRadius: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#0A3D2E' }}>About</Text>
          <TouchableOpacity onPress={() => setEditingBio(true)}>
            <Text style={{ color: '#F4A38B' }}>Edit</Text>
          </TouchableOpacity>
        </View>
        {editingBio ? (
          <View>
            <TextInput
              value={bio}
              onChangeText={setBio}
              multiline
              style={{ marginTop: 12, padding: 12, backgroundColor: '#F5F0E8', borderRadius: 12, minHeight: 100 }}
            />
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              <TouchableOpacity onPress={() => setEditingBio(false)} style={{ flex: 1, backgroundColor: '#ccc', padding: 12, borderRadius: 12 }}>
                <Text style={{ textAlign: 'center' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={saveBio} style={{ flex: 1, backgroundColor: '#F4A38B', padding: 12, borderRadius: 12 }}>
                <Text style={{ color: 'white', textAlign: 'center' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <Text style={{ marginTop: 12, fontSize: 16, lineHeight: 24, color: '#444' }}>
            {bio}
          </Text>
        )}
      </View>

      {/* Voice Memories */}
      <View style={{ padding: 20, backgroundColor: 'white', margin: 16, borderRadius: 16 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#0A3D2E', marginBottom: 12 }}>
          Voice Memories ({person.voices?.length || 0})
        </Text>
        <TouchableOpacity
          onPress={() => setVoiceModal(true)}
          style={{
            backgroundColor: '#8FA186',
            padding: 16,
            borderRadius: 16,
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>
            Record a Memory
          </Text>
        </TouchableOpacity>

        {person.voices?.map((voice: VoiceMemory) => (
          <TouchableOpacity
            key={voice.id}
            onPress={() => playVoice(voice.uri)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#F5F0E8',
              padding: 12,
              borderRadius: 12,
              marginBottom: 8,
            }}
          >
            <Text style={{ fontSize: 32, marginRight: 12 }}>Play</Text>
            <View>
              <Text style={{ fontWeight: '600' }}>Voice from {voice.date}</Text>
              <Text style={{ color: '#666', fontSize: 12 }}>Tap to listen</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* REAL AI Photo ID */}
      <View style={{ padding: 20, backgroundColor: 'white', margin: 16, borderRadius: 16 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#0A3D2E', marginBottom: 12 }}>
          AI Photo ID
        </Text>
        <TouchableOpacity
          onPress={identifyPhoto}
          disabled={aiLoading}
          style={{
            backgroundColor: aiLoading ? '#ccc' : '#F4A38B',
            padding: 16,
            borderRadius: 16,
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'center',
          }}
        >
          {aiLoading && <ActivityIndicator color="white" style={{ marginRight: 12 }} />}
          <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>
            {aiLoading ? 'Analyzing...' : 'Upload Old Photo — Who Is This?'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Voice Recorder Modal */}
      <Modal visible={voiceModal} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ backgroundColor: 'white', padding: 30, borderRadius: 20, width: '90%', alignItems: 'center' }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 20 }}>
              Hold to Record Memory
            </Text>
            <VoiceRecorder onRecordingComplete={saveVoiceMemory} />
            <TouchableOpacity onPress={() => setVoiceModal(false)} style={{ marginTop: 30 }}>
              <Text style={{ color: '#D32F2F', fontWeight: 'bold' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}