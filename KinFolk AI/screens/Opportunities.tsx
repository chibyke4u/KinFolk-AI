// screens/Opportunities.tsx — Family Job Board
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Linking,
  Image,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import RoleGate from '../components/RoleGate';
import {
  collection,
  onSnapshot,
  addDoc,
  doc,
  deleteDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase';
import * as ImagePicker from 'expo-image-picker';

type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  type: 'Full-time' | 'Part-time' | 'Contract' | 'Internship' | 'Remote';
  salary?: string;
  description: string;
  requirements: string;
  applyLink?: string;
  contactEmail?: string;
  postedBy: string;
  postedAt: string;
  image?: string;
};

export default function Opportunities() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    company: '',
    location: '',
    type: 'Full-time' as Job['type'],
    salary: '',
    description: '',
    requirements: '',
    applyLink: '',
    contactEmail: '',
    image: '',
  });

  useEffect(() => {
    const q = query(collection(db, 'opportunities'), orderBy('postedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Job));
      setJobs(data);
    });
    return unsubscribe;
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled) {
      setForm({ ...form, image: result.assets[0].uri });
    }
  };

  const postJob = async () => {
    if (!form.title || !form.company || !form.description) {
      Alert.alert('Missing', 'Title, company, and description are required');
      return;
    }

    await addDoc(collection(db, 'opportunities'), {
      ...form,
      postedBy: user?.name || 'Family Member',
      postedAt: new Date().toISOString(),
    });

    Alert.alert('Success', 'Job opportunity posted to the family!');
    setShowForm(false);
    setForm({
      title: '',
      company: '',
      location: '',
      type: 'Full-time',
      salary: '',
      description: '',
      requirements: '',
      applyLink: '',
      contactEmail: '',
      image: '',
    });
  };

  const applyToJob = (job: Job) => {
    if (job.applyLink) {
      Linking.openURL(job.applyLink);
    } else if (job.contactEmail) {
      Linking.openURL(`mailto:${job.contactEmail}?subject=Job Application: ${job.title}`);
    } else {
      Alert.alert('Apply', `Contact ${job.postedBy} directly for this opportunity`);
    }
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
          Opportunities
        </Text>
        <Text style={{ color: '#F4A38B', textAlign: 'center', marginTop: 4 }}>
          Jobs, internships, and growth for our family
        </Text>
      </View>

      <ScrollView>
        {jobs.length === 0 ? (
          <View style={{ padding: 60, alignItems: 'center' }}>
            <Text style={{ fontSize: 18, color: '#888', textAlign: 'center' }}>
              No opportunities yet
            </Text>
            <RoleGate>
              <TouchableOpacity onPress={() => setShowForm(true)} style={{ marginTop: 20 }}>
                <Text style={{ color: '#F4A38B', fontWeight: 'bold' }}>
                  Be the first to post a job!
                </Text>
              </TouchableOpacity>
            </RoleGate>
          </View>
        ) : (
          jobs.map((job) => (
            <View
              key={job.id}
              style={{
                backgroundColor: 'white',
                margin: 16,
                borderRadius: 16,
                overflow: 'hidden',
                shadowColor: '#000',
                shadowOpacity: 0.1,
                elevation: 4,
              }}
            >
              {job.image && (
                <Image
                  source={{ uri: job.image }}
                  style={{ width: '100%', height: 180 }}
                  resizeMode="cover"
                />
              )}

              <View style={{ padding: 20 }}>
                <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#0A3D2E' }}>
                  {job.title}
                </Text>
                <Text style={{ fontSize: 18, color: '#F4A38B', marginVertical: 4 }}>
                  {job.company}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginVertical: 12 }}>
                  <View style={{ backgroundColor: '#E0D6C9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 }}>
                    <Text style={{ fontSize: 12, fontWeight: '600' }}>{job.location}</Text>
                  </View>
                  <View style={{ backgroundColor: '#8FA186', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 }}>
                    <Text style={{ fontSize: 12, color: 'white', fontWeight: '600' }}>{job.type}</Text>
                  </View>
                  {job.salary && (
                    <View style={{ backgroundColor: '#F4A38B', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 }}>
                      <Text style={{ fontSize: 12, color: 'white', fontWeight: '600' }}>{job.salary}</Text>
                    </View>
                  )}
                </View>

                <Text style={{ color: '#666', lineHeight: 22, marginBottom: 12 }}>
                  {job.description}
                </Text>

                {job.requirements && (
                  <>
                    <Text style={{ fontWeight: 'bold', color: '#0A3D2E', marginBottom: 8 }}>
                      Requirements:
                    </Text>
                    <Text style={{ color: '#666', lineHeight: 20 }}>
                      {job.requirements}
                    </Text>
                  </>
                )}

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }}>
                  <TouchableOpacity
                    onPress={() => applyToJob(job)}
                    style={{
                      backgroundColor: '#F4A38B',
                      paddingHorizontal: 24,
                      paddingVertical: 14,
                      borderRadius: 30,
                    }}
                  >
                    <Text style={{ color: 'white', fontWeight: 'bold' }}>Apply Now</Text>
                  </TouchableOpacity>

                  <RoleGate>
                    <TouchableOpacity
                      onPress={() => {
                        Alert.alert('Delete Job', 'Are you sure?', [
                          { text: 'Cancel' },
                          { text: 'Delete', style: 'destructive', onPress: () => deleteDoc(doc(db, 'opportunities', job.id)) },
                        ]);
                      }}
                    >
                      <Text style={{ color: '#D32F2F' }}>Delete</Text>
                    </TouchableOpacity>
                  </RoleGate>
                </View>

                <Text style={{ fontSize: 12, color: '#888', marginTop: 12 }}>
                  Posted by {job.postedBy} • {new Date(job.postedAt).toLocaleDateString()}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Floating Add Button */}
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
          }}
        >
          <Text style={{ color: 'white', fontSize: 32 }}>+</Text>
        </TouchableOpacity>
      </RoleGate>

      {/* Job Form Modal */}
      <Modal visible={showForm} animationType="slide">
        <ScrollView style={{ flex: 1, backgroundColor: '#F8F1E9', padding: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#0A3D2E', marginBottom: 20 }}>
            Post a Job Opportunity
          </Text>

          <TextInput
            placeholder="Job Title"
            value={form.title}
            onChangeText={(t) => setForm({ ...form, title: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />
          <TextInput
            placeholder="Company"
            value={form.company}
            onChangeText={(t) => setForm({ ...form, company: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />
          <TextInput
            placeholder="Location (e.g. Lagos, Remote)"
            value={form.location}
            onChangeText={(t) => setForm({ ...form, location: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />

          <Text style={{ fontWeight: '600', marginBottom: 8 }}>Job Type</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            {(['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setForm({ ...form, type: t })}
                style={{
                  backgroundColor: form.type === t ? '#F4A38B' : '#E0D6C9',
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 25,
                }}
              >
                <Text style={{ color: form.type === t ? 'white' : '#333' }}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            placeholder="Salary Range (optional)"
            value={form.salary}
            onChangeText={(t) => setForm({ ...form, salary: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />
          <TextInput
            placeholder="Job Description"
            value={form.description}
            onChangeText={(t) => setForm({ ...form, description: t })}
            multiline
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12, minHeight: 120 }}
          />
          <TextInput
            placeholder="Requirements (one per line)"
            value={form.requirements}
            onChangeText={(t) => setForm({ ...form, requirements: t })}
            multiline
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12, minHeight: 100 }}
          />
          <TextInput
            placeholder="Application Link (optional)"
            value={form.applyLink}
            onChangeText={(t) => setForm({ ...form, applyLink: t })}
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />
          <TextInput
            placeholder="Contact Email (optional)"
            value={form.contactEmail}
            onChangeText={(t) => setForm({ ...form, contactEmail: t })}
            keyboardType="email-address"
            style={{ backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 12 }}
          />

          <TouchableOpacity
            onPress={pickImage}
            style={{
              backgroundColor: form.image ? '#F4A38B' : '#8FA186',
              padding: 16,
              borderRadius: 12,
              alignItems: 'center',
              marginBottom: 20,
            }}
          >
            <Text style={{ color: 'white', fontWeight: 'bold' }}>
              {form.image ? 'Image Added' : 'Add Company Logo / Banner'}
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
              onPress={postJob}
              style={{ backgroundColor: '#F4A38B', padding: 16, borderRadius: 12, flex: 1, marginLeft: 8 }}
            >
              <Text style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
                Post Job
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Modal>
    </View>
  );
}