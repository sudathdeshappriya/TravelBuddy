import { supabase } from '@/lib/supabase';

export interface CommunityPost {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  destinationId: string;
  destinationName: string;
  content: string;
  rating?: number;
  images?: string[];
  tags?: string[];
  likesCount: number;
  repliesCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  timestamp: Date;
}

export interface PostReply {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  content: string;
  likesCount: number;
  isLiked: boolean;
  timestamp: Date;
}

export interface DestinationStats {
  totalPosts: number;
  averageRating: number;
  ratingDistribution: {
    '5': number;
    '4': number;
    '3': number;
    '2': number;
    '1': number;
  };
}

export const communityService = {
  // Get all community posts
  async getAllPosts(destinationId?: string): Promise<CommunityPost[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('get_community_post', {
        p_user_id: user.id,
        p_destination_id: destinationId || null,
        p_limit: 100
      });

      if (error) throw error;

      return (data || []).map((post: any) => ({
        id: post.post_id,
        userId: post.user_id,
        userName: post.user_name,
        userAvatar: post.user_avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop',
        destinationId: post.destination_id,
        destinationName: post.destination_name,
        content: post.content,
        rating: post.rating,
        images: post.images || [],
        tags: post.tags || [],
        likesCount: post.likes_count || 0,
        repliesCount: post.replies_count || 0,
        isLiked: post.is_liked || false,
        isBookmarked: post.is_bookmarked || false,
        timestamp: new Date(post.created_at)
      }));
    } catch (error) {
      console.error('Error fetching posts:', error);
      return [];
    }
  },

  // Create a new post
  async createPost(
    destinationId: string,
    destinationName: string,
    content: string,
    rating?: number,
    images?: string[],
    tags?: string[]
  ): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('community_post')
        .insert({
          user_id: user.id,
          destination_id: destinationId,
          destination_name: destinationName,
          content,
          rating,
          images: images || [],
          tags: tags || []
        });

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error creating post:', error);
      return false;
    }
  },

  // Update a post
  async updatePost(
    postId: string,
    content: string,
    rating?: number,
    images?: string[],
    tags?: string[]
  ): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('community_post')
        .update({
          content,
          rating,
          images: images || [],
          tags: tags || []
        })
        .eq('id', postId)
        .eq('user_id', user.id);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error updating post:', error);
      return false;
    }
  },

  // Delete a post
  async deletePost(postId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('community_post')
        .delete()
        .eq('id', postId)
        .eq('user_id', user.id);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error deleting post:', error);
      return false;
    }
  },

  // Toggle like on a post
  async toggleLike(postId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('toggle_post_like', {
        p_post_id: postId,
        p_user_id: user.id
      });

      if (error) throw error;

      return data; // Returns true if liked, false if unliked
    } catch (error) {
      console.error('Error toggling like:', error);
      return false;
    }
  },

  // Get replies for a post
  async getPostReplies(postId: string): Promise<PostReply[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('get_post_replies', {
        p_post_id: postId,
        p_user_id: user.id
      });

      if (error) throw error;

      return (data || []).map((reply: any) => {
        // Ensure proper date parsing - Supabase returns ISO strings
        const timestamp = reply.created_at ? new Date(reply.created_at) : new Date();
        console.log('Reply timestamp:', reply.created_at, '-> Parsed:', timestamp);
        
        return {
          id: reply.reply_id,
          userId: reply.user_id,
          userName: reply.user_name,
          userAvatar: reply.user_avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop',
          content: reply.content,
          likesCount: reply.likes_count || 0,
          isLiked: reply.is_liked || false,
          timestamp
        };
      });
    } catch (error) {
      console.error('Error fetching replies:', error);
      return [];
    }
  },

  // Add a reply to a post
  async addReply(postId: string, content: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('post_replies')
        .insert({
          post_id: postId,
          user_id: user.id,
          content
        });

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error adding reply:', error);
      return false;
    }
  },

  // Toggle like on a reply
  async toggleReplyLike(replyId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('toggle_reply_like', {
        p_reply_id: replyId,
        p_user_id: user.id
      });

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error toggling reply like:', error);
      return false;
    }
  },

  // Bookmark a post
  async toggleBookmark(postId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Check if already bookmarked
      const { data: existing } = await supabase
        .from('post_bookmarks')
        .select('*')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .single();

      if (existing) {
        // Remove bookmark
        const { error } = await supabase
          .from('post_bookmarks')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', user.id);

        if (error) throw error;
        return false; // Unbookmarked
      } else {
        // Add bookmark
        const { error } = await supabase
          .from('post_bookmarks')
          .insert({
            post_id: postId,
            user_id: user.id
          });

        if (error) throw error;
        return true; // Bookmarked
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      return false;
    }
  },

  // Get user's bookmarked posts
  async getBookmarkedPosts(): Promise<CommunityPost[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: bookmarks } = await supabase
        .from('post_bookmarks')
        .select('post_id')
        .eq('user_id', user.id);

      if (!bookmarks || bookmarks.length === 0) return [];

      const postIds = bookmarks.map(b => b.post_id);

      const { data, error } = await supabase.rpc('get_community_post', {
        p_user_id: user.id,
        p_destination_id: null,
        p_limit: 100
      });

      if (error) throw error;

      const allPosts = (data || []).map((post: any) => ({
        id: post.post_id,
        userId: post.user_id,
        userName: post.user_name,
        userAvatar: post.user_avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop',
        destinationId: post.destination_id,
        destinationName: post.destination_name,
        content: post.content,
        rating: post.rating,
        images: post.images || [],
        tags: post.tags || [],
        likesCount: post.likes_count || 0,
        repliesCount: post.replies_count || 0,
        isLiked: post.is_liked || false,
        isBookmarked: post.is_bookmarked || false,
        timestamp: new Date(post.created_at)
      }));

      return allPosts.filter(post => postIds.includes(post.id));
    } catch (error) {
      console.error('Error fetching bookmarked posts:', error);
      return [];
    }
  },

  // Get destination feedback stats
  async getDestinationStats(destinationId: string): Promise<DestinationStats | null> {
    try {
      const { data, error } = await supabase.rpc('get_destination_feedback_stats', {
        p_destination_id: destinationId
      });

      if (error) throw error;

      if (!data || data.length === 0) return null;

      const stats = data[0];
      return {
        totalPosts: stats.total_posts || 0,
        averageRating: parseFloat(stats.average_rating) || 0,
        ratingDistribution: stats.rating_distribution || { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 }
      };
    } catch (error) {
      console.error('Error fetching destination stats:', error);
      return null;
    }
  },

  // Get destination list with feedback counts
  async getDestinationList(): Promise<Array<{ id: string; name: string; feedbackCount: number }>> {
    try {
      // Get all posts to count by destination
      const { data: posts, error } = await supabase
        .from('community_post')
        .select('destination_id, destination_name');

      if (error) throw error;

      // Group by destination and count
      const destinationMap = new Map<string, { id: string; name: string; count: number }>();

      (posts || []).forEach((post: any) => {
        if (post.destination_id && post.destination_name) {
          const existing = destinationMap.get(post.destination_id);
          if (existing) {
            existing.count++;
          } else {
            destinationMap.set(post.destination_id, { 
              id: post.destination_id, 
              name: post.destination_name, 
              count: 1 
            });
          }
        }
      });

      return Array.from(destinationMap.values())
        .map(d => ({ id: d.id, name: d.name, feedbackCount: d.count }))
        .sort((a, b) => b.feedbackCount - a.feedbackCount);
    } catch (error) {
      console.error('Error fetching destination list:', error);
      return [];
    }
  },

  // Subscribe to new posts
  subscribeToNewPosts(callback: () => void) {
    const subscription = supabase
      .channel('community_post_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'community_post'
        },
        () => {
          callback();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }
};
