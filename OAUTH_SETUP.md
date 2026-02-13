# OAuth Setup Guide (Google & Facebook Login)

Google and Facebook sign-in have been implemented using Supabase Auth OAuth providers.

## ✅ What Was Implemented

### 1. Auth Service Updates
Added OAuth methods to [auth.service.ts](src/services/auth.service.ts):
- `loginWithGoogle()` - Initiates Google OAuth flow
- `loginWithFacebook()` - Initiates Facebook OAuth flow
- `handleOAuthCallback()` - Handles OAuth redirect and creates user profile

### 2. Login Screen Updates
Updated [LoginScreen.tsx](src/screens/auth/LoginScreen.tsx):
- Added click handlers for Google and Facebook buttons
- Added loading states for social login buttons
- Buttons are now functional and trigger OAuth flow

### 3. App.tsx Updates
Updated [App.tsx](src/App.tsx):
- Detects OAuth redirect with access token
- Calls `handleOAuthCallback()` to process OAuth login
- Creates user profile automatically for first-time OAuth users

## 🔧 Supabase Configuration Required

Before the OAuth buttons work, you need to configure them in Supabase:

### Google OAuth Setup

1. **Go to Supabase Dashboard:**
   - Navigate to: https://supabase.com/dashboard/project/apoynjzshphcgruopjoi/auth/providers

2. **Enable Google Provider:**
   - Find "Google" in the list of providers
   - Toggle it ON

3. **Get Google OAuth Credentials:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one
   - Enable "Google+ API"
   - Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client ID"
   - Choose "Web application"
   - Add Authorized JavaScript origins:
     ```
       http://localhost:8080
     https://apoynjzshphcgruopjoi.supabase.co
     ```
   - Add Authorized redirect URIs:
     ```
     https://apoynjzshphcgruopjoi.supabase.co/auth/v1/callback
     ```
   - Copy the Client ID and Client Secret

4. **Configure in Supabase:**
   - Paste Client ID in "Client ID" field
   - Paste Client Secret in "Client Secret" field
   - Click "Save"

### Facebook OAuth Setup

1. **Go to Supabase Dashboard:**
   - Navigate to: https://supabase.com/dashboard/project/apoynjzshphcgruopjoi/auth/providers

2. **Enable Facebook Provider:**
   - Find "Facebook" in the list of providers
   - Toggle it ON

3. **Get Facebook App Credentials:**
   - Go to [Facebook Developers](https://developers.facebook.com/)
   - Click "My Apps" → "Create App"
   - Choose "Consumer" as app type
   - Fill in app details
   - Go to "Facebook Login" → "Settings"
   - Add Valid OAuth Redirect URIs:
     ```
     https://apoynjzshphcgruopjoi.supabase.co/auth/v1/callback
     ```
   - Go to "Settings" → "Basic"
   - Copy the App ID and App Secret

4. **Configure in Supabase:**
   - Paste App ID in "Facebook Client ID" field
   - Paste App Secret in "Facebook Client Secret" field
   - Click "Save"

## 🔄 How It Works

### Login Flow:

1. **User clicks Google/Facebook button**
   ```typescript
   await authService.loginWithGoogle() // or loginWithFacebook()
   ```

2. **Supabase redirects to OAuth provider**
   - User logs in with their Google/Facebook account
   - User grants permissions

3. **OAuth provider redirects back to app**
   - URL contains `access_token` in hash: `#access_token=...`

4. **App detects OAuth callback**
   ```typescript
   const hashParams = new URLSearchParams(window.location.hash.substring(1));
   const accessToken = hashParams.get('access_token');
   ```

5. **Create user profile if first login**
   ```typescript
   await authService.handleOAuthCallback()
   ```
   - Checks if profile exists in users table
   - Creates profile with data from OAuth provider:
     - Name from `user_metadata.full_name`
     - Avatar from `user_metadata.picture`
     - Email from OAuth account

6. **User redirected to home screen**
   - Fully authenticated with profile created

## 📝 User Profile Creation

For OAuth users, the profile is automatically created with:

```typescript
{
  id: supabaseUser.id,                    // From Supabase Auth
  email: supabaseUser.email,              // From OAuth provider
  name: user_metadata.full_name,          // From Google/Facebook
  avatar_url: user_metadata.picture,      // From Google/Facebook
  bio: '',                                // Empty, can be filled later
  location: '',                           // Empty, can be filled later
  travel_style: 'adventure',              // Default
  verification_status: 'email_verified',  // Auto-verified via OAuth
  trips_completed: 0,
  rating: 0.00
}
```

## 🧪 Testing OAuth

### Development Testing:

1. **Start the app:**
   ```bash
   npm run dev
   ```

2. **Click Google or Facebook button on login screen**

3. **You should see:**
   - Redirect to Google/Facebook login
   - Permission consent screen
   - Redirect back to app at `/home`
   - User logged in with profile created

### Check Supabase Dashboard:

After OAuth login, verify:
- **Authentication → Users**: New user should appear
- **Table Editor → users**: Profile should be created with OAuth data

## ⚠️ Important Notes

### Redirect URLs:
- Development: Works with `http://localhost:8080`
- Production: Update redirect URLs in both OAuth providers to your production domain

### First-Time Login:
- OAuth users are automatically verified (`email_verified`)
- No password is set (OAuth handles authentication)
- Profile is created with basic info from OAuth provider
- Users can complete their profile later (interests, languages, bio, etc.)

### Session Management:
- OAuth sessions persist in Supabase like email/password sessions
- Users stay logged in across app restarts
- Logout works the same for all auth methods

### Error Handling:
- If OAuth fails, error is shown on login screen
- If profile creation fails, user can retry login
- Network errors are caught and displayed

## 🚀 Production Deployment

Before deploying to production:

1. **Update OAuth redirect URLs** in Google Cloud Console and Facebook Developers:
   ```
   https://your-production-domain.com
   https://apoynjzshphcgruopjoi.supabase.co/auth/v1/callback
   ```

2. **Update redirect URLs in code** (if needed):
   ```typescript
   // In auth.service.ts
   redirectTo: `https://your-production-domain.com/home`
   ```

3. **Test thoroughly** on production domain before launch

## 🔐 Security

- ✅ OAuth tokens are handled by Supabase (never exposed to client)
- ✅ User data is protected by RLS policies
- ✅ No passwords stored for OAuth users
- ✅ Sessions are encrypted and secure
- ✅ PKCE flow is used by Supabase for extra security

## 📚 Resources

- [Supabase Auth Docs](https://supabase.com/docs/guides/auth/social-login)
- [Google OAuth Setup](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Facebook OAuth Setup](https://supabase.com/docs/guides/auth/social-login/auth-facebook)

---

✅ OAuth implementation is complete! Just configure the providers in Supabase Dashboard to activate.
