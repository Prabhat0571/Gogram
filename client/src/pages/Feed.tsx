import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Post } from '../types';
import { useAuth } from '../hooks/useAuth';
import api from '../utils/api';

export const Feed = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [content, setContent] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    try {
      const response = await api.get(`/posts?limit=10&offset=${offset}`);
      if (response.data.length === 0) {
        setHasMore(false);
      } else {
        setPosts((prev) => [...prev, ...response.data]);
        setOffset((prev) => prev + 10);
      }
    } catch (error) {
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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-900 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-dark-800 rounded-2xl shadow-lg p-6 mb-8"
        >
          <form onSubmit={createPost} className="space-y-4">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your mind?"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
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
    </div>
  );
};

const PostCard = ({
  post,
  index,
  currentUserId,
  onLike,
  onComment,
}: {
  post: Post;
  index: number;
  currentUserId: string;
  onLike: () => void;
  onComment: (content: string) => void;
}) => {
  const [showComments, setShowComments] = useState(false);
  const [commentContent, setCommentContent] = useState('');
  const isLiked = post.likes.includes(currentUserId);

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
      className="bg-white dark:bg-dark-800 rounded-2xl shadow-lg p-6 mb-6"
    >
      <div className="flex items-center gap-3 mb-4">
        {post.avatar ? (
          <img
            src={post.avatar}
            alt={post.username}
            className="w-12 h-12 rounded-full border-2 border-primary-500"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
            {post.username[0].toUpperCase()}
          </div>
        )}
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {post.username}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {new Date(post.created_at).toLocaleDateString()}
          </p>
        </div>
      </div>

      <p className="text-gray-800 dark:text-gray-200 mb-4">{post.content}</p>

      {post.image_url && (
        <motion.img
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          src={post.image_url}
          alt="Post"
          className="w-full rounded-xl mb-4 max-h-96 object-cover"
        />
      )}

      <div className="flex items-center gap-6 mb-4 pt-4 border-t border-gray-200 dark:border-dark-700">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={onLike}
          className={`flex items-center gap-2 ${
            isLiked ? 'text-red-500' : 'text-gray-600 dark:text-gray-400'
          }`}
        >
          <span className="text-xl">{isLiked ? '❤️' : '🤍'}</span>
          <span className="font-medium">{post.likes.length}</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-2 text-gray-600 dark:text-gray-400"
        >
          <span className="text-xl">💬</span>
          <span className="font-medium">{post.comments.length}</span>
        </motion.button>
      </div>

      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="space-y-3 overflow-hidden"
          >
            {post.comments.map((comment) => (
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
    </motion.div>
  );
};
