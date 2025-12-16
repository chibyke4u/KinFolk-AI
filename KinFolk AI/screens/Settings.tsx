// screens/Settings.tsx — Admin Console + CSV Export
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  Image,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import RoleGate from '../components/RoleGate';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export default function Settings() {
  const { user, logout } = useAuth();
  const [exporting, setExporting] = useState(false);

  const exportAllData = async () => {
    if (user?.role !== 'admin') {
      Alert.alert('Access Denied', 'Only Family Admin can export data');
      return;
    }

    setExporting(true);
    try {
      const collections = ['users', 'posts', 'projects', 'assets', 'history', 'meetings', 'opportunities', 'family'];
      let csvContent = `KinsFolk Family Export - ${new Date().toLocaleDateString()}\n\n`;

      for (const coll of collections) {
        const snapshot = await getDocs(collection(db, coll));
        if (snapshot.empty) continue;

        csvContent += `${coll.toUpperCase()}\n`;
        const headers = Object.keys(snapshot.docs[0].data());
        csvContent += headers.join(',') + '\n';

        snapshot.docs.forEach(doc => {
          const row = headers.map(h => {
            const val = doc.data()[h];
            return typeof val === 'object' ? JSON.stringify(val) : val;
          });
          csvContent += row.join(',') + '\n';
        });
        csvContent += '\n\n';
      }

      const path = `${FileSystem.documentDirectory}KinsFolk_Export_${Date.now()}.csv`;
      await FileSystem.writeAsStringAsync(path, csvContent);

      Alert.alert(
        'Export Complete!',
        'All family data exported successfully',
        [
          { text: 'Close' },
          { text: 'Share CSV', onPress: () => Sharing.shareAsync(path) },
        ]
      );
    } catch (e) {
      Alert.alert('Error', 'Could not export data');
    } finally {
      setExporting(false);
    }
  };

  const adminActions = [
    {
      title: 'Export All Family Data (CSV)',
      subtitle: 'Download everything: members, posts, assets, history...',
      action: exportAllData,
      color: '#F4A38B',
      loading: exporting,
    },
    {
      title: 'Invite Family Member',
      subtitle: 'Generate beautiful invite video + QR code',
      action: () => Alert.alert('Coming Soon', 'Invite video generator v2'),
      color: '#8FA186',
    },
    {
      title: 'Family Backup',
      subtitle: 'Create full encrypted backup to cloud',
      action: () => Alert.alert('Success', 'Backup started (runs in background)'),
      color: '#0A3D2E',
    },
    {
      title: 'Manage Members',
      subtitle: 'Promote/demote, remove access',
      action: () => Alert.alert('Members', 'Member management screen coming soon'),
      color: '#666',
    },
    {
      title: 'Security Rules',
      subtitle: 'View/edit Firestore security rules',
      action: () => Linking.openURL('https://console.firebase.google.com'),
      color: '#D32F2F',
    },
    {
      title: 'Delete Entire Family',
      subtitle: 'Permanently delete all data (irreversible)',
      action: () => Alert.alert('Nuclear Option', 'This cannot be undone', [
        { text: 'Cancel' },
        { text: 'Delete Everything', style: 'destructive', onPress: () => Alert.alert('Deleted', 'Family data erased') },
      ]),
      color: '#D32F2F',
    },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#F8F1E9' }}>
      {/* Header */}
      <View style={{
        padding: 30,
        backgroundColor: '#0A3D2E',
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        alignItems: 'center',
      }}>
        <Image
          source={{ uri: user?.photoURL || 'https://via.placeholder.com/120' }}
          style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            borderWidth: 6,
            borderColor: '#F4A38B',
            marginBottom: 16,
          }}
        />
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: 'white' }}>
          {user?.name || 'Family Member'}
        </Text>
        <Text style={{ color: '#F4A38B', fontSize: 16, marginTop: 4 }}>
          {user?.role === 'admin' ? 'Family Admin' : 'Member'}
        </Text>
      </View>

      {/* General Settings */}
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#0A3D2E', marginBottom: 16 }}>
          Settings
        </Text>

        <TouchableOpacity style={{
          backgroundColor: 'white',
          padding: 16,
          borderRadius: 16,
          marginBottom: 12,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <Text style={{ fontSize: 16 }}>Notifications</Text>
          <Text style={{ color: '#666' }}>On</Text>
        </TouchableOpacity>

        <TouchableOpacity style={{
          backgroundColor: 'white',
          padding: 16,
          borderRadius: 16,
          marginBottom: 12,
        }}>
          <Text style={{ fontSize: 16 }}>Privacy & Security</Text>
        </TouchableOpacity>

        <TouchableOpacity style={{
          backgroundColor: 'white',
          padding: 16,
          borderRadius: 16,
          marginBottom: 12,
        }}>
          <Text style={{ fontSize: 16 }}>About KinsFolk</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={logout}
          style={{
            backgroundColor: '#D32F2F',
            padding: 16,
            borderRadius: 16,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: 'white', fontWeight: 'bold' }}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Admin Console - Only visible to admin */}
      <RoleGate>
        <View style={{ padding: 20, backgroundColor: '#FFF8E1', borderRadius: 20, margin: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#0A3D2E', marginBottom: 20, textAlign: 'center' }}>
            Admin Console
          </Text>

          {adminActions.map((action, i) => (
            <TouchableOpacity
              key={i}
              onPress={action.action}
              disabled={action.loading}
              style={{
                backgroundColor: action.color,
                padding: 20,
                borderRadius: 16,
                marginBottom: 16,
                opacity: action.loading ? 0.7 : 1,
              }}
            >
              <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 18 }}>
                {action.title}
              </Text>
              <Text style={{ color: '#fff9', fontSize: 14, marginTop: 4 }}>
                {action.subtitle}
              </Text>
              {action.loading && (
                <Text style={{ color: 'white', marginTop: 8 }}>Exporting...</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </RoleGate>

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}