# Profile Database Setup Guide

This guide will help you set up the database connection for the Edit Profile feature in WanderMate.

## Prerequisites

- Supabase account and project created
- Supabase URL and Anon Key configured in `.env` file

## Step 1: Verify Environment Configuration

Check that your `.env` file contains:

```env
VITE_SUPABASE_URL=https://apoynjzshphcgruopjoi.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

✅ **Status**: Already configured in your project

## Step 2: Create Database Schema

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Navigate to **SQL Editor**
3. Run the schema file: `backend/supabase-complete-schema.sql`

This will create all necessary tables:
- `users` - User profiles
- `interests` - Available interests
- `languages` - Available languages
- `user_interests` - User's selected interests (junction table)
- `user_languages` - User's selected languages (junction table)

## Step 3: Seed Reference Data

After creating the schema, run the seed file to populate interests and languages:

1. In Supabase SQL Editor, run: `backend/seed-interests-languages.sql`

This adds:
- 16 interests (Photography, Hiking, Beach, Culture, Food, etc.)
- 18 languages (English, Spanish, French, German, etc.)

## Step 4: Configure Row Level Security (RLS)

For security, enable RLS policies in Supabase SQL Editor:

```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_languages ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

-- Users can manage their own interests
CREATE POLICY "Users can manage own interests" ON user_interests
    FOR ALL USING (auth.uid() = user_id);

-- Users can manage their own languages
CREATE POLICY "Users can manage own languages" ON user_languages
    FOR ALL USING (auth.uid() = user_id);

-- Everyone can read interests
CREATE POLICY "Anyone can view interests" ON interests
    FOR SELECT USING (true);

-- Everyone can read languages
CREATE POLICY "Anyone can view languages" ON languages
    FOR SELECT USING (true);
```

## Step 5: Test the Connection

### A. Create a Test User

1. Go to your app and sign up: http://localhost:8080/auth/signup
2. Or use Supabase Dashboard → Authentication → Add User

### B. Verify Database Tables

In Supabase Dashboard → Table Editor, check:
- `users` table has your user record
- `interests` table has 16 records
- `languages` table has 18 records

### C. Test Profile Editing

1. Navigate to Profile → Edit Profile
2. Update your details:
   - Name, email, location, bio
   - Select interests
   - Select languages
   - Choose travel style
3. Click "Save Changes"
4. Check console for logs:
   - "Loading user data from database..."
   - "User data loaded: {user object}"
   - "Saving profile to database..."
   - "Profile updated successfully in database"

### D. Verify in Database

After saving, check Supabase Table Editor:
- `users` table → Your user should have updated data
- `user_interests` table → Should have your selected interests
- `user_languages` table → Should have your selected languages

## How It Works

### 1. Loading Profile Data

When you open Edit Profile screen:
```typescript
// Fetches current user from database
const currentUser = await authService.fetchCurrentUser();
```

This retrieves:
- User basic info from `users` table
- User interests from `user_interests` + `interests` (via JOIN)
- User languages from `user_languages` + `languages` (via JOIN)

### 2. Saving Profile Changes

When you click "Save Changes":
```typescript
// Updates database
await authService.updateProfile(userId, {
  name, email, location, bio,
  interests: selectedInterests,
  languages: selectedLanguages,
  travelStyle: selectedStyle,
});
```

This performs:
1. UPDATE on `users` table (name, bio, location, travel_style)
2. DELETE + INSERT on `user_interests` (clears old, adds new selections)
3. DELETE + INSERT on `user_languages` (clears old, adds new selections)

### 3. Data Flow

```
EditProfileScreen 
    ↓ (load)
authService.fetchCurrentUser()
    ↓
Supabase → users, user_interests, user_languages tables
    ↓
Display in form fields

User edits → Click Save
    ↓
authService.updateProfile()
    ↓
Supabase → UPDATE users, user_interests, user_languages
    ↓
Success message → Navigate back
```

## Troubleshooting

### Issue: "Failed to load user profile"

**Check:**
1. Is Supabase URL and key correct in `.env`?
2. Is the user authenticated? (Check localStorage for `auth_token`)
3. Are tables created? (Check Supabase Table Editor)
4. Check browser console for detailed errors

**Fix:**
```bash
# Restart dev server to reload .env
npm run dev
```

### Issue: "Failed to update profile"

**Check:**
1. Are RLS policies enabled? (See Step 4)
2. Does the user exist in `users` table?
3. Do interests/languages exist in their tables?
4. Check browser Network tab for Supabase API errors

**Fix:**
```sql
-- Temporarily disable RLS for testing
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_interests DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_languages DISABLE ROW LEVEL SECURITY;
```

### Issue: Interests/Languages not saving

**Check:**
1. Are reference tables populated? Run seed script again
2. Check console logs for database errors
3. Verify interest/language names match exactly (case-sensitive)

**Fix:**
```bash
# Re-run seed script
# In Supabase SQL Editor, run seed-interests-languages.sql
```

### Issue: Email not updating

**Note:** Email updates in Supabase require email confirmation by default.

To update email without confirmation (for development only):
```sql
-- In Supabase SQL Editor
UPDATE auth.users 
SET email = 'newemail@example.com' 
WHERE id = 'your-user-id';

UPDATE users 
SET email = 'newemail@example.com' 
WHERE id = 'your-user-id';
```

## Monitoring

### Check Console Logs

The app logs all database operations:
- ✅ `"Loading user data from database..."` - Starting load
- ✅ `"User data loaded:"` - Data retrieved successfully
- ✅ `"Saving profile to database..."` - Starting save
- ✅ `"Profile updated successfully in database"` - Save complete
- ❌ `"Error loading user:"` - Load failed
- ❌ `"Profile update failed:"` - Save failed

### Check Supabase Dashboard

1. **Database** → Table Editor → View data in tables
2. **Authentication** → Users → View authenticated users
3. **Logs** → API Logs → See all database queries
4. **Database** → Roles → Check RLS policies

## Success Indicators

✅ Profile loads with data from database  
✅ Changes save to database  
✅ Success message appears after save  
✅ Data persists after page reload  
✅ Console shows "Profile updated successfully in database"  
✅ Supabase Table Editor shows updated data  

## Additional Resources

- [Supabase Docs](https://supabase.com/docs)
- [Supabase Authentication](https://supabase.com/docs/guides/auth)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Supabase Dashboard](https://supabase.com/dashboard)

## Support

If you encounter issues:
1. Check browser console for detailed error messages
2. Check Supabase Dashboard → Logs → API Logs
3. Verify all tables exist and are populated
4. Ensure RLS policies are configured correctly
5. Test with RLS temporarily disabled to isolate issues
