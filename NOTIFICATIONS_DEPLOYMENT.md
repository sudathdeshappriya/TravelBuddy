# Notifications Deployment Checklist

## 🚀 Quick Deployment Guide

### Step 1: Deploy to Supabase (5 minutes)

1. **Open Supabase Dashboard**
   - Go to https://supabase.com/dashboard
   - Select your project: `apoynjzshphcgruopjoi`

2. **Run SQL Schema**
   - Click "SQL Editor" in left sidebar
   - Click "New query"
   - Copy entire content of `backend/notifications-schema.sql`
   - Paste into editor
   - Click "Run" (or press Ctrl+Enter)
   - Wait for "Success. No rows returned" message

3. **Verify Tables Created**
   ```sql
   -- Run this query to verify
   SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename = 'notifications';
   -- Should return: notifications
   ```

4. **Verify Functions Created**
   ```sql
   -- Run this query to verify
   SELECT proname FROM pg_proc WHERE proname LIKE '%notification%';
   -- Should return: 5 functions
   ```

5. **Verify Triggers Created**
   ```sql
   -- Run this query to verify
   SELECT tgname FROM pg_trigger WHERE tgname LIKE '%notify%';
   -- Should return: 5 triggers
   ```

### Step 2: Enable Realtime (2 minutes)

1. **In Supabase Dashboard**
   - Click "Database" → "Replication"
   - Find `notifications` table
   - Toggle "Enable Realtime" to ON
   - Save changes

### Step 3: Test Backend (5 minutes)

#### Test 1: Mate Request Notification
```sql
-- Get two user IDs from your users table
SELECT id, name FROM users LIMIT 2;

-- Send mate request (replace with real UUIDs)
INSERT INTO travel_mate_requests (sender_id, receiver_id, message)
VALUES ('user1-uuid', 'user2-uuid', 'Let''s travel together!');

-- Check notification was created
SELECT * FROM notifications WHERE type = 'mate_request_received' ORDER BY created_at DESC LIMIT 1;
-- Should show new notification for user2
```

#### Test 2: Post Like Notification
```sql
-- Get a post and a different user
SELECT p.id as post_id, p.user_id as author_id 
FROM community_post p 
LIMIT 1;

SELECT id as liker_id FROM users WHERE id != 'author_id' LIMIT 1;

-- Like the post (replace with real UUIDs)
INSERT INTO post_likes (user_id, post_id)
VALUES ('liker_id', 'post_id');

-- Check notification
SELECT * FROM notifications WHERE type = 'post_like' AND related_post_id = 'post_id';
-- Should show notification for post author
```

#### Test 3: Self-Action Filter
```sql
-- Get a post
SELECT id as post_id, user_id as author_id FROM community_post LIMIT 1;

-- Like own post (replace with real UUIDs)
INSERT INTO post_likes (user_id, post_id)
VALUES ('author_id', 'post_id');

-- Check NO notification was created
SELECT * FROM notifications WHERE type = 'post_like' AND related_post_id = 'post_id';
-- Should return 0 rows (no self-notification)
```

### Step 4: Test Frontend (5 minutes)

1. **Start Development Server**
   ```bash
   npm run dev
   ```

2. **Navigate to Notifications**
- Open http://localhost:8080
   - Click bell icon in header
   - Should see notifications list (or empty state)

3. **Test Real-time Updates**
   - Keep notifications screen open
   - In Supabase SQL Editor, insert a test notification:
   ```sql
   -- Replace with your user ID
   SELECT create_notification(
     'your-user-id',
     'mate_request_received',
     'Test Notification',
     'This is a test message',
     'test-user-id',
     'Test User',
     NULL,
     NULL,
     NULL,
     NULL
   );
   ```
   - Notification should appear instantly (no refresh needed)

4. **Test Mark as Read**
   - Click any notification
   - Should navigate to relevant screen
   - Notification badge should disappear
   - Unread count should decrease

5. **Test Mark All as Read**
   - Click "Mark all read" button
   - All notification badges should disappear
   - Unread count should become 0

### Step 5: Test All Notification Types (10 minutes)

#### 1. Mate Request Received ✅
```bash
Action: Send travel mate request
Expected: Receiver gets notification "X sent you a travel mate request"
Navigate: Click → goes to /travel-mates?tab=received
```

#### 2. Mate Request Accepted ✅
```bash
Action: Accept travel mate request
Expected: Sender gets notification "X accepted your travel mate request"
Navigate: Click → goes to /travel-mates?tab=mates
```

#### 3. Post Like ✅
```bash
Action: Like someone's community post
Expected: Author gets notification "X liked your post"
Navigate: Click → goes to /community with post highlighted
```

#### 4. Post Reply ✅
```bash
Action: Reply to someone's community post
Expected: Author gets notification "X replied to your post: [reply text]"
Navigate: Click → goes to /community with post highlighted
```

#### 5. Reply Like ✅
```bash
Action: Like someone's reply
Expected: Reply author gets notification "X liked your reply"
Navigate: Click → goes to /community
```

### Step 6: Build for Production (2 minutes)

```bash
# Build frontend
npm run build

# Sync with Android (if deploying to mobile)
npx cap sync android

# Test build locally
npm run preview
```

### Step 7: Monitor Performance (ongoing)

1. **Check Database Performance**
   ```sql
   -- Check notification count
   SELECT COUNT(*) FROM notifications;
   
   -- Check index usage
   SELECT schemaname, tablename, indexname, idx_scan 
   FROM pg_stat_user_indexes 
   WHERE tablename = 'notifications';
   
   -- Check trigger performance
   SELECT * FROM pg_stat_user_functions 
   WHERE funcname LIKE '%notify%';
   ```

2. **Frontend Monitoring**
   - Check browser console for errors
   - Monitor network requests (should be minimal)
   - Test real-time subscriptions stay connected
   - Verify no memory leaks from subscriptions

## ✅ Deployment Verification Checklist

### Backend (Supabase)
- [ ] notifications table exists
- [ ] 5 RPC functions created
- [ ] 5 triggers created and active
- [ ] RLS policies enabled
- [ ] Indexes created
- [ ] Realtime replication enabled
- [ ] Test notification created successfully
- [ ] Self-action filter works (no self-notifications)

### Frontend
- [ ] NotificationsScreen loads without errors
- [ ] Real-time subscription connects
- [ ] New notifications appear instantly
- [ ] Click notification navigates correctly
- [ ] Mark as read works
- [ ] Mark all as read works
- [ ] Unread count shows in Header
- [ ] Count updates in real-time
- [ ] Loading state displays
- [ ] Empty state displays correctly

### Integration
- [ ] Mate request creates notification
- [ ] Mate accept creates notification
- [ ] Post like creates notification
- [ ] Post reply creates notification
- [ ] Reply like creates notification
- [ ] Own actions don't create notifications
- [ ] Navigation works for all types
- [ ] Real-time works across browser tabs

### Performance
- [ ] Page loads quickly (<2s)
- [ ] Notifications load quickly (<1s)
- [ ] Real-time updates are instant (<200ms)
- [ ] No console errors
- [ ] No memory leaks
- [ ] Indexes improve query speed

## 🐛 Troubleshooting

### Issue: Notifications Not Creating

**Solution 1: Check Triggers**
```sql
-- List all triggers
SELECT tgname, tgtype, tgenabled FROM pg_trigger WHERE tgname LIKE '%notify%';
-- tgenabled should be 'O' (enabled)

-- If disabled, enable:
ALTER TABLE travel_mate_requests ENABLE TRIGGER trigger_notify_travel_mate_request;
```

**Solution 2: Check Functions**
```sql
-- Test function directly
SELECT create_notification(
  'your-user-id', 'post_like', 'Test', 'Test message',
  'other-user-id', 'Test User', NULL, NULL, NULL, NULL
);

-- Check result
SELECT * FROM notifications WHERE title = 'Test' ORDER BY created_at DESC LIMIT 1;
```

### Issue: Real-time Not Working

**Solution 1: Enable Realtime**
- Database → Replication → Enable for notifications table

**Solution 2: Check Subscription**
```typescript
// Add console.log to debug
const unsubscribe = notificationService.subscribeToNotifications(
  userId,
  (notif) => {
    console.log('NEW NOTIFICATION:', notif); // Should log when notification arrives
  }
);
```

**Solution 3: Check Auth**
```typescript
// Verify user is authenticated
const { data: { user } } = await supabase.auth.getUser();
console.log('Authenticated user:', user?.id);
```

### Issue: Performance Slow

**Solution 1: Add Indexes**
```sql
-- Check index usage
SELECT schemaname, tablename, indexname, idx_scan 
FROM pg_stat_user_indexes 
WHERE tablename = 'notifications';

-- If idx_scan is 0, index not being used
-- Add composite index:
CREATE INDEX idx_notifications_user_read_date 
ON notifications(user_id, is_read, created_at DESC);
```

**Solution 2: Add Pagination**
```typescript
// Limit notifications fetched
const notifications = await notificationService.getNotifications(false, 20); // limit 20
```

### Issue: Too Many Notifications

**Solution: Archive Old Notifications**
```sql
-- Archive notifications older than 30 days
DELETE FROM notifications 
WHERE created_at < NOW() - INTERVAL '30 days';

-- Or move to archive table
CREATE TABLE notifications_archive AS 
SELECT * FROM notifications WHERE created_at < NOW() - INTERVAL '30 days';

DELETE FROM notifications WHERE created_at < NOW() - INTERVAL '30 days';
```

## 📊 Success Metrics

After deployment, monitor these metrics:

### User Engagement
- Notification click-through rate (target: >50%)
- Time to read notifications (target: <1 hour)
- Mark as read rate (target: >80%)

### Technical Performance
- Notification creation time (target: <100ms)
- Frontend load time (target: <2s)
- Real-time latency (target: <200ms)
- Database query time (target: <50ms)

### System Health
- Error rate (target: <0.1%)
- Trigger success rate (target: >99.9%)
- Subscription uptime (target: >99%)

## 🎉 You're Done!

The notifications system is now fully deployed and operational.

**Key Features Working:**
✅ Automatic notification creation via triggers
✅ Real-time updates across all screens
✅ Smart filtering (no self-notifications)
✅ Rich UI with avatars and context
✅ Secure with RLS policies
✅ Fast with proper indexing

**Next Steps:**
1. Monitor usage and performance
2. Collect user feedback
3. Consider future enhancements (push notifications, email, etc.)

Enjoy your fully automated notification system! 🚀
