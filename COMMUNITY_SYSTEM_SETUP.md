# Community/Feedback System - Supabase Integration

This document explains the community feedback system that has been integrated with Supabase for the WanderMate app.

## Overview

The community system allows users to:
- Share travel experiences and feedback about destinations
- Rate destinations (1-5 stars)
- Like posts and replies
- Reply to other users' posts
- Bookmark favorite posts
- Filter posts by destination
- Search posts by content, destination, or user

## Database Schema

### Tables Created

1. **community_posts** - Main posts table
   - Stores user feedback and experiences about destinations
   - Includes content, rating, images, tags
   - Auto-updated likes_count and replies_count via triggers

2. **post_likes** - Tracks post likes
   - Many-to-many relationship between users and posts
   - Unique constraint prevents double-liking

3. **post_replies** - Stores replies to posts
   - Contains reply content and author info
   - Auto-updated likes_count via triggers

4. **reply_likes** - Tracks reply likes
   - Many-to-many relationship for reply likes
   - Unique constraint prevents double-liking

5. **post_bookmarks** - User's saved/bookmarked posts
   - Allows users to save posts for later

6. **post_reports** - Moderation system
   - Users can report inappropriate content
   - Includes report reason and status

### SQL Functions

1. **get_community_posts(p_user_id, p_destination_id, p_limit)**
   - Retrieves posts with user interaction data (isLiked, isBookmarked)
   - Includes user profile information
   - Optionally filters by destination

2. **get_post_replies(p_post_id, p_user_id)**
   - Gets all replies for a specific post
   - Includes like status for current user

3. **toggle_post_like(p_post_id, p_user_id)**
   - Toggles like on/off for a post
   - Returns true if liked, false if unliked
   - Auto-updates likes_count via trigger

4. **toggle_reply_like(p_reply_id, p_user_id)**
   - Toggles like on/off for a reply
   - Returns true if liked, false if unliked
   - Auto-updates likes_count via trigger

5. **get_destination_feedback_stats(p_destination_id)**
   - Aggregates statistics for a destination
   - Returns total posts, average rating, rating distribution

### Row Level Security (RLS)

All tables have RLS policies enabled:
- **SELECT**: All authenticated users can read
- **INSERT**: Authenticated users can create their own content
- **UPDATE**: Users can only update their own content
- **DELETE**: Users can only delete their own content

## Frontend Implementation

### Service Layer (community.service.ts)

The service layer provides these methods:

```typescript
// Get all posts (optionally filtered by destination)
getAllPosts(destinationId?: string): Promise<CommunityPost[]>

// Create a new post
createPost(destinationId, content, rating?, images?, tags?): Promise<boolean>

// Update existing post
updatePost(postId, content, rating?, images?, tags?): Promise<boolean>

// Delete a post
deletePost(postId): Promise<boolean>

// Toggle like on a post
toggleLike(postId): Promise<boolean>

// Get replies for a post
getPostReplies(postId): Promise<PostReply[]>

// Add a reply to a post
addReply(postId, content): Promise<boolean>

// Toggle like on a reply
toggleReplyLike(replyId): Promise<boolean>

// Toggle bookmark status
toggleBookmark(postId): Promise<boolean>

// Get bookmarked posts
getBookmarkedPosts(): Promise<CommunityPost[]>

// Get destination statistics
getDestinationStats(destinationId): Promise<DestinationStats>

// Get destinations with post counts
getDestinationList(): Promise<Array<{id, name, feedbackCount}>>

// Subscribe to real-time updates
subscribeToNewPosts(callback): () => void
```

### UI Component (CommunityScreen.tsx)

Features:
- Real-time updates via Supabase subscriptions
- Destination filtering with post counts
- Search functionality
- Post creation with destination autocomplete
- Star rating system
- Like/reply interactions
- Expandable replies sections
- Loading states and error handling

## Setup Instructions

### 1. Run the SQL Schema

```bash
# Navigate to backend folder
cd backend

# Run the SQL script in your Supabase dashboard
# Copy the contents of community-schema.sql and execute in:
# Supabase Dashboard > SQL Editor > New Query
```

Or use the Supabase CLI:
```bash
supabase db push community-schema.sql
```

### 2. Verify Tables Created

Check that these tables exist in your Supabase database:
- community_posts
- post_likes
- post_replies
- reply_likes
- post_bookmarks
- post_reports

### 3. Test the Functions

You can test the functions in the Supabase SQL Editor:

```sql
-- Get posts for a destination
SELECT * FROM get_community_posts(
  'current-user-id',
  'destination-id',
  10
);

-- Get destination stats
SELECT * FROM get_destination_feedback_stats('destination-id');
```

### 4. Frontend Usage

The CommunityScreen is already integrated and ready to use. To test:

1. Navigate to the Community tab in the app
2. Click "Share Your Experience"
3. Select a destination, write your feedback, rate it
4. Click Post

## Real-time Features

The system uses Supabase real-time subscriptions to automatically update the feed when:
- New posts are created
- Posts are updated
- Posts are deleted

This provides a live, social media-like experience.

## Future Enhancements

Potential additions:
- Image uploads for posts (using Supabase Storage)
- Tag system for categorizing posts
- User mentions and notifications
- Report/moderation system for inappropriate content
- Post editing within time limit
- Sort options (newest, popular, trending)
- Pagination for large result sets

## Security Notes

- All operations require authentication
- RLS policies prevent unauthorized access
- User can only modify their own content
- SQL injection prevented by parameterized queries
- Rate limiting should be implemented at API level

## Troubleshooting

### Posts not appearing
- Check user is authenticated (`supabase.auth.getUser()`)
- Verify RLS policies are enabled
- Check console for errors

### Likes not working
- Ensure toggle functions are being called correctly
- Check that user_id matches authenticated user
- Verify unique constraints aren't being violated

### Real-time not updating
- Check Supabase real-time is enabled for your project
- Verify subscription is properly set up and cleaned up
- Check browser console for WebSocket errors

## Related Files

- `backend/community-schema.sql` - Database schema
- `src/services/community.service.ts` - Service layer
- `src/screens/community/CommunityScreen.tsx` - UI component

## API Rate Limits

Be aware of Supabase plan limits:
- Free tier: Limited API requests per second
- Consider implementing client-side caching
- Use pagination for large datasets
- Debounce search queries
