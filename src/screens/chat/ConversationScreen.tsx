import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { ArrowLeft, Send, Image, Smile, MoreVertical, Phone, Video } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { currentUser } from '@/services/mock.data';
import { profileService } from '@/services/profile.service';
import { User } from '@/models';
import { format, isToday, isYesterday } from 'date-fns';

interface Message {
  id: string;
  senderId: string;
  content: string;
  timestamp: Date;
  status: 'sent' | 'delivered' | 'read';
}

interface LocationState {
  userName?: string;
  userAvatar?: string;
}

export const ConversationScreen: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userId } = useParams<{ userId: string }>();
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUser, setOtherUser] = useState<Partial<User> | null>(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const locationState = location.state as LocationState;

  useEffect(() => {
    if (userId) {
      loadUserProfile();
    }
  }, [userId]);

  const loadUserProfile = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      const userData = await profileService.getUserProfile(userId);
      setOtherUser(userData);
    } catch (error) {
      console.error('Error loading user profile:', error);
      // Fallback to location state if available
      if (locationState?.userName) {
        setOtherUser({
          id: userId,
          name: locationState.userName,
          avatar: locationState.userAvatar
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!otherUser) return;
    
    // Load messages from localStorage for this conversation
    const conversationKey = `conversation_${[currentUser.id, userId].sort().join('_')}`;
    const savedMessages = localStorage.getItem(conversationKey);
    if (savedMessages) {
      const parsed = JSON.parse(savedMessages);
      setMessages(parsed.map((msg: Message) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      })));
    } else {
      // Default welcome message
      setMessages([
        {
          id: '1',
          senderId: userId || '',
          content: `Hi! I'm ${otherUser?.name}. Looking forward to traveling together!`,
          timestamp: new Date(),
          status: 'read'
        }
      ]);
    }
  }, [userId, otherUser]);

  useEffect(() => {
    // Scroll to bottom when messages change
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const saveMessages = (updatedMessages: Message[]) => {
    const conversationKey = `conversation_${[currentUser.id, userId].sort().join('_')}`;
    localStorage.setItem(conversationKey, JSON.stringify(updatedMessages));
  };

  const handleSendMessage = () => {
    if (!message.trim() || !userId) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      senderId: currentUser.id,
      content: message.trim(),
      timestamp: new Date(),
      status: 'sent'
    };

    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    saveMessages(updatedMessages);
    setMessage('');

    // Simulate message delivery after a short delay
    setTimeout(() => {
      setMessages(prev => prev.map(msg => 
        msg.id === newMessage.id ? { ...msg, status: 'delivered' } : msg
      ));
    }, 500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageTime = (date: Date) => {
    if (isToday(date)) {
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      return `Yesterday ${format(date, 'HH:mm')}`;
    } else {
      return format(date, 'MMM dd, HH:mm');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading conversation...</p>
      </div>
    );
  }

  if (!otherUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">User not found</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-sunset text-white px-4 py-3 shadow-md flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3 flex-1">
          <button
            onClick={() => navigate(-1)}
            className="hover:bg-white/20 p-2 rounded-full transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          
          <div 
            className="flex items-center gap-3 flex-1 cursor-pointer"
            onClick={() => navigate(`/profile/${userId}`)}
          >
            <Avatar
              src={otherUser.avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop'}
              alt={otherUser.name || 'User'}
              size="default"
              verificationStatus={otherUser.verificationStatus}
              showBadge
            />
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold truncate">{otherUser.name || 'User'}</h2>
              <p className="text-xs text-white/80 truncate">
                {otherUser.location || 'Travel mate'}
              </p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button className="hover:bg-white/20 p-2 rounded-full transition-colors">
            <Phone className="h-5 w-5" />
          </button>
          <button className="hover:bg-white/20 p-2 rounded-full transition-colors">
            <Video className="h-5 w-5" />
          </button>
          <button className="hover:bg-white/20 p-2 rounded-full transition-colors">
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, index) => {
          const isOwnMessage = msg.senderId === currentUser.id;
          const showAvatar = !isOwnMessage && (
            index === 0 || 
            messages[index - 1].senderId !== msg.senderId
          );

          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 animate-fade-in ${
                isOwnMessage ? 'flex-row-reverse' : 'flex-row'
              }`}
              style={{ animationDelay: `${index * 0.02}s` }}
            >
              {!isOwnMessage && (
                <div className="w-8 h-8 flex-shrink-0">
                  {showAvatar && (
                    <Avatar
                      src={otherUser.avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop'}
                      alt={otherUser.name || 'User'}
                      size="sm"
                    />
                  )}
                </div>
              )}
              
              <div
                className={`max-w-[70%] ${
                  isOwnMessage ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`rounded-2xl px-4 py-2 ${
                    isOwnMessage
                      ? 'bg-gradient-sunset text-white rounded-br-sm'
                      : 'bg-muted text-foreground rounded-bl-sm'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap break-words">
                    {msg.content}
                  </p>
                </div>
                
                <div className={`flex items-center gap-1 mt-1 px-2 ${
                  isOwnMessage ? 'justify-end' : 'justify-start'
                }`}>
                  <span className="text-xs text-muted-foreground">
                    {formatMessageTime(msg.timestamp)}
                  </span>
                  {isOwnMessage && (
                    <span className="text-xs text-muted-foreground">
                      {msg.status === 'read' && '✓✓'}
                      {msg.status === 'delivered' && '✓✓'}
                      {msg.status === 'sent' && '✓'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="bg-background border-t border-border p-4 sticky bottom-0">
        <div className="max-w-4xl mx-auto flex items-end gap-2">
          <button className="hover:bg-muted p-2 rounded-full transition-colors mb-2">
            <Image className="h-5 w-5 text-muted-foreground" />
          </button>
          
          <button className="hover:bg-muted p-2 rounded-full transition-colors mb-2">
            <Smile className="h-5 w-5 text-muted-foreground" />
          </button>
          
          <div className="flex-1 relative">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
              className="w-full px-4 py-3 rounded-2xl bg-muted border-0 focus:ring-2 focus:ring-primary resize-none max-h-32"
              rows={1}
              style={{
                minHeight: '48px',
                maxHeight: '128px'
              }}
            />
          </div>
          
          <Button
            variant="sunset"
            size="icon"
            onClick={handleSendMessage}
            disabled={!message.trim()}
            className="rounded-full h-12 w-12 flex-shrink-0"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};
