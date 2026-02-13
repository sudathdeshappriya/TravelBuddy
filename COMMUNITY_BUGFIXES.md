# Community System - Bug Fixes

## Issues Fixed

### 1. **Ambiguous Column Reference Error**
**Error:** `column reference "post_id" is ambiguous`

**Cause:** In the SQL functions, columns like `post_id` and `user_id` existed in multiple tables without table alias qualifiers.

**Fix:** Added table aliases to all subqueries:
- `post_likes pl WHERE pl.post_id = cp.id AND pl.user_id = p_user_id`
- `post_bookmarks pb WHERE pb.post_id = cp.id AND pb.user_id = p_user_id`
- `reply_likes rl WHERE rl.reply_id = pr.id AND rl.user_id = p_user_id`

### 2. **UUID Type Mismatch Error**
**Error:** `invalid input syntax for type uuid: "2"`

**Cause:** The `destination_id` field was defined as `UUID` with a foreign key constraint to `destinations(id)`, but the frontend was passing string IDs like "2".

**Fix:** Changed the schema:
- `destination_id` from `UUID REFERENCES destinations(id)` to `TEXT NOT NULL`
- Added `destination_name TEXT NOT NULL` field
- Removed the JOIN with destinations table in SQL functions
- Updated service to pass both `destinationId` and `destinationName`

## Files Modified

### 1. backend/community-schema.sql
- Changed `destination_id` to TEXT type
- Added `destination_name` field
- Fixed ambiguous column references with table aliases
- Removed JOIN with destinations table
- Updated function return type for `destination_id` from UUID to TEXT

### 2. src/services/community.service.ts
- Updated `createPost()` signature to accept `destinationName` parameter
- Updated `getDestinationList()` to query `destination_name` directly instead of JOIN

### 3. src/screens/community/CommunityScreen.tsx
- Updated `handlePostFeedback()` to pass both destination ID and name
- Added validation for destination name

## Database Update Required

You need to re-run the community schema in your Supabase dashboard:

```bash
# Option 1: Via Supabase Dashboard
1. Go to Supabase Dashboard > SQL Editor
2. Copy contents of backend/community-schema.sql
3. Paste and execute

# Option 2: Use migration script
1. Run backend/community-migration.sql first (drops old tables)
2. Then run backend/community-schema.sql
```

⚠️ **Warning:** Running the migration will delete existing community posts data. Export any important data first!

## Testing

After updating the database:

1. **Test post creation:**
   - Navigate to Community tab
   - Click "Share Your Experience"
   - Select a destination (e.g., "Sigiriya")
   - Write content and rate it
   - Click Post
   - ✅ Should succeed without UUID error

2. **Test post listing:**
   - Community feed should load without ambiguous column error
   - Posts should display with destination names
   - Likes and replies should work

3. **Test filtering:**
   - Click destination filters
   - Posts should filter correctly
   - Search should work

## Benefits of Changes

1. **Flexibility:** No longer requires destinations to be pre-created in database
2. **Simplicity:** Denormalized structure is easier to query and maintain
3. **Performance:** Removed JOIN reduces query complexity
4. **Type Safety:** TEXT type accepts any string identifier

## Trade-offs

- **Data Duplication:** Destination name is stored in each post
- **Consistency:** No foreign key enforcement for destination_id
- **Updates:** Changing destination name requires updating all posts

## Future Improvements

Consider:
- Adding a background job to sync destination names
- Implementing a destination lookup service
- Adding validation for destination_id format
- Creating indexes on destination_id for better query performance
