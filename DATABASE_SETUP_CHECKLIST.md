# 📋 Database Setup Checklist

## Before You Start
- [ ] Supabase account created
- [ ] Project exists in Supabase
- [ ] `.env` file has VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
- [ ] Dev server can start (npm run dev)

## Database Setup (Do These in Order)

### Step 1: Create Tables
- [ ] Open Supabase Dashboard (https://supabase.com/dashboard)
- [ ] Go to SQL Editor
- [ ] Open file: `backend/supabase-complete-schema.sql`
- [ ] Copy entire contents
- [ ] Paste into SQL Editor
- [ ] Click "Run"
- [ ] Wait for "Success" message
- [ ] Verify: Go to Table Editor → Should see tables: users, interests, languages, etc.

### Step 2: Add Reference Data
- [ ] Still in SQL Editor
- [ ] Open file: `backend/seed-interests-languages.sql`
- [ ] Copy entire contents
- [ ] Paste into SQL Editor
- [ ] Click "Run"
- [ ] Wait for "Success" message
- [ ] Verify: Table Editor → interests table → Should have 16 rows
- [ ] Verify: Table Editor → languages table → Should have 18 rows

### Step 3: Configure Security
- [ ] Still in SQL Editor
- [ ] Copy this code:
```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_languages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can manage own interests" ON user_interests
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own languages" ON user_languages
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view interests" ON interests
    FOR SELECT USING (true);

CREATE POLICY "Anyone can view languages" ON languages
    FOR SELECT USING (true);
```
- [ ] Paste into SQL Editor
- [ ] Click "Run"
- [ ] Wait for "Success" message

## Testing

### Step 4: Test Database Connection
- [ ] Make sure dev server is running (npm run dev)
- [ ] Open browser: http://localhost:8080/debug
- [ ] Click "Test Database Connection" button
- [ ] Verify all checks are green:
  - [ ] ✅ Connected to Supabase
  - [ ] ✅ users: table exists
  - [ ] ✅ interests: 16 records
  - [ ] ✅ languages: 18 records
  - [ ] ✅ user_interests: table exists
  - [ ] ✅ user_languages: table exists

### Step 5: Test Profile Editing
- [ ] Go to: http://localhost:8080/login
- [ ] Login or create new account
- [ ] Navigate to Profile tab
- [ ] Click "Edit Profile"
- [ ] Change some fields:
  - [ ] Update name
  - [ ] Update bio
  - [ ] Update location
  - [ ] Select 2-3 interests
  - [ ] Select 2-3 languages
  - [ ] Choose a travel style
- [ ] Click "Save Changes"
- [ ] Verify: Green success message appears
- [ ] Verify: Message says "Profile updated successfully in database!"
- [ ] Go back to view profile
- [ ] Verify: Changes are visible
- [ ] Reload the page (F5)
- [ ] Verify: Changes still there (persisted)

### Step 6: Verify in Database
- [ ] Go back to Supabase Dashboard
- [ ] Go to Table Editor
- [ ] Click "users" table
- [ ] Find your user row (search by email)
- [ ] Verify: name, bio, location are updated
- [ ] Click "user_interests" table
- [ ] Verify: Your selected interests are there
- [ ] Click "user_languages" table
- [ ] Verify: Your selected languages are there

## Console Verification
Open browser console (F12) and check for these messages:
- [ ] "Loading user data from database..."
- [ ] "User data loaded: {object with your data}"
- [ ] "Saving profile to database..."
- [ ] "Profile updated successfully in database"

## Troubleshooting

If something doesn't work:

### Can't connect to database?
- [ ] Check .env file has correct VITE_SUPABASE_URL
- [ ] Check .env file has correct VITE_SUPABASE_ANON_KEY
- [ ] Restart dev server (Ctrl+C, then npm run dev)

### Tables don't exist?
- [ ] Re-run Step 1 (schema creation)
- [ ] Check Supabase Dashboard → Table Editor

### No interests/languages?
- [ ] Re-run Step 2 (seed data)
- [ ] Check counts in debugger (/debug)

### Can't save profile?
- [ ] Re-run Step 3 (security policies)
- [ ] Check browser console for errors
- [ ] Check Supabase Dashboard → Logs

### Profile doesn't load?
- [ ] Make sure you're logged in
- [ ] Check localStorage has auth_token (F12 → Application → Local Storage)
- [ ] Run: `backend/create-missing-profiles.sql` in SQL Editor

## Success Criteria

✅ **You're done when:**
1. Database Debugger shows all green checks
2. You can edit profile and save successfully
3. Changes appear in Supabase Table Editor
4. Changes persist after page reload
5. Console shows "Profile updated successfully in database"

## Time Estimate
- Setup: 5-7 minutes
- Testing: 2-3 minutes
- **Total: ~10 minutes**

## Files You Need
- `backend/supabase-complete-schema.sql` ← Create tables
- `backend/seed-interests-languages.sql` ← Add data
- Security policies (copy from Step 3 above)

## Help
- **Quick Guide**: PROFILE_QUICK_SETUP.md
- **Detailed Guide**: PROFILE_DATABASE_SETUP.md
- **Summary**: PROFILE_IMPLEMENTATION_SUMMARY.md

---

**Start with Step 1 above! 🚀**
