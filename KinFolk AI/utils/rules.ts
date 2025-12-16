// utils/rules.ts — Firestore Security Rules for KinsFolk 2025
// Copy & paste this directly into Firebase Console → Firestore → Rules

const FIRESTORE_RULES = `
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isSignedIn() {
      return request.auth != null;
    }

    function isFamilyMember() {
      return isSignedIn() && 
        exists(/databases/$(database)/documents/users/$(request.auth.uid)) &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.familyId == "default-family";
    }

    function isAdmin() {
      return isFamilyMember() && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    function isResourceOwner(resource) {
      return isSignedIn() && resource.data.authorId == request.auth.uid;
    }

    // === PUBLIC: Allow read for authenticated family members ===
    match /{document=**} {
      allow read: if isFamilyMember();
    }

    // === USERS COLLECTION (Members & Admin) ===
    match /users/{userId} {
      allow read: if isFamilyMember();
      allow create: if isSignedIn(); // New signup
      allow update: if isAdmin() || request.auth.uid == userId; // Admin or self-edit
      allow delete: if isAdmin() && request.auth.uid != userId; // Can't delete self
    }

    // === POSTS (Family Feed) ===
    match /posts/{postId} {
      allow create: if isFamilyMember() && 
        (!('audio' in request.resource.data) && !('video' in request.resource.data) || isAdmin());
      allow update: if isAdmin() || isResourceOwner(resource);
      allow delete: if isAdmin() || isResourceOwner(resource);
    }

    // === PROJECTS (Kanban) — Admin Only ===
    match /projects/{projectId} {
      allow create, update, delete: if isAdmin();
    }

    // === ASSETS (Family Wealth) — Admin Only ===
    match /assets/{assetId} {
      allow create, update, delete: if isAdmin();
    }

    // === HISTORY (Stories with Audio/Video) — Admin Only ===
    match /history/{storyId} {
      allow create, update, delete: if isAdmin();
    }

    // === MEETINGS & REPORTS — Admin Only ===
    match /meetings/{meetingId} {
      allow create, update, delete: if isAdmin();
    }

    // === OPPORTUNITIES (Job Board) — Admin Only ===
    match /opportunities/{jobId} {
      allow create, update, delete: if isAdmin();
    }

    // === FAMILY TREE DATA ===
    match /family/{personId} {
      allow create: if isAdmin(); // Only admin adds people
      allow update: if isAdmin() || request.auth.uid == personId; // Self-edit or admin
      allow delete: if isAdmin();
    }

    // === CHAT (Real-time messages) ===
    match /chat/{messageId} {
      allow create: if isFamilyMember();
      allow update, delete: if isAdmin() || isResourceOwner(resource);
    }

    // === DENY EVERYTHING ELSE ===
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
`;

export default FIRESTORE_RULES;