// screens/History.tsx — Rich Family History Editor + Audio/Video
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  Image,
} from 'react-native';
import { RichEditor, RichToolbar, actions } from 'react-native-pell-rich-editor';
import { useAuth } from '../contexts/AuthContext';
import RoleGate from '../components/RoleGate';
import {
  collection,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { db, storage } from '../firebase';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import VoiceRecorder from '../components/VoiceRecorder';

type Story = {
  id: string;
  title: string;
  content: string; // HTML from rich editor
  audio?: string;
  video?: string;
  images: string[];
  author: string;
  date: string;
};

export default function History() {
  const { user } = useAuth();
  const [stories, setStories] = useState<Story[]>([]);
  const [showEditor, setShowEditor] = useState(false);
  const [title, setTitle] = useState('');
  const richText = React.useRef<RichEditor>(null);
  const [editorContent, setEditorContent] = useState('');
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'history'), (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Story));
      setStories(data.sort((a, b) => b.date.localeCompare(a.date)));
    });
    return unsubscribe;
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled) {
      const uris = result.assets.map((a) => a.uri);
      setImages([...images.length + uris.length <= 10 ? [...images, ...uris] : images);
    }
  };

  const pickVideo = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'video/*',
      copyToCacheDirectory: true,
    });
    if (result.type === 'success') {
      setVideoUri(result.uri);
    }
  };

  const uploadMedia = async (uri: string, type: 'image' | 'audio' | 'video') => {
    const response = await fetch(uri);
    const blob = await response.blob();
    const filename = uri.substring(uri.lastIndexOf('/') + 1);
    const storageRef = ref(storage, `${type}s/${Date.now()}_${filename}`);
    await uploadBytes(storageRef, blob);
    return await getDownloadURL(storageRef);
  };

  const saveStory = async () => {
    if (!title.trim() || !editorContent.trim()) {
      Alert.alert('Missing', 'Title and story are required');
      return;
    }

    let uploadedAudio = null;
    let uploadedVideo = null;
    let uploadedImages: string[] = [];

    try {
      if (audioUri) uploadedAudio = await uploadMedia(audioUri, 'audio');
      if (videoUri) uploadedVideo = await uploadMedia(videoUri, 'video');
      if (images.length > 0) {
        uploadedImages = await Promise.all(images.map((uri) => uploadMedia(uri, 'image')));
      }

      await addDoc(collection(db, 'history'), {
        title,
        content: editorContent,
        audio: uploadedAudio,
        video: uploadedVideo,
        images: uploadedImages,
        author: user?.name || 'Family Member',
        date: new Date().toISOString().split('T')[0],
      });

      Alert.alert('Success', 'Your family story saved forever');
      resetForm();
    } catch (e) {
      Alert.alert('Error', 'Could not save story');
    }
  };

  const resetForm = () => {
    setShowEditor(false);
    setTitle('');
    setEditorContent('');
    setAudioUri(null);
    setVideoUri(null);
    setImages([]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8F1E9' }}>
      {/* Header */}
      <View style={{
        padding: 20,
        backgroundColor: '#0A3D2E',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
      }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: 'white', textAlign: 'center' }}>
          Family History
        </Text>
        <Text style={{ color: '#F4A38B', textAlign: 'center', marginTop: 4 }}>
          Preserving our legacy, one story at a time
        </Text>
      </View>

      <ScrollView>
        {stories.length === 0 ? (
          <View style={{ padding: 40, alignItems: 'center }}>
            <Text style={{ fontSize: 18, color: '#888' }}>No stories yet</Text>
            <RoleGate>
              <TouchableOpacity onPress={() => setShowEditor(true)} style={{ marginTop: 20 }}>
                <Text style={{ color: '#F4A38B', fontWeight: 'bold' }}>Write the first chapter</Text>
              </TouchableOpacity>
            </RoleGate>
          </View>
        ) : (
          stories.map((story) => (
            <View
              key={story.id}
              style={{
                backgroundColor: 'white',
                margin: 16,
                borderRadius: 16,
                padding: 20,
                shadowColor: '#000',
                shadowOpacity: 0.1,
                elevation: 4,
              }}
            >
              <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#0A3D2E' }}>
                {story.title}
              </Text>
              <Text style={{ color: '#666', marginVertical: 8 }}>
                By {story.author} • {story.date}
              </Text>

              <View
                dangerouslySetInnerHTML={{ __html: story.content }}
                style={{ marginVertical: 12 }}
              />

              {story.images?.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {story.images.map((img, i) => (
                    <Image
                      key={i}
                      source={{ uri: img }}
                      style={{ width: 200, height: 200, borderRadius: 12, marginRight: 12 }}
                    />
                  ))}
                </ScrollView>
              )}

              {story.audio && (
                <TouchableOpacity
                  onPress={() => Alert.alert('Play Audio', 'Audio player coming soon!')}
                  style={{
                    backgroundColor: '#8FA186',
                    padding: 16,
                    borderRadius: 12,
                    alignItems: 'center',
                    marginTop: 12,
                  }}
                >
                  <Text style={{ color: 'white', fontWeight: 'bold' }}>Play Audio Narration</Text>
                </TouchableOpacity>
              )}

              {story.video && (
                <TouchableOpacity
                  onPress={() => Alert.alert('Play Video', 'Video player coming soon!')}
                  style={{
                    backgroundColor: '#F4A38B',
                    padding: 16,
                    borderRadius: 12,
                    alignItems: 'center',
                    marginTop: 12,
                  }}
                >
                  <Text style={{ color: 'white', fontWeight: 'bold' }}>Watch Video Memory</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </ScrollView>

      {/* Floating Action Button - Admin Only */}
      <RoleGate>
        <TouchableOpacity
          onPress={() => setShowEditor(true)}
          style={{
            position: 'absolute',
            bottom: 30,
            right: 30,
            backgroundColor: '#F4A38B',
            width: 70,
            height: 70,
            borderRadius: 35,
            justifyContent: 'center',
            alignItems: 'center',
            shadowColor: '#000',
            shadowOpacity: 0.3,
            elevation: 10,
          }}
        >
          <Text style={{ color: 'white', fontSize: 32 }}>+</Text>
        </TouchableOpacity>
      </RoleGate>

      {/* Rich Editor Modal */}
      <Modal visible={showEditor} animationType="slide">
        <View style={{ flex: 1, backgroundColor: '#F8F1E9' }}>
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            padding: 20,
            backgroundColor: '#0A3D2E',
          }}>
            <TouchableOpacity onPress={resetForm}>
              <Text style={{ color: 'white' }}>Cancel</Text>
            </TouchableOpacity>
            <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 18 }}>
              Write Family Story
            </Text>
            <TouchableOpacity onPress={saveStory}>
              <Text style={{ color: '#F4A38B', fontWeight: 'bold' }}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ padding: 20 }}>
            <TextInput
              placeholder="Story Title"
              value={title}
              onChangeText={setTitle}
              style={{
                backgroundColor: 'white',
                padding: 16,
                borderRadius: 12,
                fontSize: 20,
                fontWeight: 'bold',
                marginBottom: 16,
              }}
            />

            <RichToolbar
              editor={richText}
              actions={[
                actions.setBold,
                actions.setItalic,
                actions.insertBulletsList,
                actions.insertOrderedList,
                actions.insertImage,
                actions.undo,
                actions.redo,
              ]}
              style={{ backgroundColor: '#E0D6C9', borderRadius: 12 }}
            />

            <RichEditor
              ref={richText}
              onChange={setEditorContent}
              placeholder="Begin your family story here..."
              initialContentHTML=""
              editorStyle={{
                backgroundColor: 'white',
                color: '#333',
              }}
              style={{
                minHeight: 300,
                borderWidth: 1,
                borderColor: '#E0D6C9',
                borderRadius: 12,
                padding: 16,
                marginVertical: 12,
              }}
            />

            <TouchableOpacity
              onPress={pickImage}
              style={{
                backgroundColor: '#8FA186',
                padding: 16,
                borderRadius: 12,
                alignItems: 'center',
                marginVertical: 8,
              }}
            >
              <Text style={{ color: 'white', fontWeight: 'bold' }}>
                Add Photos ({images.length}/10)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={pickVideo}
              style={{
                backgroundColor: videoUri ? '#F4A38B' : '#ccc',
                padding: 16,
                borderRadius: 12,
                alignItems: 'center',
                marginVertical: 8,
              }}
            >
              <Text style={{ color: 'white', fontWeight: 'bold' }}>
                {videoUri ? 'Video Added' : 'Add Video Memory'}
              </Text>
            </TouchableOpacity>

            <VoiceRecorder
              onRecordingComplete={(uri) => setAudioUri(uri)}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}