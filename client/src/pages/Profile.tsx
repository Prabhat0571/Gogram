import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { FiCamera, FiSave, FiEdit2, FiX, FiLogOut } from 'react-icons/fi';
import api from '../utils/api';
import axios, { AxiosError } from 'axios';
import { motion } from 'framer-motion';

interface UserProfile {
  _id: string;
  username: string;
  email: string;
  avatar?: string;
  bio?: string;
  createdAt: string;
}

export const Profile = () => {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isCurrentUser = currentUser?.username === username;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        console.log('Fetching profile for username:', username);
        setIsLoading(true);
        
        const currentUserResponse = await api.get('/auth/me');
        const currentUserId = currentUserResponse.data.id;
        
        const response = await api.get(`/users/${currentUserId}`);
        console.log('Profile data received:', response.data);
        
        const profileData = {
          _id: response.data.id,
          username: response.data.username,
          email: response.data.email,
          bio: response.data.bio || '',
          avatar: response.data.avatar || '',
          createdAt: new Date().toISOString()
        };
        
        setProfile(profileData);
        setBio(profileData.bio);
      } catch (err) {
        console.error('Error fetching profile:', err);
        if (axios.isAxiosError(err)) {
          console.error('Response data:', err.response?.data);
          setError(err.response?.data?.error || 'Failed to load profile. Please try again later.');
        } else {
          console.error('Unexpected error:', err);
          setError('An unexpected error occurred. Please try again.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    if (username) {
      fetchProfile();
    }
  }, [username]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Failed to log out', err);
      setError('Failed to log out. Please try again.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsSubmitting(true);

    try {
      if (!profile) {
        throw new Error('Profile not found');
      }

      // Handle avatar upload if there's a new avatar
      if (avatarFile) {
        const avatarFormData = new FormData();
        avatarFormData.append('avatar', avatarFile);
        
        try {
          const avatarResponse = await api.post(`/users/${profile._id}/avatar`, avatarFormData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          setProfile(prev => prev ? { ...prev, ...avatarResponse.data } : null);
        } catch (err) {
          console.error('Error uploading avatar:', err);
          throw new Error('Failed to update avatar. Please try again.');
        }
      }

      // Update bio if it has changed
      if (bio !== profile?.bio) {
        try {
          const bioResponse = await api.put(`/users/${profile._id}`, { bio });
          setProfile(prev => prev ? { ...prev, ...bioResponse.data } : null);
        } catch (err) {
          console.error('Error updating bio:', err);
          throw new Error('Failed to update bio. Please try again.');
        }
      }

      setSuccess('Profile updated successfully!');
      setIsEditing(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.error || 'Failed to update profile');
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-dark-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-xl font-semibold">Profile not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black py-10 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white dark:bg-gray-900/80 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800/50 shadow-lg dark:shadow-2xl w-full"
        >
          {/* Profile Header */}
          <div className="relative h-48 bg-gradient-to-r from-blue-600 to-purple-600 w-full">
            <div className="absolute -bottom-16 left-8">
              <motion.div 
                className="relative group"
                whileHover={{ scale: 1.03 }}
                transition={{ type: 'spring', stiffness: 400, damping: 10 }}
              >
                <div className="w-32 h-32 rounded-full border-4 border-white/30 bg-white dark:bg-gray-800 overflow-hidden shadow-2xl">
                  {avatarPreview || profile.avatar ? (
                    <motion.img 
                      src={avatarPreview || profile.avatar} 
                      alt={profile.username}
                      className="w-full h-full object-cover"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600">
                      {profile.username[0].toUpperCase()}
                    </div>
                  )}
                  {isCurrentUser && isEditing && (
                    <motion.label 
                      className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer"
                      whileHover={{ scale: 1.02 }}
                    >
                      <FiCamera className="w-8 h-8 text-white" />
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleAvatarChange}
                      />
                    </motion.label>
                  )}
                </div>
              </motion.div>
            </div>

            {/* Edit Buttons */}
            {isCurrentUser && (
              <div className="absolute bottom-4 right-4">
                {isEditing ? (
                  <div className="flex space-x-2">
                    <motion.button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        setAvatarFile(null);
                        setAvatarPreview('');
                        setBio(profile.bio || '');
                      }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-3 py-1.5 text-sm bg-gray-800/80 hover:bg-gray-700/80 text-gray-300 rounded-lg backdrop-blur-sm transition-all flex items-center"
                    >
                      <FiX className="mr-1" /> Cancel
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-3 py-1.5 text-sm bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:opacity-90 transition-all flex items-center disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-1.5 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Saving...
                        </>
                      ) : (
                        <>
                          <FiSave className="mr-1.5" />
                          Save
                        </>
                      )}
                    </motion.button>
                  </div>
                ) : (
                  <motion.button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-3 py-1.5 text-sm bg-gray-800/80 hover:bg-gray-700/80 text-white rounded-lg backdrop-blur-sm transition-all flex items-center"
                  >
                    <FiEdit2 className="mr-1.5" />
                    Edit
                  </motion.button>
                )}
              </div>
            )}
          </div>

          {/* Profile Content */}
          <div className="pt-20 px-8 pb-8 relative">
            {/* Logout Button */}
            {isCurrentUser && (
              <motion.button
                onClick={handleLogout}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="absolute top-6 right-6 text-gray-400 hover:text-red-500 transition-colors p-2"
                title="Logout"
              >
                <FiLogOut className="w-6 h-6" />
              </motion.button>
            )}
            
            <div className="flex flex-col md:flex-row gap-8">
              {/* Left Column - Profile Info */}
              <div className="md:w-1/3 space-y-6">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 100 }}
                  className="text-center md:text-left"
                >
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{profile.username}</h1>
                  <p className="text-gray-500 dark:text-gray-400 mt-2">@{profile.username}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Joined {new Date(profile.createdAt).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </motion.div>

                {/* Bio Section */}
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">About</h3>
                  {isEditing ? (
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={4}
                      placeholder="Tell us about yourself..."
                    />
                  ) : (
                    <p className="text-gray-700 dark:text-gray-300">
                      {profile.bio || 'No bio yet.'}
                    </p>
                  )}
                </div>
              </div>

              {/* Right Column - Additional Info */}
              <div className="md:w-2/3 space-y-6">
                {/* Stats */}
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Stats</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">0</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Posts</p>
                    </div>
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">0</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Following</p>
                    </div>
                    <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">0</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Followers</p>
                    </div>
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Activity</h3>
                  <div className="space-y-4">
                    <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                      No recent activity to show
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bio Section */}
            <motion.div 
              className="mb-8"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 100 }}
            >
              <h2 className="text-lg font-medium text-gray-300 mb-2">About</h2>
              {isEditing ? (
                <div>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us about yourself..."
                    className="w-full h-24 p-3 text-sm border border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-transparent bg-gray-800/50 text-white placeholder-gray-500 transition-all"
                    maxLength={200}
                  />
                  <p className="text-xs text-gray-500 mt-1 text-right">
                    {bio.length}/200
                  </p>
                </div>
              ) : (
                <p className="text-gray-400 text-sm leading-relaxed">
                  {profile.bio || 'No bio provided.'}
                </p>
              )}
            </motion.div>

            {/* Stats */}
            <motion.div 
              className="grid grid-cols-4 gap-2 mb-6"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, type: 'spring', stiffness: 100 }}
            >
              {[
                { label: 'Posts', value: '0' },
                { label: 'Following', value: '0' },
                { label: 'Followers', value: '0' },
                { label: 'Likes', value: '0' }
              ].map((stat, index) => (
                <motion.div 
                  key={stat.label}
                  className="bg-gray-800/50 p-3 rounded-lg text-center hover:bg-gray-700/50 transition-colors"
                  whileHover={{ y: -2, transition: { duration: 0.2 } }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + (index * 0.1) }}
                >
                  <p className="text-lg font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-400">{stat.label}</p>
                </motion.div>
              ))}
            </motion.div>

            {/* Contact Info */}
            <motion.div 
              className="bg-gray-800/30 p-4 rounded-lg mb-6"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, type: 'spring', stiffness: 100 }}
              whileHover={{ y: -2, transition: { duration: 0.2 } }}
            >
              <h3 className="text-sm font-medium text-gray-300 mb-3">Contact Information</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <p className="text-xs text-gray-400">Email</p>
                  <p className="text-gray-200">{profile.email}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Username</p>
                  <p className="text-gray-200">@{profile.username}</p>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Status Messages */}
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 w-full max-w-xs px-4">
          {error && (
            <motion.div 
              className="p-3 bg-red-900/80 backdrop-blur-md text-red-100 text-sm rounded-lg shadow-xl border border-red-800/50"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            >
              {error}
            </motion.div>
          )}
          {success && (
            <motion.div 
              className="p-3 bg-green-900/80 backdrop-blur-md text-green-100 text-sm rounded-lg shadow-xl border border-green-800/50"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            >
              {success}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
