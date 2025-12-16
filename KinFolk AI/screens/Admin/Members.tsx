// screens/Admin/Members.tsx — Family Member Management (Admin Only)
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  Image,
  RefreshControl,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import RoleGate from '../../components/RoleGate';
import { collection, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';

type FamilyMember = {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  role: 'admin' | 'member';
  joinedAt: string;
  lastLogin?: string;
  postsCount?: number;
};

export default function Members() {
  const { user } = useAuth();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadMembers = () => {
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as FamilyMember));
      setMembers(data.sort((a, b) => a.name.localeCompare(b.name)));
      setRefreshing(false);
    });
    return unsubscribe;
  };

  useEffect(() => {
    const unsubscribe = loadMembers();
    return unsubscribe;
  }, []);

  const changeRole = async (memberId: string, currentRole: 'admin' | 'member') => {
    const newRole = currentRole === 'admin' ? 'member' : 'admin';

    Alert.alert(
      'Change Role',
      `Make this user ${newRole.toUpperCase()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            await updateDoc(doc(db, 'users', memberId), { role: newRole });
            Alert.alert('Success', `User is now ${newRole}`);
          },
        },
      ]
    );
  };

  const removeMember = async (memberId: string, memberName: string) => {
    if (memberId === user?.uid) {
      Alert.alert('Error', 'You cannot remove yourself');
      return;
    }

    Alert.alert(
      'Remove Member',
      `Permanently remove ${memberName} from the family?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await deleteDoc(doc(db, 'users', memberId));
            Alert.alert('Removed', `${memberName} has been removed`);
          },
        },
      ]
    );
  };

  const renderMember = ({ item }: { item: FamilyMember }) => {
    const isYou = item.id === user?.uid;

    return (
      <View style={{
        backgroundColor: 'white',
        marginHorizontal: 16,
        marginVertical: 8,
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.1,
        elevation: 4,
      }}>
        <Image
          source={{ uri: item.photoURL || 'https://via.placeholder.com/80' }}
          style={{
            width: 70,
            height: 70,
            borderRadius: 35,
            borderWidth: 3,
            borderColor: item.role === 'admin' ? '#F4A38B' : '#8FA186',
          }}
        />

        <View style={{ flex: 1, marginLeft: 16 }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#0A3D2E' }}>
            {item.name} {isYou && '(You)'}
          </Text>
          <Text style={{ color: '#666', fontSize: 14 }}>{item.email}</Text>
          <Text style={{ color: '#888', fontSize: 12 }}>
            Joined {item.joinedAt?.split('T')[0] || 'Unknown'}
          </Text>
          {item.lastLogin && (
            <Text style={{ color: '#888', fontSize: 12 }}>
              Last seen: {new Date(item.lastLogin).toLocaleDateString()}
            </Text>
          )}
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{
            fontSize: 14,
            fontWeight: 'bold',
            color: item.role === 'admin' ? '#F4A38B' : '#8FA186',
            marginBottom: 8,
          }}>
            {item.role.toUpperCase()}
          </Text>

          {!isYou && (
            <>
              <TouchableOpacity
                onPress={() => changeRole(item.id, item.role)}
                style={{
                  backgroundColor: item.role === 'admin' ? '#D32F2F' : '#8FA186',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 20,
                  marginBottom: 8,
                }}
              >
                <Text style={{ color: 'white', fontSize: 12 }}>
                  {item.role === 'admin' ? 'Demote' : 'Make Admin'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => removeMember(item.id, item.name)}
                style={{
                  backgroundColor: '#D32F2F',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 20,
                }}
              >
                <Text style={{ color: 'white', fontSize: 12 }}>Remove</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#111' }}>
      {/* Dark Admin Header */}
      <View style={{
        padding: 30,
        backgroundColor: '#000',
        alignItems: 'center',
        borderBottomWidth: 3,
        borderColor: '#F4A38B',
      }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#F4A38B' }}>
          MANAGE MEMBERS
        </Text>
        <Text style={{ color: '#fff', fontSize: 16, marginTop: 8 }}>
          {members.length} family members
        </Text>
      </View>

      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        renderItem={renderMember}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadMembers();
            }}
            colors={['#F4A38B']}
          />
        }
        ListEmptyComponent={
          <View style={{ padding: 60, alignItems: 'center' }}>
            <Text style={{ color: '#aaa', fontSize: 18 }}>
              No members yet
            </Text>
          </View>
        }
      />

      <View style={{ height: 100 }} />
    </View>
  );
}