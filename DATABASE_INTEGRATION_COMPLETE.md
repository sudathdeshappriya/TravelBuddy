# Database Integration Complete

The WanderMate application has been successfully integrated with Supabase database. All authentication, profile, and user-related screens now use real database queries instead of mock data.

## 🎯 What Was Changed

### 1. Authentication Service ([auth.service.ts](src/services/auth.service.ts))
**Before:** Used mock data from localStorage and in-memory objects
**After:** Uses Supabase Authentication and queries the users table

#### Changes:
- ✅ `login()` - Now uses `supabase.auth.signInWithPassword()`
- ✅ `signup()` - Creates auth user with `supabase.auth.signUp()` and profile in users table
- ✅ `logout()` - Uses `supabase.auth.signOut()`
- ✅ `restoreSession()` - Restores Supabase session from stored tokens
- ✅ `getCurrentUserAsync()` - Fetches current user from database with all relations
- ✅ `updateProfile()` - Updates user profile, interests, and languages in database

**New Helper Function:**
- `mapSupabaseUserToUser()` - Converts Supabase user data to application User model, including:
  - User interests (from user_interests and interests tables)
  - User languages (from user_languages and languages tables)
  - All profile fields

### 2. Profile Service ([profile.service.ts](src/services/profile.service.ts)) - NEW FILE
**Purpose:** Dedicated service for profile-related database operations

#### Features:
- `getUserProfile(userId)` - Get any user's profile by ID
- `getCurrentUserProfile()` - Get current authenticated user's profile
- `updateProfile(userId, updates)` - Update user profile fields
- `getInterests()` - Fetch all available interests from database
- `getLanguages()` - Fetch all available languages from database
- `updateInterests(userId, interests)` - Update user's interests with automatic creation
- `updateLanguages(userId, languages)` - Update user's languages with automatic creation

### 3. Profile Screen ([ProfileScreen.tsx](src/screens/profile/ProfileScreen.tsx))
**Before:** Used `authService.getCurrentUser()` (synchronous, mock data)
**After:** Uses `profileService.getCurrentUserProfile()` (async, real database)

#### Changes:
- Added `loading` state
- Added `loadUserData()` async function
- Fetches real user data from Supabase on mount
- Refreshes data when screen gains focus

### 4. Home Screen ([HomeScreen.tsx](src/screens/home/HomeScreen.tsx))
**Before:** Used mock `currentUser` from mock.data
**After:** Fetches current user from Supabase database

#### Changes:
- Added `currentUser` state
- Loads user profile from `profileService.getCurrentUserProfile()`
- Shows loading state while fetching data
- Uses real user data for stats and header

### 5. Edit Profile Screen ([EditProfileScreen.tsx](src/screens/profile/EditProfileScreen.tsx))
**Before:** Used synchronous `authService.getCurrentUser()` on mount
**After:** Loads user data asynchronously from database

#### Changes:
- Added `useEffect` to load profile on mount
- Added `initialLoading` state
- Fetches current user with `profileService.getCurrentUserProfile()`
- Shows loading spinner while fetching initial data

### 6. App Component ([App.tsx](src/App.tsx))
**Before:** No session management
**After:** Checks and restores Supabase session on app load

#### Changes:
- Added `sessionChecked` and `isAuthenticated` state
- Added `useEffect` to restore session on mount
- Calls `authService.restoreSession()` to restore Supabase session
- Shows loading state while checking session

## 🗄️ Database Schema Used

The application now properly interacts with these Supabase tables:

### Core Tables:
- **users** - User profiles with all personal information
- **interests** - Available interests catalog
- **user_interests** - Junction table linking users to interests
- **languages** - Available languages catalog
- **user_languages** - Junction table linking users to languages with proficiency

### Data Flow:
```
Supabase Auth (authentication)
    ↓
users table (profile data)
    ↓
user_interests ← → interests (user's interests)
    ↓
user_languages ← → languages (user's languages)
```

## 🔐 Authentication Flow

### Login:
1. User enters email/password
2. `authService.login()` calls `supabase.auth.signInWithPassword()`
3. On success, fetches user profile with interests and languages
4. Returns complete User object

### Signup:
1. User enters name, email, password
2. `authService.signup()` creates auth user with Supabase
3. Creates profile record in users table
4. Returns new User object

### Session Restore:
1. App loads → `App.tsx` runs session check
2. `authService.restoreSession()` checks for existing Supabase session
3. If valid session exists, fetches full user profile
4. User stays logged in

### Logout:
1. `authService.logout()` calls `supabase.auth.signOut()`
2. Clears all Supabase session data
3. User redirected to login

## 📝 Environment Variables

Your `.env` file is already configured:
```
VITE_SUPABASE_URL=https://apoynjzshphcgruopjoi.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## ✅ Testing the Integration

### 1. Test Signup:
```bash
npm run dev
```
1. Navigate to signup screen
2. Create a new account
3. Check Supabase Dashboard → Authentication → Users (user should appear)
4. Check Supabase Dashboard → Table Editor → users (profile should exist)

### 2. Test Login:
1. Logout
2. Login with the account you created
3. Should see your profile data on Home screen
4. Navigate to Profile screen - should show your data

### 3. Test Profile Update:
1. Go to Profile → Edit Profile
2. Update name, bio, interests, languages
3. Save
4. Check Supabase Dashboard → users table (changes should be saved)
5. Refresh app - changes should persist

### 4. Test Session Persistence:
1. Login to the app
2. Close browser/tab completely
3. Reopen app
4. Should still be logged in (session restored from Supabase)

## 🔍 Debugging

### Check if Supabase is connected:
```javascript
// Open browser console on any page
console.log(supabase.auth.getSession())
```

### Check current user:
```javascript
// In browser console
const user = await profileService.getCurrentUserProfile()
console.log(user)
```

### Common Issues:

**Issue:** "Failed to load user profile"
- **Solution:** Check Supabase RLS policies are properly configured
- Run the SQL from `backend/supabase-complete-schema.sql`

**Issue:** User data not updating
- **Solution:** Check table permissions in Supabase Dashboard
- Ensure RLS policies allow authenticated users to update their own data

**Issue:** Session not restoring
- **Solution:** Clear browser cache and localStorage
- Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are correct

## 📚 API Reference

### authService

```typescript
// Login
const result = await authService.login({ email, password });

// Signup
const result = await authService.signup({ name, email, password });

// Logout
await authService.logout();

// Get current user (async)
const user = await authService.getCurrentUserAsync();

// Restore session
const result = await authService.restoreSession();

// Update profile
const result = await authService.updateProfile({
  name: 'New Name',
  bio: 'My bio',
  interests: ['Travel', 'Photography'],
  languages: ['English', 'Spanish']
});
```

### profileService

```typescript
// Get user profile
const user = await profileService.getUserProfile(userId);

// Get current user
const currentUser = await profileService.getCurrentUserProfile();

// Update profile
const success = await profileService.updateProfile(userId, {
  name: 'John Doe',
  location: 'New York'
});

// Get available interests/languages
const interests = await profileService.getInterests();
const languages = await profileService.getLanguages();

// Update interests/languages
await profileService.updateInterests(userId, ['Travel', 'Food']);
await profileService.updateLanguages(userId, ['English', 'French']);
```

## 🚀 Next Steps

To fully integrate the rest of the app with Supabase:

1. **Trip Service** - Update to fetch trips from `trips` table
2. **Matching Service** - Use `matches` table for travel mate matching
3. **Chat Service** - Implement real-time chat with Supabase Realtime
4. **Favorites Service** - Store favorites in `user_favorites` table
5. **Activities Service** - Fetch activities from `activities` table

## 📖 Related Documentation

- [SUPABASE_SETUP.md](SUPABASE_SETUP.md) - Supabase configuration guide
- [PROFILE_DATABASE_SETUP.md](PROFILE_DATABASE_SETUP.md) - Profile tables setup
- [backend/supabase-complete-schema.sql](backend/supabase-complete-schema.sql) - Full database schema

---

✅ **Status:** Authentication, Profile, and Home screens are now fully integrated with Supabase!
