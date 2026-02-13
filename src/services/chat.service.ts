import { supabase } from '@/lib/supabase';
import { Conversation, Message } from '@/models';

export interface ConversationWithDetails extends Conversation {
  unreadCount: number;
  isPinned?: boolean;
  isMuted?: boolean;
}

export interface MessageWithReactions extends Message {
  reactions?: {
    type: string;
    count: number;
    userReacted: boolean;
  }[];
  replyTo?: Message;
  replyCount?: number;
}

export const chatService = {
  // Get all conversations for current user
  async getUserConversations(): Promise<ConversationWithDetails[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('get_user_conversations', {
        p_user_id: user.id
      });

      if (error) throw error;

      // Fetch participants for each conversation
      const conversationsWithParticipants = await Promise.all(
        (data || []).map(async (conv: any) => {
          const { data: participants } = await supabase
            .from('conversation_participants')
            .select(`
              user_id,
              users (
                id,
                name,
                email,
                avatar_url,
                verification_status
              )
            `)
            .eq('conversation_id', conv.conversation_id);

          const participantUsers = participants?.map((p: any) => ({
            id: p.users.id,
            name: p.users.name,
            email: p.users.email,
            avatar: p.users.avatar_url,
            verificationStatus: p.users.verification_status
          })) || [];

          return {
            id: conv.conversation_id,
            type: conv.conversation_type as 'direct' | 'group' | 'trip',
            name: conv.conversation_name,
            avatar: conv.conversation_avatar,
            participants: participantUsers,
            lastMessage: conv.last_message_content ? {
              id: conv.last_message_id,
              content: conv.last_message_content,
              timestamp: new Date(conv.last_message_timestamp),
              senderId: conv.last_message_sender_id,
              status: 'sent' as const
            } : undefined,
            unreadCount: conv.unread_count || 0,
            isPinned: conv.is_pinned || false,
            isMuted: conv.is_muted || false
          };
        })
      );

      return conversationsWithParticipants;
    } catch (error) {
      console.error('Error fetching conversations:', error);
      return [];
    }
  },

  // Get messages for a conversation
  async getConversationMessages(conversationId: string, limit: number = 50): Promise<MessageWithReactions[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: messages, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:users!sender_id (
            id,
            name,
            avatar_url
          ),
          reactions:message_reactions (
            id,
            reaction_type,
            user_id
          ),
          replies:message_replies!reply_message_id (
            parent_message_id
          )
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      // Mark messages as read
      await this.markMessagesAsRead(conversationId);

      return (messages || []).reverse().map((msg: any) => {
        // Aggregate reactions
        const reactionMap = new Map<string, { count: number; userReacted: boolean }>();
        (msg.reactions || []).forEach((r: any) => {
          const existing = reactionMap.get(r.reaction_type) || { count: 0, userReacted: false };
          existing.count++;
          if (r.user_id === user.id) existing.userReacted = true;
          reactionMap.set(r.reaction_type, existing);
        });

        const reactions = Array.from(reactionMap.entries()).map(([type, data]) => ({
          type,
          count: data.count,
          userReacted: data.userReacted
        }));

        return {
          id: msg.id,
          conversationId: msg.conversation_id,
          senderId: msg.sender_id,
          senderName: msg.sender?.name,
          senderAvatar: msg.sender?.avatar_url,
          content: msg.content,
          timestamp: new Date(msg.created_at),
          status: msg.status,
          type: msg.type || 'text',
          reactions,
          replyCount: msg.replies?.length || 0
        };
      });
    } catch (error) {
      console.error('Error fetching messages:', error);
      return [];
    }
  },

  // Send a message
  async sendMessage(conversationId: string, content: string, type: 'text' | 'image' | 'location' | 'trip_invite' = 'text'): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: user.id,
          content,
          type,
          status: 'sent'
        });

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error sending message:', error);
      return false;
    }
  },

  // Send a reply to a message
  async sendReply(conversationId: string, parentMessageId: string, content: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Insert the reply message
      const { data: newMessage, error: messageError } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: user.id,
          content,
          type: 'text',
          status: 'sent'
        })
        .select()
        .single();

      if (messageError) throw messageError;

      // Link it as a reply
      const { error: replyError } = await supabase
        .from('message_replies')
        .insert({
          parent_message_id: parentMessageId,
          reply_message_id: newMessage.id
        });

      if (replyError) throw replyError;

      return true;
    } catch (error) {
      console.error('Error sending reply:', error);
      return false;
    }
  },

  // Add reaction to a message
  async addReaction(messageId: string, reactionType: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('message_reactions')
        .upsert({
          message_id: messageId,
          user_id: user.id,
          reaction_type: reactionType
        });

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error adding reaction:', error);
      return false;
    }
  },

  // Remove reaction from a message
  async removeReaction(messageId: string, reactionType: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('message_reactions')
        .delete()
        .eq('message_id', messageId)
        .eq('user_id', user.id)
        .eq('reaction_type', reactionType);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error removing reaction:', error);
      return false;
    }
  },

  // Mark messages as read
  async markMessagesAsRead(conversationId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.rpc('mark_messages_as_read', {
        p_conversation_id: conversationId,
        p_user_id: user.id
      });

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error marking messages as read:', error);
      return false;
    }
  },

  // Create or get direct conversation with another user
  async getOrCreateDirectConversation(otherUserId: string): Promise<string | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('get_or_create_direct_conversation', {
        p_user_a_id: user.id,
        p_user_b_id: otherUserId
      });

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error creating conversation:', error);
      return null;
    }
  },

  // Subscribe to new messages in a conversation
  subscribeToMessages(conversationId: string, callback: (message: any) => void) {
    const subscription = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          callback(payload.new);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  },

  // Subscribe to conversation updates
  subscribeToConversations(callback: () => void) {
    const subscription = supabase
      .channel('conversations')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages'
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
