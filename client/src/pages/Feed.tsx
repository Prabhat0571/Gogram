import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Post } from '../types';
import { useAuth } from '../hooks/useAuth';
import api from '../utils/api';
import { FiEdit2, FiTrash2, FiMoreVertical } from 'react-icons/fi';
import { Sidebar } from '../components/Sidebar';
import { NewsFeed } from '../components/NewsFeed';

export const Feed = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [content, setContent] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadedPostIds = useRef<Set<string>>(new Set());
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    console.log('Feed mounted, checking auth...');
    console.log('Token:', localStorage.getItem('token'));
    console.log('User from auth:', user);
    
    if (user) {
      console.log('User is authenticated, loading posts...');
      loadPosts();
    } else {
      console.log('User is not authenticated, redirecting to login...');
      // You might want to add a redirect to login here
      // navigate('/login');
    }
    
    return () => {
      isMounted.current = false;
    };
  }, [user]);

  const loadPosts = async () => {
    try {
      console.log('Loading posts...');
      const token = localStorage.getItem('token');
      console.log('Using token:', token);
      
      const response = await api.get(`/posts?limit=10&offset=${offset}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('Posts response:', response.data);
      
      if (!isMounted.current) return;
      
      if (response.data.length === 0) {
        console.log('No more posts to load');
        setHasMore(false);
      } else {
        // Filter out any posts we've already loaded
        const newPosts = response.data.filter(
          (post: Post) => !loadedPostIds.current.has(post.id)
        );
        
        console.log('New posts:', newPosts);
        
        // Add new post IDs to our set
        newPosts.forEach((post: Post) => loadedPostIds.current.add(post.id));
        
        setPosts((prev) => [...prev, ...newPosts]);
        setOffset((prev) => prev + 10);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
      console.error('Failed to load posts:', error);
    }
  };

  const createPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('content', content);
      if (image) {
        formData.append('image', image);
      }

      const response = await api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setPosts([response.data, ...posts]);
      setContent('');
      setImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (error) {
      console.error('Failed to create post:', error);
    } finally {
      setLoading(false);
    }
  };

  const likePost = async (postId: string) => {
    try {
      const response = await api.post(`/posts/${postId}/like`);
      setPosts(
        posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                likes: response.data.liked
                  ? [...p.likes, user!.id]
                  : p.likes.filter((id) => id !== user!.id),
              }
            : p
        )
      );
    } catch (error) {
      console.error('Failed to like post:', error);
    }
  };

  const addComment = async (postId: string, commentContent: string) => {
    try {
      const response = await api.post(`/posts/${postId}/comment`, {
        content: commentContent,
      });
      setPosts(
        posts.map((p) =>
          p.id === postId ? { ...p, comments: [...p.comments, response.data] } : p
        )
      );
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
  };

  const deletePost = async (postId: string) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    
    try {
      await api.delete(`/posts/${postId}`);
      setPosts(posts.filter((post) => post.id !== postId));
    } catch (error) {
      console.error('Failed to delete post:', error);
    }
  };

  const updatePost = async (postId: string, updatedContent: string) => {
    try {
      await api.put(`/posts/${postId}`, {
        content: updatedContent,
      });
      setPosts(
        posts.map((post) =>
          post.id === postId ? { ...post, content: updatedContent } : post
        )
      );
      return true;
    } catch (error) {
      console.error('Failed to update post:', error);
      return false;
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-300">
      <div className="max-w-[2000px] mx-auto flex w-full">
        <Sidebar />
        <div className="flex-1 border-x border-gray-200 dark:border-gray-800 min-h-screen p-6 max-w-4xl mx-auto w-full bg-white dark:bg-black transition-colors duration-300">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg dark:shadow-xl p-6 md:p-8 mb-8 border border-gray-200 dark:border-gray-800 transition-colors duration-300"
          >
            <form onSubmit={createPost} className="space-y-4">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What's on your mind?"
                className="w-full px-5 py-4 rounded-xl border border-gray-700 bg-gray-800 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-base placeholder-gray-500"
                rows={3}
              />
              <div className="flex items-center justify-between">
                <label className="cursor-pointer text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300">
                  📷 {image ? image.name : 'Add Photo'}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImage(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
                <motion.button
                  type="submit"
                  disabled={loading || !content.trim()}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-6 py-2 bg-gradient-to-r from-primary-600 to-purple-600 text-white rounded-lg font-semibold shadow-md hover:shadow-lg disabled:opacity-50 transition-all"
                >
                  {loading ? 'Posting...' : 'Post'}
                </motion.button>
              </div>
            </form>
          </motion.div>

          <AnimatePresence>
            {posts.map((post, index) => (
              <PostCard
                key={post.id}
                post={post}
                index={index}
                currentUserId={user?.id || ''}
                onLike={() => likePost(post.id)}
                onComment={(content) => addComment(post.id, content)}
                onDelete={() => deletePost(post.id)}
                onUpdate={async (content) => await updatePost(post.id, content)}
              />
            ))}
          </AnimatePresence>

          {hasMore && (
            <motion.button
              onClick={loadPosts}
              whileHover={{ scale: 1.05 }}
              className="w-full py-3 bg-white dark:bg-dark-800 text-gray-700 dark:text-gray-300 rounded-lg font-medium shadow-md hover:shadow-lg transition-all mt-8"
            >
              Load More
            </motion.button>
          )}
        </div>
        <NewsFeed />
      </div>
    </div>
  );
};

const PostCard = ({
  post,
  index,
  currentUserId,
  onLike,
  onComment,
  onDelete,
  onUpdate,
}: {
  post: Post;
  index: number;
  currentUserId: string;
  onLike: () => void;
  onComment: (content: string) => void;
  onDelete: () => void;
  onUpdate: (content: string) => Promise<boolean>;
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(post.content);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isPostOwner = post.user_id === currentUserId;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleUpdate = async () => {
    if (editedContent.trim()) {
      const success = await onUpdate(editedContent);
      if (success) {
        setIsEditing(false);
      }
    }
  };

  const handleEditClick = () => {
    setEditedContent(post.content);
    setIsEditing(true);
    setShowMenu(false);
  };
  const [showComments, setShowComments] = useState(false);
  const [commentContent, setCommentContent] = useState('');
  const isLiked = post.likes ? post.likes.includes(currentUserId) : false;

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (commentContent.trim()) {
      onComment(commentContent);
      setCommentContent('');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="bg-white dark:bg-dark-800 rounded-xl shadow-md overflow-visible mb-6 hover:shadow-lg transition-shadow duration-300 relative"
    >
      <div className="p-4 pb-0">
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center space-x-3">
            {post.avatar ? (
              <img
                src={post.avatar}
                alt={post.username}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white font-bold">
                {post.username[0].toUpperCase()}
              </div>
            )}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">{post.username}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {new Date(post.created_at).toLocaleString()}
              </p>
            </div>
          </div>
          
          {isPostOwner && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-dark-700 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                aria-label="Post options"
              >
                <FiMoreVertical />
              </button>
              
              {showMenu && (
                <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-dark-700 rounded-lg shadow-xl py-1 z-50 border border-gray-200 dark:border-dark-600">
                  <button
                    onClick={handleEditClick}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-dark-600 flex items-center space-x-2"
                  >
                    <FiEdit2 size={14} />
                    <span>Edit Post</span>
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete this post?')) {
                        onDelete();
                      }
                      setShowMenu(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-dark-600 flex items-center space-x-2"
                  >
                    <FiTrash2 size={14} />
                    <span>Delete Post</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className="mt-3 mb-4">
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                className="w-full p-2 rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent min-h-[100px]"
                rows={3}
              />
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 text-sm rounded-lg bg-gray-200 dark:bg-dark-600 text-gray-700 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-dark-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdate}
                  className="px-3 py-1.5 text-sm rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors flex items-center space-x-1"
                >
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          ) : (
            <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words">
              {post.content}
            </p>
          )}
        </div>
      </div>

      {post.image_url && (
        <div className="w-full overflow-hidden">
          <img
            src={post.image_url}
            alt="Post content"
            className="w-full h-auto max-h-[500px] object-contain bg-gray-100 dark:bg-dark-700"
          />
        </div>
      )}

      <div className="px-4 py-2 border-t border-gray-200 dark:border-dark-700">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
            <span>{post.likes.length} likes</span>
            <span>•</span>
            <button 
              onClick={() => setShowComments(!showComments)}
              className="hover:underline"
            >
              {post.comments.length} comments
            </button>
          </div>
          <div className="flex space-x-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onLike}
              className={`flex items-center space-x-1 text-sm ${isLiked ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'}`}
            >
              <span className="text-lg">{isLiked ? '❤️' : '🤍'}</span>
              <span>Like</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowComments(!showComments)}
              className="flex items-center space-x-1 text-sm text-gray-500 dark:text-gray-400"
            >
              <span className="text-lg">💬</span>
              <span>Comment</span>
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {showComments && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="space-y-3 overflow-hidden px-4 pb-4"
            >
              {post.comments && post.comments.map((comment) => (
                <div
                  key={comment.id}
                  className="bg-gray-50 dark:bg-dark-700 rounded-lg p-3"
                >
                  <div className="flex items-center gap-2 mb-1">
                    {comment.avatar ? (
                      <img
                        src={comment.avatar}
                        alt={comment.username}
                        className="w-6 h-6 rounded-full"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                        {comment.username[0].toUpperCase()}
                      </div>
                    )}
                    <span className="font-semibold text-sm text-gray-900 dark:text-white">
                      {comment.username}
                    </span>
                  </div>
                  <p className="text-gray-700 dark:text-gray-300 text-sm ml-8">
                    {comment.content}
                  </p>
                </div>
              ))}

              <form onSubmit={handleComment} className="flex gap-2 mt-3">
                <input
                  type="text"
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors"
                >
                  Post
                </motion.button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
