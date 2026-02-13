import { supabase } from '@/lib/supabase';
import { User } from '@/models';

export interface TravelMateRequest {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  receiverId?: string;
  receiverName?: string;
  receiverAvatar?: string;
  status: 'pending' | 'accepted' | 'rejected';
  timestamp: Date;
}

export interface TravelMate extends Partial<User> {
  connectionDate: Date;
}

export const travelMatesService = {
  // Get all accepted travel mates
  async getTravelMates(): Promise<TravelMate[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('No user authenticated');
        return [];
      }

      console.log('Fetching travel mates for user:', user.id);

      const { data, error } = await supabase.rpc('get_travel_mates', {
        p_user_id: user.id
      });

      if (error) {
        console.error('Error from get_travel_mates:', error);
        throw error;
      }

      console.log('Travel mates raw data:', data);

      const mates = (data || []).map((mate: any) => ({
        id: mate.mate_id,
        name: mate.name,
        email: mate.email,
        avatar: mate.avatar_url || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop',
        bio: mate.bio || '',
        location: mate.location || '',
        travelStyle: mate.travel_style || 'adventure',
        verificationStatus: mate.verification_status || 'unverified',
        tripsCompleted: mate.trips_completed || 0,
        rating: parseFloat(mate.rating) || 0,
        joinedDate: new Date(mate.joined_at),
        connectionDate: new Date(mate.connection_date)
      }));

      console.log('Mapped travel mates:', mates);
      
      return mates;
    } catch (error) {
      console.error('Error fetching travel mates:', error);
      return [];
    }
  },

  // Get incoming requests (received by current user)
  async getIncomingRequests(): Promise<TravelMateRequest[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase.rpc('get_incoming_travel_mate_requests', {
        p_user_id: user.id
      });

      if (error) throw error;

      return (data || []).map((req: any) => ({
        id: req.request_id,
        senderId: req.sender_id,
        senderName: req.sender_name,
        senderAvatar: req.sender_avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop',
        status: 'pending' as const,
        timestamp: new Date(req.created_at)
      }));
    } catch (error) {
      console.error('Error fetching incoming requests:', error);
      return [];
    }
  },

  // Get outgoing requests (sent by current user)
  async getOutgoingRequests(): Promise<TravelMateRequest[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase.rpc('get_outgoing_travel_mate_requests', {
        p_user_id: user.id
      });

      if (error) throw error;

      return (data || []).map((req: any) => ({
        id: req.request_id,
        senderId: user.id,
        senderName: '',
        senderAvatar: '',
        receiverId: req.receiver_id,
        receiverName: req.receiver_name,
        receiverAvatar: req.receiver_avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop',
        status: 'pending' as const,
        timestamp: new Date(req.created_at)
      }));
    } catch (error) {
      console.error('Error fetching outgoing requests:', error);
      return [];
    }
  },

  // Send travel mate request
  async sendRequest(userId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('send_travel_mate_request', {
        p_sender_id: user.id,
        p_receiver_id: userId
      });

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error sending travel mate request:', error);
      return false;
    }
  },

  // Accept travel mate request
  async acceptRequest(requestId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      console.log('Accepting request:', requestId, 'by user:', user.id);

      const { data, error } = await supabase.rpc('accept_travel_mate_request', {
        p_request_id: requestId,
        p_user_id: user.id
      });

      if (error) {
        console.error('Error from accept_travel_mate_request:', error);
        throw error;
      }

      console.log('Request accepted successfully:', data);
      return true;
    } catch (error) {
      console.error('Error accepting request:', error);
      return false;
    }
  },

  // Reject or cancel travel mate request
  async rejectRequest(requestId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('reject_travel_mate_request', {
        p_request_id: requestId,
        p_user_id: user.id
      });

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error rejecting request:', error);
      return false;
    }
  },

  // Remove a travel mate
  async removeTravelMate(mateId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('remove_travel_mate', {
        p_user_id: user.id,
        p_mate_id: mateId
      });

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error removing travel mate:', error);
      return false;
    }
  },

  // Check if user is already a travel mate
  async isTravelMate(userId: string): Promise<boolean> {
    const mates = await this.getTravelMates();
    return mates.some(mate => mate.id === userId);
  },

  // Check if there's a pending request with user
  async hasRequestPending(userId: string): Promise<boolean> {
    const incoming = await this.getIncomingRequests();
    const outgoing = await this.getOutgoingRequests();
    
    return incoming.some(req => req.senderId === userId) ||
           outgoing.some(req => req.receiverId === userId);
  }
};
