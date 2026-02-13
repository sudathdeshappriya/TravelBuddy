# Notifications Setup Guide

## Overview
Complete notifications system with automatic triggers for mate requests, post likes, and replies.

## Features
- ✅ **Automatic Notifications**: Database triggers create notifications automatically
- ✅ **Real-time Updates**: Instant notification updates via Supabase subscriptions
- ✅ **Smart Filtering**: Don't notify users about their own actions (liking own posts, etc.)
- ✅ **Rich Context**: Includes user avatars, names, and related entity IDs
- ✅ **Mark as Read**: Single and bulk read functionality
- ✅ **Navigation**: Click notifications to navigate to relevant content

## Notification Types

### 1. Mate Request Received (`mate_request_received`)
- **Trigger**: When someone sends you a travel mate request
- **Action**: Click to navigate to "Received Requests" tab
- **Related Data**: Request ID, sender info

### 2. Mate Request Accepted (`mate_request_accepted`)
- **Trigger**: When someone accepts your mate request
- **Action**: Click to navigate to "My Mates" tab
- **Related Data**: Request ID, accepter info

### 3. Post Like (`post_like`)
- **Trigger**: When someone likes your community post (not your own likes)
- **Action**: Click to navigate to the specific post
- **Related Data**: Post ID, liker info

### 4. Post Reply (`post_reply`)
- **Trigger**: When someone replies to your community post (not your own replies)
- **Action**: Click to navigate to the specific post
- **Related Data**: Post ID, reply ID, replier info

### 5. Reply Like (`reply_like`)
- **Trigger**: When someone likes your reply (not your own likes)
- **Action**: Click to navigate to community feed
- **Related Data**: Reply ID, liker info

## Database Setup

### Step 1: Run Notifications Schema
Execute in Supabase SQL Editor:
```bash
backend/notifications-schema.sql
```

This creates:
- `notifications` table
- 5 RPC functions for CRUD operations
- 5 database triggers for automatic notifications
- RLS policies for security
- Indexes for performance

### Step 2: Verify Tables
Check that these tables exist:
- ✅ `notifications`
- ✅ `travel_mate_requests`
- ✅ `community_post`
- ✅ `post_likes`
- ✅ `post_replies`
- ✅ `reply_likes`

### Step 3: Test Triggers
Run these test scenarios:

#### Test Mate Request Notification
```sql
-- Send a mate request
INSERT INTO travel_mate_requests (sender_id, receiver_id, message)
VALUES ('user1-uuid', 'user2-uuid', 'Let''s travel together!');

-- Check notifications
SELECT * FROM notifications WHERE user_id = 'user2-uuid' ORDER BY created_at DESC LIMIT 1;
-- Should show: mate_request_received
```

#### Test Mate Accept Notification
```sql
-- Accept the request
UPDATE travel_mate_requests 
SET status = 'accepted' 
WHERE id = 'request-uuid';

-- Check notifications
SELECT * FROM notifications WHERE user_id = 'user1-uuid' ORDER BY created_at DESC LIMIT 1;
-- Should show: mate_request_accepted
```

#### Test Post Like Notification
```sql
-- Like someone's post (not your own)
INSERT INTO post_likes (user_id, post_id)
VALUES ('user1-uuid', 'post-uuid');

-- Check notifications (post author should get notified)
SELECT * FROM notifications WHERE related_post_id = 'post-uuid' AND type = 'post_like';
```

#### Test Post Reply Notification
```sql
-- Reply to someone's post
INSERT INTO post_replies (user_id, post_id, content)
VALUES ('user1-uuid', 'post-uuid', 'Great post!');

-- Check notifications (post author should get notified)
SELECT * FROM notifications WHERE related_post_id = 'post-uuid' AND type = 'post_reply';
```

## Frontend Integration

### NotificationsScreen
Location: `src/screens/profile/NotificationsScreen.tsx`

Features:
- Loads notifications on mount
- Real-time subscription for new notifications
- Click to navigate to relevant content
- Mark single or all notifications as read
- Loading state with skeleton UI
- Shows user avatars in notifications
- Badge for unread notifications

### Header Component
Location: `src/components/layout/Header.tsx`

Features:
- Shows unread notification count badge
- Real-time updates when new notifications arrive
- Badge shows "9+" for counts > 9
- Red dot indicator for unread notifications

### Notification Service
Location: `src/services/notification.service.ts`

Methods:
```typescript
// Fetch notifications
await notificationService.getNotifications(unreadOnly?: boolean)

// Get unread count
const count = await notificationService.getUnreadCount()

// Mark as read
await notificationService.markAsRead(notificationId)

// Mark all as read
await notificationService.markAllAsRead()

// Subscribe to real-time updates
const unsubscribe = notificationService.subscribeToNotifications(userId, (newNotif) => {
  console.log('New notification:', newNotif);
});
```

## Real-time Subscriptions

### How It Works
1. Frontend subscribes to `notifications` table changes
2. Filters by `user_id` to only receive own notifications
3. On INSERT event, new notification appears instantly
4. Unread count updates automatically in Header

### Implementation
```typescript
// In NotificationsScreen
const unsubscribe = notificationService.subscribeToNotifications(
  userId,
  (newNotif) => {
    setNotifications(prev => [newNotif, ...prev]);
  }
);

// Cleanup on unmount
return () => unsubscribe();
```

## Navigation Handling

When clicking a notification, the app navigates based on type:

```typescript
switch (notification.type) {
  case 'mate_request_received':
    navigate('/travel-mates?tab=received');
    break;
  case 'mate_request_accepted':
    navigate('/travel-mates?tab=mates');
    break;
  case 'post_like':
  case 'post_reply':
    navigate('/community', { state: { scrollToPostId: postId } });
    break;
  case 'reply_like':
    navigate('/community');
    break;
}
```

## Database Triggers Explained

### Trigger Architecture
All triggers follow this pattern:
1. Check if action is on own content (skip if true)
2. Fetch user information (name, avatar)
3. Call `create_notification()` function
4. Return NULL (AFTER trigger requirement)

### Example Trigger
```sql
CREATE OR REPLACE FUNCTION notify_post_like()
RETURNS TRIGGER AS $$
DECLARE
  v_post_author_id UUID;
  v_liker_name TEXT;
  v_liker_avatar TEXT;
BEGIN
  -- Get post author
  SELECT user_id INTO v_post_author_id
  FROM community_post
  WHERE id = NEW.post_id;
  
  -- Don't notify if liking own post
  IF v_post_author_id = NEW.user_id THEN
    RETURN NULL;
  END IF;
  
  -- Get liker info
  SELECT name, avatar_url INTO v_liker_name, v_liker_avatar
  FROM users
  WHERE id = NEW.user_id;
  
  -- Create notification
  PERFORM create_notification(
    v_post_author_id,
    'post_like',
    'New Like',
    v_liker_name || ' liked your post',
    NEW.user_id,
    v_liker_name,
    v_liker_avatar,
    NEW.post_id,
    NULL,
    NULL
  );
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger
CREATE TRIGGER trigger_notify_post_like
AFTER INSERT ON post_likes
FOR EACH ROW
EXECUTE FUNCTION notify_post_like();
```

## RLS Policies

### Security Rules
```sql
-- Users can only see their own notifications
CREATE POLICY "Users can view own notifications"
ON notifications FOR SELECT
USING (auth.uid() = user_id);

-- Users can only update their own notifications
CREATE POLICY "Users can update own notifications"
ON notifications FOR UPDATE
USING (auth.uid() = user_id);

-- Users can only delete their own notifications
CREATE POLICY "Users can delete own notifications"
ON notifications FOR DELETE
USING (auth.uid() = user_id);
```

## Performance Optimization

### Indexes
```sql
-- For fast user lookups
CREATE INDEX idx_notifications_user_id ON notifications(user_id);

-- For filtering by read status
CREATE INDEX idx_notifications_is_read ON notifications(is_read);

-- For sorting by date
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- For filtering by type
CREATE INDEX idx_notifications_type ON notifications(type);
```

### Query Optimization
- Use `LIMIT` when fetching notifications
- Add `unread_only` parameter to reduce data transfer
- Composite index on `(user_id, is_read, created_at)` for best performance

## Testing Checklist

### Backend Tests
- [ ] Run notifications-schema.sql in Supabase
- [ ] Verify all 5 triggers are created
- [ ] Test each trigger with INSERT/UPDATE operations
- [ ] Confirm "own content" filtering works
- [ ] Check RLS policies prevent unauthorized access

### Frontend Tests
- [ ] Notifications load on screen mount
- [ ] Real-time updates work (new notifications appear)
- [ ] Clicking notification navigates correctly
- [ ] Mark as read updates UI and database
- [ ] Mark all as read works
- [ ] Unread count badge shows in Header
- [ ] Badge updates in real-time
- [ ] Loading state displays properly
- [ ] Empty state shows when no notifications

### Integration Tests
1. **Mate Request Flow**
   - Send mate request → Receiver gets notification
   - Accept request → Sender gets notification
   - Both notifications link to correct tabs

2. **Community Flow**
   - Like post → Author gets notification
   - Reply to post → Author gets notification
   - Like reply → Reply author gets notification
   - Own actions don't create notifications

3. **Real-time Flow**
   - Open notifications screen
   - In another browser/device, trigger action
   - New notification appears instantly
   - Unread count updates in Header

## Troubleshooting

### Notifications Not Appearing
1. Check trigger is created:
   ```sql
   SELECT * FROM pg_trigger WHERE tgname LIKE '%notify%';
   ```
2. Verify RLS policies:
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'notifications';
   ```
3. Check function exists:
   ```sql
   SELECT * FROM pg_proc WHERE proname LIKE '%notification%';
   ```

### Real-time Not Working
1. Verify Supabase Realtime is enabled for `notifications` table
2. Check browser console for subscription errors
3. Ensure user is authenticated
4. Verify channel filter matches user_id

### Performance Issues
1. Check indexes exist:
   ```sql
   SELECT * FROM pg_indexes WHERE tablename = 'notifications';
   ```
2. Add LIMIT to queries
3. Implement pagination for large notification lists
4. Consider archiving old notifications

## Future Enhancements

### Possible Additions
- [ ] Email notifications for important events
- [ ] Push notifications for mobile app
- [ ] Notification preferences (enable/disable types)
- [ ] Notification grouping (3 people liked your post)
- [ ] Rich notifications with images
- [ ] In-app notification center with filters
- [ ] Notification sound preferences
- [ ] Daily digest emails

## File Structure

```
backend/
  notifications-schema.sql          # Database schema with triggers

src/
  services/
    notification.service.ts         # API service layer
  screens/
    profile/
      NotificationsScreen.tsx       # UI component
  components/
    layout/
      Header.tsx                    # Notification badge
```

## Summary

The notifications system is fully automated:
1. ✅ Database triggers handle notification creation
2. ✅ No manual service calls needed
3. ✅ Real-time updates via Supabase
4. ✅ Secure with RLS policies
5. ✅ Smart filtering (no self-notifications)
6. ✅ Rich UI with avatars and context
7. ✅ Navigation to relevant content

Just run the SQL script and the frontend will automatically receive notifications!
