import { User } from '@/models';
import { supabase } from '@/lib/supabase';

export const profileService = {
  // Get user profile by ID
  async getUserProfile(userId: string): Promise<User | null> {
    try {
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
        .eq('id', userId)
        .single();

      if (error) throw error;
      if (!profile) return null;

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
      console.error('Error fetching user profile:', error);
      return null;
    }
  },

  // Get current user's profile
  async getCurrentUserProfile(): Promise<User | null> {
    try {
      const { data: { user: supabaseUser } } = await supabase.auth.getUser();
      
      if (!supabaseUser) return null;
      
      return await this.getUserProfile(supabaseUser.id);
    } catch (error) {
      console.error('Error fetching current user profile:', error);
      return null;
    }
  },

  // Update user profile
  async updateProfile(userId: string, updates: Partial<User>): Promise<boolean> {
    try {
      // Map User fields to database fields
      const dbUpdates: any = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.bio !== undefined) dbUpdates.bio = updates.bio;
      if (updates.location !== undefined) dbUpdates.location = updates.location;
      if (updates.avatar !== undefined) dbUpdates.avatar_url = updates.avatar;
      if (updates.travelStyle !== undefined) dbUpdates.travel_style = updates.travelStyle;

      const { error } = await supabase
        .from('users')
        .update(dbUpdates)
        .eq('id', userId);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error updating profile:', error);
      return false;
    }
  },

  // Get all available interests
  async getInterests(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('interests')
        .select('name')
        .order('name');

      if (error) throw error;

      return data?.map(i => i.name) || [];
    } catch (error) {
      console.error('Error fetching interests:', error);
      return [];
    }
  },

  // Get all available languages
  async getLanguages(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('languages')
        .select('name')
        .order('name');

      if (error) throw error;

      return data?.map(l => l.name) || [];
    } catch (error) {
      console.error('Error fetching languages:', error);
      return [];
    }
  },

  // Update user interests
  async updateInterests(userId: string, interests: string[]): Promise<boolean> {
    try {
      // Delete existing interests
      await supabase
        .from('user_interests')
        .delete()
        .eq('user_id', userId);

      // Add new interests
      if (interests.length > 0) {
        for (const interestName of interests) {
          // Get or create interest
          let { data: interest } = await supabase
            .from('interests')
            .select('id')
            .eq('name', interestName)
            .single();

          // If interest doesn't exist, create it
          if (!interest) {
            const { data: newInterest } = await supabase
              .from('interests')
              .insert({ name: interestName })
              .select('id')
              .single();
            interest = newInterest;
          }

          if (interest) {
            await supabase
              .from('user_interests')
              .insert({
                user_id: userId,
                interest_id: interest.id
              });
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Error updating interests:', error);
      return false;
    }
  },

  // Update user languages
  async updateLanguages(userId: string, languages: string[]): Promise<boolean> {
    try {
      // Delete existing languages
      await supabase
        .from('user_languages')
        .delete()
        .eq('user_id', userId);

      // Add new languages
      if (languages.length > 0) {
        for (const languageName of languages) {
          // Get or create language
          let { data: language } = await supabase
            .from('languages')
            .select('id')
            .eq('name', languageName)
            .single();

          // If language doesn't exist, create it
          if (!language) {
            const { data: newLanguage } = await supabase
              .from('languages')
              .insert({ name: languageName, code: languageName.toLowerCase().substring(0, 2) })
              .select('id')
              .single();
            language = newLanguage;
          }

          if (language) {
            await supabase
              .from('user_languages')
              .insert({
                user_id: userId,
                language_id: language.id,
                proficiency: 'intermediate'
              });
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Error updating languages:', error);
      return false;
    }
  }
};
