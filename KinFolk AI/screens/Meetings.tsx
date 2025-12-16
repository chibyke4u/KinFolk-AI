// screens/Meetings.tsx — Monthly Family Meeting Timetable + Agenda + Minutes
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  StyleSheet,
  Platform,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { useAuth } from '../contexts/AuthContext';
import RoleGate from '../components/RoleGate';
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';

export default function Meetings() {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState(null); // For editing minutes
  const [form, setForm] = useState({
    title: `Monthly Family Meeting – ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}`,
    date: '',
    time: '',
    location: '',
    agenda: '',
  });

  useEffect(() => {
    const q = query(collection(db, 'meetings'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snap) => {
      const data = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setMeetings(data);
    });
    return unsubscribe;
  }, []);

  const markedDates = {};
  meetings.forEach((m) => {
    markedDates[m.date] = { marked: true, dotColor: '#F4A38B' };
  });

  const upcomingMeeting = meetings.find(
    (m) => new Date(m.date) >= new Date()
  );

  const scheduleOrUpdateMeeting = async () => {
    if (!form.date || !form.time || !form.location || !form.agenda) {
      Alert.alert('Missing Fields', 'Please fill date, time, location, and agenda');
      return;
    }

    if (selectedMeeting) {
      // Update existing (e.g., add minutes)
      await updateDoc(doc(db, 'meetings', selectedMeeting.id), {
        minutes: form.agenda, // Reuse agenda field for minutes when editing
      });
      Alert.alert('Updated', 'Meeting minutes saved');
    } else {
      // Create new
      await addDoc(collection(db, 'meetings'), {
        ...form,
        hostedBy: user?.name || 'Admin',
        createdAt: new Date(),
        minutes: '', // Previous minutes added later
      });
      Alert.alert('Success', 'Monthly meeting scheduled!\nNotifications & reminders will be sent');
    }

    setShowForm(false);
    setSelectedMeeting(null);
    setForm({
      title: `Monthly Family Meeting – ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}`,
      date: '',
      time: '',
      location: '',
      agenda: '',
    });
  };

  const openMinutesEditor = (meeting) => {
    setSelectedMeeting(meeting);
    setForm({
      ...form,
      agenda: meeting.minutes || '',
      title: `${meeting.title} – Minutes`,
    });
    setShowForm(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8F1E9' }}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Monthly Family Meetings</Text>
        <Text style={styles.headerSubtitle}>
          Building our legacy together
        </Text>
      </View>

      {/* Upcoming Meeting Card */}
      {upcomingMeeting && (
        <View style={styles.upcomingCard}>
          <Text style={styles.upcomingTitle}>Next Meeting</Text>
          <Text style={styles.upcomingDate}>
            {new Date(upcomingMeeting.date).toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
          <Text style={styles.upcomingDetail}>
            {upcomingMeeting.time} • {upcomingMeeting.location}
          </Text>
          <Text style={styles.agendaLabel}>Prominent Agenda:</Text>
          <Text style={styles.agendaText}>{upcomingMeeting.agenda}</Text>
        </View>
      )}

      {/* Calendar */}
      <View style={styles.calendarContainer}>
        <Calendar
          markedDates={markedDates}
          onDayPress={(day) => {
            setForm({ ...form, date: day.dateString });
          }}
          theme={{
            todayTextColor: '#F4A38B',
            selectedDayBackgroundColor: '#0A3D2E',
            arrowColor: '#0A3D2E',
            monthTextColor: '#0A3D2E',
          }}
        />
      </View>

      {/* Admin Button */}
      <RoleGate>
        <TouchableOpacity
          onPress={() => setShowForm(true)}
          style={styles.adminButton}
        >
          <Text style={styles.adminButtonText}>
            {selectedMeeting ? 'Edit Minutes' : 'Schedule Next Meeting'}
          </Text>
        </TouchableOpacity>
      </RoleGate>

      {/* Previous Meetings List */}
      <ScrollView style={{ flex: 1, marginTop: 20 }}>
        <Text style={styles.sectionTitle}>Previous Meetings</Text>
        {meetings
          .filter((m) => new Date(m.date) < new Date())
          .map((m) => (
            <View key={m.id} style={styles.meetingCard}>
              <Text style={styles.meetingTitle}>{m.title}</Text>
              <Text style={styles.meetingDetail}>
                {new Date(m.date).toLocaleDateString()} • {m.time}
              </Text>
              <Text style={styles.meetingDetail}>Location: {m.location}</Text>
              <Text style={styles.agendaLabel}>Agenda:</Text>
              <Text style={styles.agendaText}>{m.agenda}</Text>

              {m.minutes ? (
                <>
                  <Text style={styles.agendaLabel}>Minutes:</Text>
                  <Text style={styles.agendaText}>{m.minutes}</Text>
                </>
              ) : (
                <RoleGate>
                  <TouchableOpacity
                    onPress={() => openMinutesEditor(m)}
                    style={styles.editMinutesButton}
                  >
                    <Text style={styles.editMinutesText}>Add Minutes</Text>
                  </TouchableOpacity>
                </RoleGate>
              )}
            </View>
          ))}
      </ScrollView>

      {/* Meeting Form Modal */}
      <Modal visible={showForm} animationType="slide">
        <View style={{ flex: 1, backgroundColor: '#F8F1E9', padding: 20 }}>
          <Text style={styles.modalTitle}>
            {selectedMeeting ? 'Add/Edit Minutes' : 'Schedule Monthly Meeting'}
          </Text>

          {!selectedMeeting && (
            <>
              <TextInput
                placeholder="Title (auto-filled)"
                value={form.title}
                onChangeText={(t) => setForm({ ...form, title: t })}
                style={styles.input}
              />
              <Text style={styles.label}>Selected Date: {form.date || 'Tap calendar'}</Text>
              <TextInput
                placeholder="Time (e.g. 4:00 PM)"
                value={form.time}
                onChangeText={(t) => setForm({ ...form, time: t })}
                style={styles.input}
              />
              <TextInput
                placeholder="Location (e.g. Uncle John's House or Zoom)"
                value={form.location}
                onChangeText={(t) => setForm({ ...form, location: t })}
                style={styles.input}
              />
            </>
          )}

          <Text style={styles.label}>
            {selectedMeeting ? 'Meeting Minutes' : 'Prominent Agenda'}
          </Text>
          <TextInput
            placeholder={selectedMeeting ? 'Write minutes from last meeting...' : 'Main topics to discuss...'}
            value={form.agenda}
            onChangeText={(t) => setForm({ ...form, agenda: t })}
            multiline
            style={[styles.input, { minHeight: 200, textAlignVertical: 'top' }]}
          />

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <TouchableOpacity
              onPress={() => {
                setShowForm(false);
                setSelectedMeeting(null);
              }}
              style={styles.cancelButton}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={scheduleOrUpdateMeeting} style={styles.saveButton}>
              <Text style={styles.buttonText}>
                {selectedMeeting ? 'Save Minutes' : 'Schedule Meeting'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: 30,
    backgroundColor: '#0A3D2E',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    color: '#F4A38B',
    marginTop: 8,
  },
  upcomingCard: {
    backgroundColor: '#F4A38B',
    margin: 20,
    padding: 20,
    borderRadius: 20,
    alignItems: 'center',
  },
  upcomingTitle: {
    fontSize: 18,
    color: 'white',
  },
  upcomingDate: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginVertical: 8,
  },
  upcomingDetail: {
    color: 'white',
    fontSize: 16,
  },
  agendaLabel: {
    fontWeight: 'bold',
    color: '#0A3D2E',
    marginTop: 12,
  },
  agendaText: {
    color: '#444',
    lineHeight: 22,
  },
  calendarContainer: {
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 16,
    padding: 10,
  },
  adminButton: {
    backgroundColor: '#F4A38B',
    padding: 16,
    marginHorizontal: 20,
    borderRadius: 16,
  },
  adminButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0A3D2E',
    marginLeft: 20,
    marginBottom: 10,
  },
  meetingCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    elevation: 4,
  },
  meetingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0A3D2E',
  },
  meetingDetail: {
    color: '#666',
    marginVertical: 4,
  },
  editMinutesButton: {
    backgroundColor: '#8FA186',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  editMinutesText: {
    color: 'white',
    fontWeight: 'bold',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0A3D2E',
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    fontWeight: '600',
    color: '#0A3D2E',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0D6C9',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#ccc',
    padding: 16,
    borderRadius: 12,
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#F4A38B',
    padding: 16,
    borderRadius: 12,
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});