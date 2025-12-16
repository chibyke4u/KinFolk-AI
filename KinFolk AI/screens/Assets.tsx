// screens/Assets.tsx — With Asset History + Shareable Cards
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
  Share,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import RoleGate from '../components/RoleGate';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, storage } from '../firebase';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const screenWidth = Dimensions.get('window').width;

type HistoryEntry = {
  date: string;
  value: string;
  note?: string;
};

type Asset = {
  id: string;
  name: string;
  type: 'Property' | 'Vehicle' | 'Investment' | 'Jewelry' | 'Other';
  currentValue: string;
  location?: string;
  description?: string;
  photos: string[];
  acquiredDate?: string;
  owner?: string;
  history: HistoryEntry[]; // ← NEW: Value history
};

export default function Assets() {
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showHistoryForm, setShowHistoryForm] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [form, setForm] = useState({
    name: '',
    type: 'Property' as Asset['type'],
    currentValue: '',
    location: '',
    description: '',
    photos: [] as string[],
    acquiredDate: '',
    owner: '',
  });
  const [historyEntry, setHistoryEntry] = useState({
    date: new Date().toISOString().split('T')[0],
    value: '',
    note: '',
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'assets'), (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        history: [], // Default
        ...doc.data(),
      } as Asset));
      setAssets(data);
    });
    return unsubscribe;
  }, []);

  const totalValue = assets.reduce((sum, asset) => {
    const val = parseFloat(asset.currentValue.replace(/[^0-9.-]+/g, '')) || 0;
    return sum + val;
  }, 0);

  const pickPhotos = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      const uris = result.assets.map((a) => a.uri);
      setForm({ ...form, photos: [...form.photos, ...uris] });
    }
  };

  const uploadPhotos = async (uris: string[]) => {
    const urls = [];
    for (const uri of uris) {
      const response = await fetch(uri);
      const blob = await response.blob();
      const filename = uri.substring(uri.lastIndexOf('/') + 1);
      const storageRef = ref(storage, `assets/${Date.now()}_${filename}`);
      await uploadBytes(storageRef, blob);
      const url = await getDownloadURL(storageRef);
      urls.push(url);
    }
    return urls;
  };

  const saveAsset = async () => {
    if (!form.name || !form.currentValue) {
      Alert.alert('Missing', 'Name and value are required');
      return;
    }

    const uploadedPhotos = await uploadPhotos(form.photos);

    await addDoc(collection(db, 'assets'), {
      ...form,
      currentValue: form.currentValue,
      photos: uploadedPhotos,
      history: [{
        date: new Date().toISOString().split('T')[0],
        value: form.currentValue,
        note: 'Initial value',
      }],
      createdBy: user?.name || 'Admin',
      createdAt: new Date(),
    });

    Alert.alert('Success', 'Family asset added with history');
    setShowForm(false);
    resetForm();
  };

  const addHistoryEntry = async () => {
    if (!selectedAsset || !historyEntry.value) return;

    const newHistory = [...(selectedAsset.history || []), historyEntry];

    await updateDoc(doc(db, 'assets', selectedAsset.id), {
      history: newHistory,
      currentValue: historyEntry.value, // Update current value
    });

    Alert.alert('Updated', 'Value history added');
    setShowHistoryForm(false);
    setHistoryEntry({ date: new Date().toISOString().split('T')[0], value: '', note: '' });
  };

  const shareAsset = async (asset: Asset) => {
    const message = `
*FAMILY ASSET*  
*${asset.name}* (${asset.type})  
Value: ₦${asset.currentValue}  
${asset.location ? 'Location: ' + asset.location : ''}
${asset.description ? '\n' + asset.description : ''}

Shared from KinsFolk – our family legacy app ❤️
    `.trim();

    try {
      await Share.share({
        message,
        url: asset.photos[0] || undefined,
        title: asset.name,
      });
    } catch (e) {
      Alert.alert('Error', 'Could not share');
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      type: 'Property',
      currentValue: '',
      location: '',
      description: '',
      photos: [],
      acquiredDate: '',
      owner: '',
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8F1E9' }}>
      {/* Header */}
      <View style={{
        padding: 30,
        backgroundColor: '#0A3D2E',
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        alignItems: 'center',
      }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: 'white' }}>
          Family Assets
        </Text>
        <Text style={{ color: '#F4A38B', fontSize: 18, marginTop: 8 }}>
          Total Value: ₦{totalValue.toLocaleString()}
        </Text>
      </View>

      {/* Admin Add Button */}
      <RoleGate>
        <TouchableOpacity
          onPress={() => setShowForm(true)}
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
            zIndex: 10,
          }}
        >
          <Text style={{ color: 'white', fontSize: 32 }}>+</Text>
        </TouchableOpacity>
      </RoleGate>

      {/* Assets List */}
      <ScrollView style={{ flex: 1 }}>
        {assets.length === 0 ? (
          <View style={{ padding: 60, alignItems: 'center' }}>
            <Text style={{ fontSize: 18, color: '#888' }}>
              No family assets recorded yet
            </Text>
          </View>
        ) : (
          assets.map((asset) => (
            <View
              key={asset.id}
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
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#0A3D2E' }}>
                    {asset.name}
                  </Text>
                  <Text style={{ fontSize: 18, color: '#F4A38B', fontWeight: 'bold' }}>
                    ₦{asset.currentValue}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => shareAsset(asset)}>
                  <Text style={{ color: '#8FA186', fontWeight: 'bold' }}>Share</Text>
                </TouchableOpacity>
              </View>

              <Text style={{ color: '#666', marginVertical: 8 }}>
                {asset.type} • Acquired {asset.acquiredDate || 'Unknown'}
              </Text>

              {asset.history && asset.history.length > 1 && (
                <View style={{ marginTop: 16 }}>
                  <Text style={{ fontWeight: 'bold', color: '#0A3D2E' }}>Value History</Text>
                  <LineChart
                    data={{
                      labels: asset.history.map(h => h.date.slice(5)),
                      datasets: [{ data: asset.history.map(h => parseFloat(h.value.replace(/[^0-9.-]+/g, '')) || 0) }]
                    }}
                    width={screenWidth - 80}
                    height: 180
                    chartConfig={{
                      backgroundGradientFrom: '#fff',
                      backgroundGradientTo: '#fff',
                      color: () => '#F4A38B',
                    }}
                    bezier
                    style={{ borderRadius: 16 }}
                  />
                  <RoleGate>
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedAsset(asset);
                        setShowHistoryForm(true);
                      }}
                      style={{ marginTop: 8, alignSelf: 'center' }}
                    >
                      <Text style={{ color: '#F4A38B' }}>Add Value Update</Text>
                    </TouchableOpacity>
                  </RoleGate>
                </View>
              )}

              {/* Photos & Details */}
              {asset.photos.length > 0 && (
                <ScrollView horizontal style={{ marginTop: 12 }}>
                  {asset.photos.map((photo, i) => (
                    <Image key={i} source={{ uri: photo }} style={{ width: 150, height: 150, borderRadius: 12, marginRight: 12 }} />
                  ))}
                </ScrollView>
              )}

              <RoleGate>
                <TouchableOpacity
                  onPress={() => deleteAsset(asset.id, asset.name)}
                  style={{ marginTop: 16, alignSelf: 'flex-end' }}
                >
                  <Text style={{ color: '#D32F2F' }}>Delete</Text>
                </TouchableOpacity>
              </RoleGate>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add Asset Modal */}
      <Modal visible={showForm} animationType="slide">
        {/* Same form as before */}
      </Modal>

      {/* History Entry Modal */}
      <Modal visible={showHistoryForm} animationType="slide">
        <View style={{ flex: 1, backgroundColor: '#F8F1E9', padding: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#0A3D2E' }}>
            Update Value History
          </Text>
          <Text style={{ marginVertical: 12 }}>
            Asset: {selectedAsset?.name}
          </Text>

          <TextInput
            placeholder="Date (YYYY-MM-DD)"
            value={historyEntry.date}
            onChangeText={(t) => setHistoryEntry({ ...historyEntry, date: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />
          <TextInput
            placeholder="New Value (₦)"
            value={historyEntry.value}
            onChangeText={(t) => setHistoryEntry({ ...historyEntry, value: t })}
            keyboardType="numeric"
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />
          <TextInput
            placeholder="Note (optional)"
            value={historyEntry.note}
            onChangeText={(t) => setHistoryEntry({ ...historyEntry, note: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 20 }}
          />

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <TouchableOpacity
              onPress={() => {
                setShowHistoryForm(false);
                setSelectedAsset(null);
              }}
              style={{ flex: 1, backgroundColor: '#ccc', padding: 16, borderRadius: 12 }}
            >
              <Text style={{ textAlign: 'center' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={addHistoryEntry}
              style={{ flex: 1, backgroundColor: '#F4A38B', padding: 16, borderRadius: 12 }}
            >
              <Text style={{ color: 'white', textAlign: 'center' }}>Add Entry</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}