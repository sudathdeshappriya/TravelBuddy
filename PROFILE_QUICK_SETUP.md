# 🔧 Quick Setup: Connect Edit Profile to Database

Follow these steps to connect your Edit Profile feature to the Supabase database.

## ✅ Prerequisites Checklist

- [x] Supabase project created
- [x] Environment variables configured in `.env`
- [x] Code already has database integration
- [ ] Database schema created
- [ ] Reference data seeded
- [ ] Security policies configured

## 🚀 Quick Start (5 Minutes)

### Step 1: Create Database Schema (2 min)

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Open your project
3. Navigate to **SQL Editor**
4. Copy and paste the entire content of `backend/supabase-complete-schema.sql`
5. Click **Run**

✅ This creates all tables (users, interests, languages, etc.)

### Step 2: Seed Data (1 min)

Still in SQL Editor:
1. Copy and paste the content of `backend/seed-interests-languages.sql`
2. Click **Run**

✅ This adds 16 interests and 18 languages to the database

### Step 3: Configure Security (1 min)

Still in SQL Editor, run this:

```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_languages ENABLE ROW LEVEL SECURITY;

-- Users can read/update their own profile
CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

-- Users can manage their own interests/languages
CREATE POLICY "Users can manage own interests" ON user_interests
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own languages" ON user_languages
    FOR ALL USING (auth.uid() = user_id);

-- Everyone can read reference data
CREATE POLICY "Anyone can view interests" ON interests
    FOR SELECT USING (true);

CREATE POLICY "Anyone can view languages" ON languages
    FOR SELECT USING (true);
```

✅ This secures your data with Row Level Security

### Step 4: Test Connection (1 min)

1. Start your dev server (if not running):
   ```bash
   npm run dev
   ```

2. Navigate to: http://localhost:8080/debug

3. Click **"Test Database Connection"**

4. Verify:
   - ✅ Connection Status: Connected
   - ✅ interests: 16 records
   - ✅ languages: 18 records
   - ✅ All tests pass

### Step 5: Test Profile Editing

1. Go to http://localhost:8080/login or create an account
2. Navigate to **Profile → Edit Profile**
3. Update your information:
   - Change name, bio, location
   - Select some interests
   - Select some languages
   - Choose a travel style
4. Click **"Save Changes"**
5. You should see: **"Profile updated successfully in database!"**
6. Reload the page - your changes should persist

## 🎯 How to Verify It's Working

### Check Browser Console

You should see these logs:
```
Loading user data from database...
User data loaded: {id: "...", name: "...", ...}
Saving profile to database...
Profile updated successfully in database
```

### Check Supabase Dashboard

1. Go to **Table Editor**
2. Check `users` table → Find your user → See updated data
3. Check `user_interests` → See your selected interests
4. Check `user_languages` → See your selected languages

### Check the App

1. Edit profile → Save
2. Go back to view profile
3. Edit profile again → Fields should have your saved data
4. Close app and reopen → Data persists

## 🐛 Troubleshooting

### Problem: "Failed to load user profile"

**Solution 1:** Check authentication
```javascript
// In browser console
console.log(localStorage.getItem('auth_token'));
```
If null, log in again.

**Solution 2:** Check if user exists in database
- Go to Supabase Dashboard → Table Editor → `users`
- Search for your email
- If not found, the signup didn't create a user record

### Problem: "Failed to update profile"

**Solution 1:** Check RLS policies
```sql
-- In Supabase SQL Editor
SELECT * FROM pg_policies WHERE tablename = 'users';
```
If no results, re-run Step 3.

**Solution 2:** Temporarily disable RLS for testing
```sql
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_interests DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_languages DISABLE ROW LEVEL SECURITY;
```

### Problem: Interests/Languages not showing

**Solution:** Re-run seed script
1. Go to Supabase SQL Editor
2. Run `backend/seed-interests-languages.sql` again

### Problem: Changes don't persist

**Check:**
1. Browser console for errors
2. Supabase Dashboard → Logs → See failed queries
3. Network tab → Look for failed API calls

## 📊 Database Structure

```
users (your profile data)
├── id (UUID, primary key)
├── email
├── name
├── bio
├── location
├── travel_style
└── ...

user_interests (your selected interests)
├── user_id → users.id
└── interest_id → interests.id

user_languages (your selected languages)
├── user_id → users.id
└── language_id → languages.id

interests (reference data)
├── id
└── name (Photography, Hiking, etc.)

languages (reference data)
├── id
├── code (en, es, fr, etc.)
└── name (English, Spanish, etc.)
```

## 🔄 How It Works

### Loading Profile
```
1. User opens Edit Profile screen
2. App calls: authService.fetchCurrentUser()
3. Supabase queries:
   - SELECT from users WHERE id = current_user
   - SELECT user interests via JOIN
   - SELECT user languages via JOIN
4. Data populates form fields
```

### Saving Profile
```
1. User clicks "Save Changes"
2. App calls: authService.updateProfile()
3. Supabase executes:
   - UPDATE users SET name, bio, location...
   - DELETE FROM user_interests WHERE user_id = current_user
   - INSERT INTO user_interests (new selections)
   - DELETE FROM user_languages WHERE user_id = current_user
   - INSERT INTO user_languages (new selections)
4. Success message shows
5. App reloads data from database
6. Navigate back to profile
```

## 📝 Key Files

- `src/screens/profile/EditProfileScreen.tsx` - UI and form logic
- `src/services/auth.service.ts` - Database operations
- `src/lib/supabase.ts` - Database connection
- `backend/supabase-complete-schema.sql` - Database schema
- `backend/seed-interests-languages.sql` - Reference data
- `.env` - Database credentials (already configured)

## ✨ Features Implemented

✅ Load profile data from database on screen mount  
✅ Display data in editable form fields  
✅ Save all changes to database  
✅ Update interests (many-to-many relationship)  
✅ Update languages (many-to-many relationship)  
✅ Update travel style  
✅ Real-time validation  
✅ Loading states  
✅ Success/error messages  
✅ Console logging for debugging  
✅ Data persistence across sessions  

## 🎓 Next Steps

After setup, you can:
1. Test with different user accounts
2. Add more interests/languages to the database
3. Customize the UI
4. Add profile photo upload
5. Add email verification
6. Add more profile fields

## 📖 Additional Resources

- [Full Setup Guide](./PROFILE_DATABASE_SETUP.md) - Detailed documentation
- [Supabase Docs](https://supabase.com/docs) - Official documentation
- [Database Debugger](http://localhost:8080/debug) - Test tool

---

**Need Help?** 
1. Check browser console for detailed error messages
2. Use the Database Debugger at `/debug`
3. Check Supabase Dashboard → Logs
4. Review the detailed setup guide: `PROFILE_DATABASE_SETUP.md`
