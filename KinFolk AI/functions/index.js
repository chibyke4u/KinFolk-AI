// functions/index.js — All Cloud Functions for KinsFolk 2025
const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

// === 1. Monthly Meeting Notifications & Reminders ===
exports.onMeetingCreated = functions.firestore
  .document('meetings/{meetingId}')
  .onCreate(async (snap, context) => {
    const meeting = snap.data();

    // Immediate notification
    const payload = {
      notification: {
        title: 'Monthly Family Meeting Scheduled 🎉',
        body: `${meeting.title}\n${meeting.date} at ${meeting.time}\nLocation: ${meeting.location}\nAgenda: ${meeting.agenda.substring(0, 100)}...`,
      },
    };
    await admin.messaging().sendToTopic('family', payload);

    // Schedule reminders (2 weeks, 1 week, 1 day before)
    const meetingDate = new Date(meeting.date);
    const reminders = [
      { days: 14, title: '2 Weeks Reminder' },
      { days: 7, title: '1 Week Reminder' },
      { days: 1, title: 'Tomorrow!' },
    ];

    reminders.forEach(async (rem) => {
      const triggerDate = new Date(meetingDate);
      triggerDate.setDate(triggerDate.getDate() - rem.days);

      // Use Pub/Sub for scheduling
      const scheduledFunction = functions.pubsub.schedule(triggerDate.toISOString())
        .onRun(async () => {
          await admin.messaging().sendToTopic('family', {
            notification: {
              title: `${rem.title}: Family Meeting`,
              body: `${meeting.title} is in ${rem.days} days!\n${meeting.date} at ${meeting.time}\n${meeting.location}`,
            },
          });
        });

      // Deploy scheduled function (Firebase handles it)
      console.log(`Scheduled reminder for ${triggerDate}`);
    });
  });

// === 2. Monthly Digest (Every 1st of Month) ===
exports.monthlyDigest = functions.pubsub
  .schedule('1 of month 09:00')
  .timeZone('Africa/Lagos') // Change to your timezone
  .onRun(async (context) => {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    const postsSnap = await admin.firestore()
      .collection('posts')
      .where('timestamp', '>', lastMonth)
      .orderBy('timestamp', 'desc')
      .limit(10)
      .get();

    const posts = postsSnap.docs.map(doc => doc.data());

    const digestText = posts.length > 0
      ? `This month: ${posts.length} new memories!\nTop post: "${posts[0].content.substring(0, 50)}..." by ${posts[0].authorName}`
      : 'Quiet month — time to share more memories!';

    await admin.messaging().sendToTopic('family', {
      notification: {
        title: 'Monthly Family Digest 📬',
        body: digestText,
      },
    });

    // Optional: Send email via SendGrid or SMTP
  });

// === 3. User Profile Update → Push + Google Drive Backup ===
exports.onProfileUpdate = functions.firestore
  .document('users/{userId}')
  .onUpdate(async (change, context) => {
    const newData = change.after.data();
    const oldData = change.before.data();

    // Detect changes
    if (
      newData.name !== oldData.name ||
      newData.email !== oldData.email ||
      newData.phone !== oldData.phone ||
      newData.address !== oldData.address
    ) {
      // Push notification
      await admin.messaging().sendToTopic('family', {
        notification: {
          title: 'Profile Updated',
          body: `${newData.name} updated their contact information`,
        },
      });

      // Backup to Google Drive (via webhook or Drive API)
      // For now, log — you can connect to Drive API with service account
      console.log('Backup user data to Google Drive:', newData);
    }
  });

// === 4. Instant Push Notifications for Posts ===
exports.onNewPost = functions.firestore
  .document('posts/{postId}')
  .onCreate(async (snap) => {
    const post = snap.data();

    await admin.messaging().sendToTopic('family', {
      notification: {
        title: 'New Family Memory ❤️',
        body: `${post.authorName} shared: "${post.content?.substring(0, 60) || 'a photo'}..."`,
      },
    });
  });

// === Subscribe All Users to 'family' Topic on Signup ===
exports.subscribeToFamilyTopic = functions.auth
  .user()
  .onCreate(async (user) => {
    const token = await admin.messaging().getToken(user.uid); // Get FCM token
    if (token) {
      await admin.messaging().subscribeToTopic(token, 'family');
    }
  });