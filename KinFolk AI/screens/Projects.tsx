// screens/Projects.tsx — Kanban Board + Rich Project Form
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Image,
  FlatList,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import RoleGate from '../components/RoleGate';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import * as ImagePicker from 'expo-image-picker';
import DraggableFlatList from 'react-native-draggable-flatlist';

type Project = {
  id: string;
  title: string;
  description: string;
  status: 'Planning' | 'Ongoing' | 'Completed' | 'On Hold';
  budget?: string;
  lead?: string;
  timeline?: string;
  images?: string[];
  createdBy: string;
  createdAt: any;
};

const columns = ['Planning', 'Ongoing', 'On Hold', 'Completed'] as const;

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'Planning' as Project['status'],
    budget: '',
    lead: '',
    timeline: '',
    images: [] as string[],
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'projects'), (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Project));
      setProjects(data);
    });
    return unsubscribe;
  }, []);

  const pickImages = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      const uris = result.assets.map((a) => a.uri);
      setForm({ ...form, images: [...form.images, ...uris] });
    }
  };

  const createProject = async () => {
    if (!form.title.trim()) {
      Alert.alert('Error', 'Project title is required');
      return;
    }

    await addDoc(collection(db, 'projects'), {
      ...form,
      createdBy: user?.uid,
      createdAt: new Date(),
    });

    Alert.alert('Success', 'Project created!');
    setShowForm(false);
    setForm({
      title: '',
      description: '',
      status: 'Planning',
      budget: '',
      lead: '',
      timeline: '',
      images: [],
    });
  };

  const moveProject = async (projectId: string, newStatus: Project['status']) => {
    await updateDoc(doc(db, 'projects', projectId), { status: newStatus });
  };

  const deleteProject = async (id: string) => {
    Alert.alert('Delete Project', 'Are you sure?', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteDoc(doc(db, 'projects', id));
        },
      },
    ]);
  };

  const renderProjectCard = ({ item, drag }: { item: Project; drag: () => void }) => (
    <TouchableOpacity
      onLongPress={drag}
      style={{
        backgroundColor: 'white',
        padding: 16,
        borderRadius: 16,
        marginVertical: 8,
        marginHorizontal: 12,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        elevation: 4,
      }}
    >
      <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#0A3D2E' }}>
        {item.title}
      </Text>
      <Text style={{ color: '#666', marginVertical: 8 }}>{item.description}</Text>

      {item.budget && (
        <Text style={{ fontWeight: '600', color: '#F4A38B' }}>Budget: ₦{item.budget}</Text>
      )}
      {item.lead && <Text style={{ color: '#666' }}>Lead: {item.lead}</Text>}
      {item.timeline && <Text style={{ color: '#666' }}>Timeline: {item.timeline}</Text>}

      {item.images?.length > 0 && (
        <Image
          source={{ uri: item.images[0] }}
          style={{ width: '100%', height: 150, borderRadius: 12, marginTop: 12 }}
        />
      )}

      <RoleGate>
        <TouchableOpacity
          onPress={() => deleteProject(item.id)}
          style={{ marginTop: 12, alignSelf: 'flex-end' }}
        >
          <Text style={{ color: '#D32F2F' }}>Delete</Text>
        </TouchableOpacity>
      </RoleGate>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#F8F1E9' }}>
      {/* Header */}
      <View style={{
        padding: 20,
        backgroundColor: '#0A3D2E',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <Text style={{ fontSize: 24, fontWeight: 'bold', color: 'white' }}>
          Family Projects
        </Text>
        <RoleGate>
          <TouchableOpacity onPress={() => setShowForm(true)}>
            <Text style={{ color: '#F4A38B', fontWeight: 'bold' }}>New Project</Text>
          </TouchableOpacity>
        </RoleGate>
      </View>

      {/* Kanban Board */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {columns.map((status) => {
          const columnProjects = projects.filter((p) => p.status === status);

          return (
            <View key={status} style={{ width: 320, marginHorizontal: 12, marginTop: 20 }}>
              <View style={{
                backgroundColor: '#8FA186',
                padding: 12,
                borderRadius: 12,
                alignItems: 'center',
              }}>
                <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>
                  {status} ({columnProjects.length})
                </Text>
              </View>

              <DraggableFlatList
                data={columnProjects}
                keyExtractor={(item) => item.id}
                renderItem={renderProjectCard}
                onDragEnd={({ data }) => {
                  // Optional: reorder within column
                }}
                onDragRelease={({ from, to, data }) => {
                  if (from !== to) {
                    const movedProject = data[to];
                    moveProject(movedProject.id, status);
                  }
                }}
                containerStyle={{ marginTop: 12 }}
              />
            </View>
          );
        })}
      </ScrollView>

      {/* Project Form Modal */}
      <Modal visible={showForm} animationType="slide">
        <ScrollView style={{ flex: 1, backgroundColor: '#F8F1E9', padding: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#0A3D2E', marginBottom: 20 }}>
            New Family Project
          </Text>

          <TextInput
            placeholder="Project Title"
            value={form.title}
            onChangeText={(t) => setForm({ ...form, title: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />
          <TextInput
            placeholder="Description"
            value={form.description}
            onChangeText={(t) => setForm({ ...form, description: t })}
            multiline
            numberOfLines={4}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />

          <Text style={{ fontWeight: '600', marginBottom: 8 }}>Status</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            {(['Planning', 'Ongoing', 'On Hold', 'Completed'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setForm({ ...form, status: s })}
                style={{
                  backgroundColor: form.status === s ? '#F4A38B' : '#E0D6C9',
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  borderRadius: 25,
                }}
              >
                <Text style={{ color: form.status === s ? 'white' : '#333' }}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            placeholder="Budget (₦)"
            value={form.budget}
            onChangeText={(t) => setForm({ ...form, budget: t })}
            keyboardType="numeric"
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />
          <TextInput
            placeholder="Lead Member"
            value={form.lead}
            onChangeText={(t) => setForm({ ...form, lead: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />
          <TextInput
            placeholder="Timeline (e.g., Q4 2025)"
            value={form.timeline}
            onChangeText={(t) => setForm({ ...form, timeline: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />

          <TouchableOpacity
            onPress={pickImages}
            style={{ backgroundColor: '#8FA186', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 12 }}
          >
            <Text style={{ color: 'white', fontWeight: 'bold' }}>
              Add Photos ({form.images.length})
            </Text>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <TouchableOpacity
              onPress={() => setShowForm(false)}
              style={{ backgroundColor: '#ccc', padding: 16, borderRadius: 12, flex: 1, marginRight: 8 }}
            >
              <Text style={{ textAlign: 'center', fontWeight: 'bold' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={createProject}
              style={{ backgroundColor: '#F4A38B', padding: 16, borderRadius: 12, flex: 1, marginLeft: 8 }}
            >
              <Text style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
                Create Project
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Modal>
    </View>
  );
}