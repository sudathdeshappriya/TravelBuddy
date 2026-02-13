import { User } from '@/models';
import { supabase } from '@/lib/supabase';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupData {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  error?: string;
  token?: string;
}

// Helper function to convert Supabase user to User model
const mapSupabaseUserToUser = async (supabaseUser: any): Promise<User | null> => {
  try {
    // Fetch user profile from users table
    const { data: profile, error } = await supabase
      .from('users')
      .select(`
        *,
        user_interests (
          interest:interests (
            name
          )
        ),
        user_languages (
          language:languages (
            name
          )
        )
      `)
      .eq('id', supabaseUser.id)
      .single();

    if (error) throw error;

    if (!profile) return null;

    // Map the data to User model
    return {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      avatar: profile.avatar_url || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop',
      bio: profile.bio || '',
      location: profile.location || '',
      interests: profile.user_interests?.map((ui: any) => ui.interest.name) || [],
      travelStyle: profile.travel_style || 'adventure',
      languages: profile.user_languages?.map((ul: any) => ul.language.name) || ['English'],
      verificationStatus: profile.verification_status || 'unverified',
      joinedDate: new Date(profile.joined_at),
      tripsCompleted: profile.trips_completed || 0,
      rating: parseFloat(profile.rating) || 0,
    };
  } catch (error) {
    console.error('Error mapping user:', error);
    return null;
  }
};

export const authService = {
  // Login with email/password
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      if (error) {
        return {
          success: false,
          error: error.message
        };
      }

      if (!data.user) {
        return {
          success: false,
          error: 'Authentication failed'
        };
      }

      const user = await mapSupabaseUserToUser(data.user);
      
      if (!user) {
        return {
          success: false,
          error: 'Failed to load user profile'
        };
      }

      return {
        success: true,
        user,
        token: data.session?.access_token
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Login failed'
      };
    }
  },

  // Login with Google
  async loginWithGoogle(): Promise<AuthResponse> {
    try {
      const isNative = Capacitor.isNativePlatform();
      const redirectTo = isNative
        ? (import.meta.env.VITE_SUPABASE_REDIRECT_TO || 'com.travelbuddy.app://login-callback')
        : `${window.location.origin}/home`;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          ...(isNative ? { skipBrowserRedirect: true } : {}),
        },
      });

      if (error) {
        // Check if provider is not enabled
        if (error.message.includes('not enabled') || error.message.includes('Unsupported provider')) {
          return {
            success: false,
            error: 'Google sign-in is not configured yet. Please enable it in Supabase Dashboard → Authentication → Providers → Google'
          };
        }
        return {
          success: false,
          error: error.message
        };
      }

      if (isNative && data?.url) {
        await Browser.open({ url: data.url });
      }

      // OAuth will redirect, so we return success
      // The actual user data will be available after redirect
      return {
        success: true,
      };
    } catch (error: any) {
      if (error.message?.includes('not enabled') || error.message?.includes('Unsupported provider')) {
        return {
          success: false,
          error: 'Google sign-in is not configured yet. Please enable it in Supabase Dashboard'
        };
      }
      return {
        success: false,
        error: error.message || 'Google login failed'
      };
    }
  },

  // Login with Facebook
  async loginWithFacebook(): Promise<AuthResponse> {
    try {
      const isNative = Capacitor.isNativePlatform();
      const redirectTo = isNative
        ? (import.meta.env.VITE_SUPABASE_REDIRECT_TO || 'com.travelbuddy.app://login-callback')
        : `${window.location.origin}/home`;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'facebook',
        options: {
          redirectTo,
          // Some Facebook app configurations reject requesting only `email`.
          // Request the standard set explicitly.
          scopes: 'public_profile,email',
          ...(isNative ? { skipBrowserRedirect: true } : {}),
        },
      });

      if (error) {
        // Check if provider is not enabled
        if (error.message.includes('not enabled') || error.message.includes('Unsupported provider')) {
          return {
            success: false,
            error: 'Facebook sign-in is not configured yet. Please enable it in Supabase Dashboard → Authentication → Providers → Facebook'
          };
        }
        return {
          success: false,
          error: error.message
        };
      }

      if (isNative && data?.url) {
        await Browser.open({ url: data.url });
      }

      // OAuth will redirect, so we return success
      // The actual user data will be available after redirect
      return {
        success: true,
      };
    } catch (error: any) {
      if (error.message?.includes('not enabled') || error.message?.includes('Unsupported provider')) {
        return {
          success: false,
          error: 'Facebook sign-in is not configured yet. Please enable it in Supabase Dashboard'
        };
      }
      return {
        success: false,
        error: error.message || 'Facebook login failed'
      };
    }
  },

  // Sign up new user
  async signup(data: SignupData): Promise<AuthResponse> {
    try {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
      });

      if (authError) {
        return {
          success: false,
          error: authError.message
        };
      }

      if (!authData.user) {
        return {
          success: false,
          error: 'Failed to create user'
        };
      }

      // Create user profile in users table
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          email: data.email,
          name: data.name,
          avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop',
          bio: '',
          location: '',
          travel_style: 'adventure',
          verification_status: 'email_verified',
          trips_completed: 0,
          rating: 0.00,
          password_hash: '' // This will be handled by Supabase Auth
        });

      if (profileError) {
        console.error('Profile creation error:', profileError);
        // Don't fail the signup if profile creation fails
      }

      const user = await mapSupabaseUserToUser(authData.user);

      return {
        success: true,
        user: user || undefined,
        token: authData.session?.access_token
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Signup failed'
      };
    }
  },

  // Handle OAuth callback and create profile if needed
  async handleOAuthCallback(redirectUrl?: string): Promise<AuthResponse> {
    try {
      // For PKCE flows (default for supabase-js v2), on native deep-links we must exchange the code for a session.
      // Some providers / configurations can return tokens in the hash; handle that too.
      if (redirectUrl) {
        const url = new URL(redirectUrl);
        const hash = url.hash.startsWith('#') ? url.hash.substring(1) : url.hash;
        const hashParams = new URLSearchParams(hash);

        const code = url.searchParams.get('code') || hashParams.get('code');
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');

        if (code) {
          await supabase.auth.exchangeCodeForSession(redirectUrl);
        } else if (accessToken && refreshToken) {
          await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        }
      }

      const { data: { user: supabaseUser } } = await supabase.auth.getUser();
      
      if (!supabaseUser) {
        return {
          success: false,
          error: 'No user found'
        };
      }

      // Check if profile exists
      const { data: existingProfile } = await supabase
        .from('users')
        .select('id')
        .eq('id', supabaseUser.id)
        .single();

      // Create profile if it doesn't exist (first time OAuth login)
      if (!existingProfile) {
        const userName = supabaseUser.user_metadata?.full_name || 
                        supabaseUser.user_metadata?.name || 
                        supabaseUser.email?.split('@')[0] || 
                        'User';

        const avatarUrl = supabaseUser.user_metadata?.avatar_url || 
                         supabaseUser.user_metadata?.picture || 
                         'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop';

        await supabase
          .from('users')
          .insert({
            id: supabaseUser.id,
            email: supabaseUser.email!,
            name: userName,
            avatar_url: avatarUrl,
            bio: '',
            location: '',
            travel_style: 'adventure',
            verification_status: 'email_verified',
            trips_completed: 0,
            rating: 0.00,
            password_hash: ''
          });
      }

      // Fetch complete user profile
      const user = await mapSupabaseUserToUser(supabaseUser);

      if (!user) {
        return {
          success: false,
          error: 'Failed to load user profile'
        };
      }

      const { data: { session } } = await supabase.auth.getSession();

      return {
        success: true,
        user,
        token: session?.access_token
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'OAuth callback failed'
      };
    }
  },

  // Logout
  async logout(): Promise<void> {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!supabase.auth.getSession();
  },

  // Get current user
  getCurrentUser(): User | null {
    // This is synchronous, so we'll return cached data
    // For fresh data, use restoreSession()
    return null; // Use restoreSession() for async user fetch
  },

  // Get current user async
  async getCurrentUserAsync(): Promise<User | null> {
    try {
      const { data: { user: supabaseUser } } = await supabase.auth.getUser();
      
      if (!supabaseUser) return null;
      
      return await mapSupabaseUserToUser(supabaseUser);
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  },

  // Restore session
  async restoreSession(): Promise<AuthResponse> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        return {
          success: false,
          error: 'No session found'
        };
      }

      const user = await mapSupabaseUserToUser(session.user);

      if (!user) {
        return {
          success: false,
          error: 'Failed to load user profile'
        };
      }

      return {
        success: true,
        user,
        token: session.access_token
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Session restore failed'
      };
    }
  },

  // Update user profile
  async updateProfile(updates: Partial<User>): Promise<AuthResponse> {
    try {
      const { data: { user: supabaseUser } } = await supabase.auth.getUser();
      
      if (!supabaseUser) {
        return {
          success: false,
          error: 'Not authenticated'
        };
      }

      // Map User fields to database fields
      const dbUpdates: any = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.bio !== undefined) dbUpdates.bio = updates.bio;
      if (updates.location !== undefined) dbUpdates.location = updates.location;
      if (updates.avatar !== undefined) dbUpdates.avatar_url = updates.avatar;
      if (updates.travelStyle !== undefined) dbUpdates.travel_style = updates.travelStyle;
      if (updates.verificationStatus !== undefined) dbUpdates.verification_status = updates.verificationStatus;
      if (updates.tripsCompleted !== undefined) dbUpdates.trips_completed = updates.tripsCompleted;
      if (updates.rating !== undefined) dbUpdates.rating = updates.rating;

      const { error } = await supabase
        .from('users')
        .update(dbUpdates)
        .eq('id', supabaseUser.id);

      if (error) {
        return {
          success: false,
          error: error.message
        };
      }

      // Handle interests update
      if (updates.interests !== undefined) {
        // Delete existing interests
        await supabase
          .from('user_interests')
          .delete()
          .eq('user_id', supabaseUser.id);

        // Add new interests
        if (updates.interests.length > 0) {
          // First get or create interest IDs
          for (const interestName of updates.interests) {
            const { data: interest } = await supabase
              .from('interests')
              .select('id')
              .eq('name', interestName)
              .single();

            if (interest) {
              await supabase
                .from('user_interests')
                .insert({
                  user_id: supabaseUser.id,
                  interest_id: interest.id
                });
            }
          }
        }
      }

      // Handle languages update
      if (updates.languages !== undefined) {
        // Delete existing languages
        await supabase
          .from('user_languages')
          .delete()
          .eq('user_id', supabaseUser.id);

        // Add new languages
        if (updates.languages.length > 0) {
          for (const languageName of updates.languages) {
            const { data: language } = await supabase
              .from('languages')
              .select('id')
              .eq('name', languageName)
              .single();

            if (language) {
              await supabase
                .from('user_languages')
                .insert({
                  user_id: supabaseUser.id,
                  language_id: language.id,
                  proficiency: 'intermediate'
                });
            }
          }
        }
      }

      // Fetch updated user
      const user = await mapSupabaseUserToUser(supabaseUser);

      return {
        success: true,
        user: user || undefined
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Profile update failed'
      };
    }
  }
};
