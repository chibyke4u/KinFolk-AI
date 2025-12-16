// screens/Home.tsx — The Heart of KinsFolk (Family Feed)
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useFamily } from '../contexts/FamilyContext';
import PostCard from '../components/PostCard';
import RoleGate from '../components/RoleGate';
import { collection, addDoc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import * as ImagePicker from 'expo-image-picker';

type Post = {
  id: string;
  author: string;
  authorPhoto: string;
  content: string;
  image?: string;
  timestamp: string;
  authorId: string;
};

export default function Home() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPost, setNewPost] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Post));
      setPosts(data);
    });
    return unsubscribe;
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const createPost = async () => {
    if (!newPost.trim() && !imageUri) return;

    try {
      await addDoc(collection(db, 'posts'), {
        author: user?.name || user?.email || 'Family Member',
        authorPhoto: user?.photoURL || 'https://via.placeholder.com/40',
        content: newPost,
        image: imageUri || null,
        timestamp: new Date().toLocaleString(),
        authorId: user?.uid,
      });
      setNewPost('');
      setImageUri(null);
      Alert.alert('Success', 'Your memory has been shared with the family ❤️');
    } catch (e) {
      Alert.alert('Error', 'Could not post. Try again.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8F1E9' }}>
      {/* Header */}
      <View style={{ padding: 20, backgroundColor: '#0A3D2E', borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: 'white', textAlign: 'center' }}>
          KinsFolk
        </Text>
        <Text style={{ color: '#F4A38B', textAlign: 'center', marginTop: 4 }}>
          Welcome back, {user?.name?.split(' ')[0] || 'Family'} 👋
        </Text>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            {/* Create Post Box */}
            <View style={{ backgroundColor: 'white', margin: 16, borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.08, elevation: 4 }}>
              <Text style={{ fontSize: 16, marginBottom: 12, color: '#0A3D2E' }}>
                Share a family moment...
              </Text>
              <TextInput
                placeholder="What's on your mind?"
                value={newPost}
                onChangeText={setNewPost}
                multiline
                style={{ backgroundColor: '#F5F0E8', borderRadius: 12, padding: 14, minHeight: 80, textAlignVertical: 'top' }}
              />
              {imageUri && (
                <Image source={{ uri: imageUri }} style={{ width: '100%', height: 200, borderRadius: 12, marginVertical: 12 }} />
              )}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
                <TouchableOpacity onPress={pickImage} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ color: '#F4A38B', fontWeight: '600' }}>Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={createPost} style={{ backgroundColor: '#F4A38B', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 25 }}>
                  <Text style={{ color: 'white', fontWeight: 'bold' }}>Post</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Quick Actions (Admin Only) */}
            <RoleGate>
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginVertical: 12 }}>
                <TouchableOpacity style={{ alignItems: 'center' }}>
                  <View style={{ backgroundColor: '#8FA186', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ fontSize: 30 }}>Project</Text>
                  </View>
                  <Text style={{ marginTop: 8, color: '#0A3D2E' }}>New Project</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ alignItems: 'center' }}>
                  <View style={{ backgroundColor: '#F4A38B', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ fontSize: 30 }}>Asset</Text>
                  </View>
                  <Text style={{ marginTop: 8, color: '#0A3D2E' }}>Add Asset</Text>
                </TouchableOpacity>
              </View>
            </RoleGate>
          </>
        }
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onDelete={async (id) => {
              if (user?.role === 'admin') {
                await deleteDoc(doc(db, 'posts', id));
              }
            }}
          />
        )}
        ListEmptyComponent={
          <View style={{ padding: 40, alignItems: 'center' }}>
            <Text style={{ fontSize: 18, color: '#888' }}>No posts yet</Text>
            <Text style={{ color: '#666', marginTop: 8 }}>Be the first to share a memory!</Text>
          </View>
        }
      />
    </View>
  );
}