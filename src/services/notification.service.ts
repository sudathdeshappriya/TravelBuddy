import { supabase } from '@/lib/supabase';

export interface Notification {
  id: string;
  type: 'mate_request_received' | 'mate_request_accepted' | 'post_like' | 'post_reply' | 'reply_like';
  title: string;
  message: string;
  relatedUserId?: string;
  relatedUserName?: string;
  relatedUserAvatar?: string;
  relatedPostId?: string;
  relatedReplyId?: string;
  relatedRequestId?: string;
  isRead: boolean;
  timestamp: Date;
}

export const notificationService = {
  // Get all notifications
  async getNotifications(unreadOnly: boolean = false): Promise<Notification[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase.rpc('get_notifications', {
        p_user_id: user.id,
        p_limit: 100,
        p_unread_only: unreadOnly
      });

      if (error) throw error;

      return (data || []).map((notif: any) => ({
        id: notif.id,
        type: notif.type,
        title: notif.title,
        message: notif.message,
        relatedUserId: notif.related_user_id,
        relatedUserName: notif.related_user_name,
        relatedUserAvatar: notif.related_user_avatar,
        relatedPostId: notif.related_post_id,
        relatedReplyId: notif.related_reply_id,
        relatedRequestId: notif.related_request_id,
        isRead: notif.is_read,
        timestamp: new Date(notif.created_at)
      }));
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }
  },

  // Get unread count
  async getUnreadCount(): Promise<number> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return 0;

      const { data, error } = await supabase.rpc('get_unread_notifications_count', {
        p_user_id: user.id
      });

      if (error) throw error;

      return data || 0;
    } catch (error) {
      console.error('Error fetching unread count:', error);
      return 0;
    }
  },

  // Mark notification as read
  async markAsRead(notificationId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { data, error } = await supabase.rpc('mark_notification_read', {
        p_notification_id: notificationId,
        p_user_id: user.id
      });

      if (error) throw error;

      return data || false;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }
  },

  // Mark all as read
  async markAllAsRead(): Promise<number> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return 0;

      const { data, error } = await supabase.rpc('mark_all_notifications_read', {
        p_user_id: user.id
      });

      if (error) throw error;

      return data || 0;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      return 0;
    }
  },

  // Subscribe to new notifications
  subscribeToNotifications(userId: string, callback: (notification: Notification) => void) {
    const channel = supabase
      .channel('notifications_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          const notif = payload.new as any;
          callback({
            id: notif.id,
            type: notif.type,
            title: notif.title,
            message: notif.message,
            relatedUserId: notif.related_user_id,
            relatedUserName: notif.related_user_name,
            relatedUserAvatar: notif.related_user_avatar,
            relatedPostId: notif.related_post_id,
            relatedReplyId: notif.related_reply_id,
            relatedRequestId: notif.related_request_id,
            isRead: notif.is_read,
            timestamp: new Date(notif.created_at)
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
};
