import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, MapPin, User, Shield, Check, Heart, MessageCircle, UserPlus } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { BottomNav } from '@/components/layout/BottomNav';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Avatar } from '@/components/common/Avatar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { notificationService, Notification } from '@/services/notification.service';
import { supabase } from '@/lib/supabase';

export const NotificationsScreen: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
    
    // Subscribe to new notifications
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        const unsubscribe = notificationService.subscribeToNotifications(
          user.id,
          (newNotif) => {
            setNotifications(prev => [newNotif, ...prev]);
          }
        );
        
        return () => unsubscribe();
      }
    });
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const data = await notificationService.getNotifications();
      setNotifications(data);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'mate_request_received':
      case 'mate_request_accepted':
        return UserPlus;
      case 'post_like':
      case 'reply_like':
        return Heart;
      case 'post_reply':
        return MessageCircle;
      default:
        return Bell;
    }
  };

  const getIconColor = (type: Notification['type']) => {
    switch (type) {
      case 'mate_request_received':
      case 'mate_request_accepted':
        return 'text-primary';
      case 'post_like':
      case 'reply_like':
        return 'text-sunset';
      case 'post_reply':
        return 'text-ocean';
      default:
        return 'text-muted-foreground';
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read
    if (!notification.isRead) {
      try {
        await notificationService.markAsRead(notification.id);
        setNotifications(prev =>
          prev.map(n => n.id === notification.id ? { ...n, isRead: true } : n)
        );
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    }

    // Navigate based on notification type
    switch (notification.type) {
      case 'mate_request_received':
        navigate('/travel-mates?tab=received');
        break;
      case 'mate_request_accepted':
        navigate('/travel-mates?tab=mates');
        break;
      case 'post_like':
      case 'post_reply':
        if (notification.relatedPostId) {
          navigate('/community', { state: { scrollToPostId: notification.relatedPostId } });
        } else {
          navigate('/community');
        }
        break;
      case 'reply_like':
        navigate('/community');
        break;
      default:
        break;
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header title="Notifications" showBack />
      
      <main className="pt-20 px-4 max-w-lg mx-auto">
        {/* Header Actions */}
        <div className="flex items-center justify-between mb-4 animate-fade-in">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <p className="text-sm text-muted-foreground">
                {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>
          
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              <Check className="h-4 w-4" />
              Mark all read
            </button>
          )}
        </div>

        {/* Notifications List */}
        {loading ? (
          <Card variant="gradient" className="p-12 text-center animate-fade-in">
            <div className="inline-flex h-16 w-16 rounded-full bg-muted items-center justify-center mb-4">
              <Bell className="h-8 w-8 text-muted-foreground animate-pulse" />
            </div>
            <p className="text-sm text-muted-foreground">Loading notifications...</p>
          </Card>
        ) : notifications.length === 0 ? (
          <Card variant="gradient" className="p-12 text-center animate-fade-in">
            <div className="inline-flex h-16 w-16 rounded-full bg-muted items-center justify-center mb-4">
              <Bell className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground mb-2">
              No notifications yet
            </h3>
            <p className="text-sm text-muted-foreground">
              We'll notify you when something new happens
            </p>
          </Card>
        ) : (
          <div className="space-y-2">
            {notifications.map((notification, index) => {
              const Icon = getNotificationIcon(notification.type);
              const iconColor = getIconColor(notification.type);
              
              return (
                <Card
                  key={notification.id}
                  variant={notification.isRead ? "default" : "elevated"}
                  className={cn(
                    "p-4 cursor-pointer transition-all hover:shadow-medium animate-fade-in",
                    !notification.isRead && "border-l-4 border-l-primary"
                  )}
                  style={{ animationDelay: `${index * 0.05}s` }}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex gap-3">
                    {/* Avatar or Icon */}
                    {notification.relatedUserAvatar ? (
                      <Avatar 
                        src={notification.relatedUserAvatar} 
                        alt={notification.relatedUserName || 'User'} 
                        size="sm"
                      />
                    ) : (
                      <div className={cn(
                        "flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center",
                        notification.isRead ? "bg-muted" : "bg-primary/10"
                      )}>
                        <Icon className={cn("h-5 w-5", iconColor)} />
                      </div>
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className={cn(
                          "font-semibold text-sm",
                          notification.isRead ? "text-muted-foreground" : "text-foreground"
                        )}>
                          {notification.title}
                        </h3>
                        {!notification.isRead && (
                          <div className="flex-shrink-0 h-2 w-2 rounded-full bg-primary" />
                        )}
                      </div>
                      
                      <p className={cn(
                        "text-sm mb-2",
                        notification.isRead ? "text-muted-foreground" : "text-foreground"
                      )}>
                        {notification.message}
                      </p>
                      
                      <div className="flex items-center gap-2">
                        <time className="text-xs text-muted-foreground">
                          {format(new Date(notification.timestamp), 'MMM d, h:mm a')}
                        </time>
                        {!notification.isRead && (
                          <Badge variant="primary" size="sm">New</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Filter/Settings */}
        <div className="mt-6 animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <button
            onClick={() => navigate('/settings/notifications')}
            className="text-sm text-primary hover:underline mx-auto block"
          >
            Notification Settings
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
};
