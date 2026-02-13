import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ThumbsUp, MessageSquare, Send, Star, MapPin } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { BottomNav } from '@/components/layout/BottomNav';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Avatar } from '@/components/common/Avatar';
import { cn } from '@/lib/utils';
import { communityService, CommunityPost, PostReply } from '@/services/community.service';
import { tripService } from '@/services/trip.service';
import { formatDistanceToNow } from 'date-fns';

// Component to load and display replies
const RepliesSection: React.FC<{ postId: string; onLikeReply: (replyId: string) => Promise<void> }> = ({ postId, onLikeReply }) => {
  const [replies, setReplies] = useState<PostReply[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReplies();
  }, [postId]);

  const loadReplies = async () => {
    try {
      setLoading(true);
      const data = await communityService.getPostReplies(postId);
      setReplies(data);
    } catch (error) {
      console.error('Error loading replies:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mt-3 pt-3 border-t border-border">
        <p className="text-sm text-muted-foreground">Loading replies...</p>
      </div>
    );
  }

  if (replies.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-border space-y-3">
      {replies.map(reply => (
        <div key={reply.id} className="flex gap-2 animate-fade-in">
          <Avatar src={reply.userAvatar} alt={reply.userName} size="sm" />
          <div className="flex-1">
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="font-semibold text-sm text-foreground mb-1">
                {reply.userName}
              </p>
              <p className="text-sm text-foreground">{reply.content}</p>
            </div>
            <div className="flex items-center gap-3 mt-1 ml-1">
              <button
                onClick={() => onLikeReply(reply.id)}
                className={cn(
                  "flex items-center gap-1 text-xs transition-colors",
                  reply.isLiked
                    ? "text-primary"
                    : "text-muted-foreground hover:text-primary"
                )}
              >
                <ThumbsUp className={cn("h-3 w-3", reply.isLiked && "fill-current")} />
                <span>{reply.likesCount}</span>
              </button>
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(reply.timestamp, { addSuffix: true })}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const CommunityScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<CommunityPost[]>([]);
  const [selectedDestination, setSelectedDestination] = useState<string>('all');
  const [newFeedbackDestination, setNewFeedbackDestination] = useState('');
  const [newFeedbackDestinationId, setNewFeedbackDestinationId] = useState('');
  const [newFeedbackContent, setNewFeedbackContent] = useState('');
  const [newFeedbackRating, setNewFeedbackRating] = useState<number>(5);
  const [showNewPost, setShowNewPost] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());
  const [destinationSuggestions, setDestinationSuggestions] = useState<Array<{ id: string; name: string }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [destinations, setDestinations] = useState<Array<{ id: string; name: string; feedbackCount: number }>>([]);

  useEffect(() => {
    loadFeedback();
    loadDestinations();

    // Subscribe to new posts
    const unsubscribe = communityService.subscribeToNewPosts(() => {
      loadFeedback();
    });

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let filtered = posts;

    if (selectedDestination !== 'all') {
      filtered = filtered.filter(fb => fb.destinationId === selectedDestination);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(fb =>
        fb.destinationName.toLowerCase().includes(query) ||
        fb.content.toLowerCase().includes(query) ||
        fb.userName.toLowerCase().includes(query)
      );
    }

    setFilteredPosts(filtered);
  }, [searchQuery, selectedDestination, posts]);

  const loadFeedback = async () => {
    try {
      setLoading(true);
      const allPosts = await communityService.getAllPosts();
      setPosts(allPosts);
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDestinations = async () => {
    try {
      const dests = await communityService.getDestinationList();
      setDestinations(dests);
    } catch (error) {
      console.error('Error loading destinations:', error);
    }
  };

  const handleDestinationInput = async (value: string) => {
    setNewFeedbackDestination(value);
    
    if (value.trim()) {
      const destinations = await tripService.getDestinations();
      const suggestions = destinations
        .filter(d => d.name.toLowerCase().includes(value.toLowerCase()))
        .map(d => ({ id: d.id, name: d.name }))
        .slice(0, 5);
      setDestinationSuggestions(suggestions);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSelectDestination = (id: string, name: string) => {
    setNewFeedbackDestination(name);
    setNewFeedbackDestinationId(id);
    setShowSuggestions(false);
  };

  const handlePostFeedback = async () => {
    if (!newFeedbackContent.trim() || !newFeedbackDestinationId.trim() || !newFeedbackDestination.trim()) return;

    try {
      await communityService.createPost(
        newFeedbackDestinationId,
        newFeedbackDestination,
        newFeedbackContent,
        newFeedbackRating
      );

      setNewFeedbackContent('');
      setNewFeedbackDestination('');
      setNewFeedbackDestinationId('');
      setNewFeedbackRating(5);
      setShowNewPost(false);
      setShowSuggestions(false);
      await loadFeedback();
      await loadDestinations();
    } catch (error) {
      console.error('Error posting feedback:', error);
    }
  };

  const handleReply = async (postId: string) => {
    if (!replyContent.trim()) return;

    try {
      await communityService.addReply(postId, replyContent);
      setReplyContent('');
      setReplyingTo(null);
      
      // Reload to get the actual reply with correct timestamp
      await loadFeedback();
    } catch (error) {
      console.error('Error adding reply:', error);
    }
  };

  const handleLike = async (postId: string) => {
    try {
      // Get current post state
      const currentPost = posts.find(p => p.id === postId);
      if (!currentPost) return;

      // Optimistically update the UI
      setPosts(prevPosts => 
        prevPosts.map(post => {
          if (post.id === postId) {
            return {
              ...post,
              isLiked: !post.isLiked,
              likesCount: post.isLiked ? Math.max(0, post.likesCount - 1) : post.likesCount + 1
            };
          }
          return post;
        })
      );

      // Update the server (no reload - trust optimistic update)
      await communityService.toggleLike(postId);
    } catch (error) {
      console.error('Error toggling like:', error);
      // Revert on error
      setPosts(prevPosts => 
        prevPosts.map(post => {
          if (post.id === postId) {
            return {
              ...post,
              isLiked: currentPost.isLiked,
              likesCount: currentPost.likesCount
            };
          }
          return post;
        })
      );
    }
  };

  const handleLikeReply = async (replyId: string) => {
    try {
      await communityService.toggleReplyLike(replyId);
      // Immediately reload to get accurate counts
      await loadFeedback();
    } catch (error) {
      console.error('Error toggling reply like:', error);
      await loadFeedback();
    }
  };

  const toggleExpanded = (postId: string) => {
    setExpandedPosts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header title="Community" showNotifications notificationCount={2} />
      
      <main className="pt-20 px-4 max-w-2xl mx-auto">
        {/* Search and Filter */}
        <div className="mb-4 space-y-3 animate-fade-in">
          <Input
            placeholder="Search destinations or feedback..."
            icon={Search}
            variant="filled"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button
              onClick={() => setSelectedDestination('all')}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
                selectedDestination === 'all'
                  ? "bg-gradient-sunset text-white"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
            >
              All Destinations
            </button>
            {destinations.map(dest => (
              <button
                key={dest.id}
                onClick={() => setSelectedDestination(dest.id)}
                className={cn(
                  "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
                  selectedDestination === dest.id
                    ? "bg-gradient-sunset text-white"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
              >
                {dest.name} ({dest.feedbackCount})
              </button>
            ))}
          </div>
        </div>

        {/* New Post Button */}
        <div className="mb-4 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <Button
            variant="sunset"
            className="w-full"
            onClick={() => setShowNewPost(!showNewPost)}
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            Share Your Experience
          </Button>
        </div>

        {/* New Post Form */}
        {showNewPost && (
          <Card variant="elevated" className="p-4 mb-4 animate-fade-in">
            <h3 className="font-display font-semibold text-foreground mb-3">
              Share Your Feedback
            </h3>
            
            <div className="space-y-3">
              <div className="relative">
                <Input
                  placeholder="Search destination..."
                  value={newFeedbackDestination}
                  onChange={(e) => handleDestinationInput(e.target.value)}
                  onFocus={() => newFeedbackDestination && setShowSuggestions(true)}
                  variant="filled"
                />
                
                {showSuggestions && destinationSuggestions.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {destinationSuggestions.map((dest) => (
                      <button
                        key={dest.id}
                        onClick={() => handleSelectDestination(dest.id, dest.name)}
                        className="w-full px-4 py-2 text-left hover:bg-muted transition-colors flex items-center gap-2"
                      >
                        <MapPin className="h-4 w-4 text-primary" />
                        <span className="text-foreground">{dest.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <textarea
                placeholder="Share your experience..."
                value={newFeedbackContent}
                onChange={(e) => setNewFeedbackContent(e.target.value)}
                className="w-full p-3 rounded-lg border border-border bg-muted/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                rows={4}
              />

              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Rating:</span>
                {[1, 2, 3, 4, 5].map(rating => (
                  <button
                    key={rating}
                    onClick={() => setNewFeedbackRating(rating)}
                    className="transition-transform hover:scale-110"
                  >
                    <Star
                      className={cn(
                        "h-6 w-6",
                        rating <= newFeedbackRating
                          ? "fill-sunset text-sunset"
                          : "text-muted-foreground"
                      )}
                    />
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowNewPost(false)} className="flex-1">
                  Cancel
                </Button>
                <Button variant="sunset" onClick={handlePostFeedback} className="flex-1">
                  <Send className="h-4 w-4 mr-2" />
                  Post
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Feedback Feed */}
        <div className="space-y-4">
          {loading ? (
            <Card variant="gradient" className="p-12 text-center animate-fade-in">
              <MessageSquare className="h-16 w-16 mx-auto text-muted-foreground mb-4 animate-pulse" />
              <p className="text-sm text-muted-foreground">
                Loading posts...
              </p>
            </Card>
          ) : filteredPosts.length === 0 ? (
            <Card variant="gradient" className="p-12 text-center animate-fade-in">
              <MessageSquare className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                No feedback yet
              </h3>
              <p className="text-sm text-muted-foreground">
                Be the first to share your experience!
              </p>
            </Card>
          ) : (
            filteredPosts.map((post, index) => {
              const isExpanded = expandedPosts.has(post.id);

              return (
                <Card
                  key={post.id}
                  variant="elevated"
                  className="p-4 animate-fade-in"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  {/* Header */}
                  <div className="flex items-start gap-3 mb-3">
                    <Avatar 
                      src={post.userAvatar} 
                      alt={post.userName} 
                      size="default"
                      onClick={() => navigate(`/profile/${post.userId}`)}
                      className="cursor-pointer hover:ring-2 hover:ring-primary transition-all"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span 
                          className="font-semibold text-foreground cursor-pointer hover:text-primary transition-colors"
                          onClick={() => navigate(`/profile/${post.userId}`)}
                        >
                          {post.userName}
                        </span>
                        {post.rating && (
                          <div className="flex items-center gap-1">
                            {Array.from({ length: post.rating }).map((_, i) => (
                              <Star key={i} className="h-3 w-3 fill-sunset text-sunset" />
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => navigate(`/destination/${post.destinationId}`)}
                        className="text-sm text-primary hover:underline"
                      >
                        {post.destinationName}
                      </button>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(post.timestamp, { addSuffix: true })}
                      </p>
                    </div>
                  </div>

                  {/* Content */}
                  <p className="text-foreground mb-3 leading-relaxed">
                    {post.content}
                  </p>

                  {/* Actions */}
                  <div className="flex items-center gap-4 mb-3">
                    <button
                      onClick={() => handleLike(post.id)}
                      className={cn(
                        "flex items-center gap-1 text-sm transition-colors",
                        post.isLiked ? "text-primary" : "text-muted-foreground hover:text-primary"
                      )}
                    >
                      <ThumbsUp className={cn("h-4 w-4", post.isLiked && "fill-current")} />
                      <span>{post.likesCount}</span>
                    </button>

                    <button
                      onClick={() => toggleExpanded(post.id)}
                      className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>{post.repliesCount}</span>
                    </button>

                    <button
                      onClick={() => setReplyingTo(post.id)}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                      Reply
                    </button>
                  </div>

                  {/* Reply Input */}
                  {replyingTo === post.id && (
                    <div className="mb-3 flex gap-2 animate-fade-in">
                      <Input
                        placeholder="Write a reply..."
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        variant="filled"
                        className="flex-1"
                      />
                      <Button
                        variant="sunset"
                        size="sm"
                        onClick={() => handleReply(post.id)}
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setReplyingTo(null);
                          setReplyContent('');
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}

                  {/* Replies - Load them when expanded */}
                  {isExpanded && (
                    <RepliesSection 
                      key={`${post.id}-${post.repliesCount}`} 
                      postId={post.id} 
                      onLikeReply={handleLikeReply} 
                    />
                  )}
                </Card>
              );
            })
          )}
        </div>
      </main>

      <BottomNav />
    </div>
  );
};
