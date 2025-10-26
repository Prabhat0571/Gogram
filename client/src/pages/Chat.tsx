import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Chat as ChatType, Message, User } from '../types';
import { useAuth } from '../hooks/useAuth';
import { wsService } from '../utils/websocket';
import api from '../utils/api';

export const Chat = () => {
  const [chats, setChats] = useState<ChatType[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatType | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageContent, setMessageContent] = useState('');
  const [typing, setTyping] = useState<{ [key: string]: boolean }>({});
  const [users, setUsers] = useState<User[]>([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      wsService.connect(token);

      wsService.on('message', (data) => {
        if (data.message) {
          setMessages((prev) => [...prev, data.message!]);
        }
      });

      wsService.on('typing', (data) => {
        if (data.chat_id && data.user_id !== user?.id) {
          setTyping((prev) => ({
            ...prev,
            [data.chat_id!]: data.typing || false,
          }));
        }
      });
    }

    loadChats();
    loadUsers();

    return () => {
      wsService.disconnect();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadChats = async () => {
    try {
      const response = await api.get('/chats');
      setChats(response.data || []);
    } catch (error) {
      console.error('Failed to load chats:', error);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await api.get('/posts?limit=100&offset=0');
      const uniqueUsers = new Map<string, User>();
      response.data.forEach((post: any) => {
        if (!uniqueUsers.has(post.user_id) && post.user_id !== user?.id) {
          uniqueUsers.set(post.user_id, {
            id: post.user_id,
            username: post.username,
            email: '',
            bio: '',
            avatar: post.avatar,
          });
        }
      });
      setUsers(Array.from(uniqueUsers.values()));
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  };

  const selectChat = async (chat: ChatType) => {
    setSelectedChat(chat);
    try {
      const response = await api.get(`/chats/${chat.id}/messages`);
      setMessages(response.data || []);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const createChat = async (participantId: string) => {
    try {
      const response = await api.post('/chats', {
        participant_id: participantId,
      });
      setChats([response.data, ...chats]);
      setSelectedChat(response.data);
      setShowNewChat(false);
      setMessages([]);
    } catch (error) {
      console.error('Failed to create chat:', error);
    }
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageContent.trim() || !selectedChat) return;

    wsService.send({
      type: 'message',
      chat_id: selectedChat.id,
      content: messageContent,
    });

    setMessageContent('');
  };

  const handleTyping = (isTyping: boolean) => {
    if (selectedChat) {
      wsService.send({
        type: 'typing',
        chat_id: selectedChat.id,
        typing: isTyping,
      });
    }
  };

  return (
    <div className="h-screen bg-gray-50 dark:bg-dark-900 flex">
      <div className="w-80 bg-white dark:bg-dark-800 border-r border-gray-200 dark:border-dark-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-dark-700">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowNewChat(!showNewChat)}
            className="w-full px-4 py-2 bg-gradient-to-r from-primary-600 to-purple-600 text-white rounded-lg font-semibold shadow-md"
          >
            + New Chat
          </motion.button>
        </div>

        <AnimatePresence>
          {showNewChat && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-b border-gray-200 dark:border-dark-700 overflow-hidden"
            >
              <div className="p-4 space-y-2 max-h-60 overflow-y-auto">
                {users.map((u) => (
                  <motion.div
                    key={u.id}
                    whileHover={{ scale: 1.02 }}
                    onClick={() => createChat(u.id)}
                    className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-dark-700"
                  >
                    {u.avatar ? (
                      <img
                        src={u.avatar}
                        alt={u.username}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white font-bold">
                        {u.username[0].toUpperCase()}
                      </div>
                    )}
                    <span className="font-medium text-gray-900 dark:text-white">
                      {u.username}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 overflow-y-auto">
          {chats.map((chat) => {
            const otherParticipant = chat.participants.find((p) => p !== user?.id);
            return (
              <motion.div
                key={chat.id}
                whileHover={{ scale: 1.02 }}
                onClick={() => selectChat(chat)}
                className={`p-4 border-b border-gray-200 dark:border-dark-700 cursor-pointer ${
                  selectedChat?.id === chat.id
                    ? 'bg-primary-100 dark:bg-dark-700'
                    : 'hover:bg-gray-50 dark:hover:bg-dark-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white font-bold">
                    {otherParticipant?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                      Chat {chat.id.slice(0, 8)}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                      {chat.last_message || 'No messages yet'}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {selectedChat ? (
          <>
            <div className="p-4 bg-white dark:bg-dark-800 border-b border-gray-200 dark:border-dark-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Chat {selectedChat.id.slice(0, 8)}
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <AnimatePresence>
                {messages.map((message, index) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`flex ${
                      message.user_id === user?.id ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                        message.user_id === user?.id
                          ? 'bg-gradient-to-r from-primary-600 to-purple-600 text-white'
                          : 'bg-gray-200 dark:bg-dark-700 text-gray-900 dark:text-white'
                      }`}
                    >
                      <p className="text-sm font-semibold mb-1">{message.username}</p>
                      <p>{message.content}</p>
                      <p className="text-xs mt-1 opacity-70">
                        {new Date(message.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              <div ref={messagesEndRef} />

              {typing[selectedChat.id] && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-gray-200 dark:bg-dark-700 px-4 py-2 rounded-2xl">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100" />
                      <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200" />
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            <form onSubmit={sendMessage} className="p-4 bg-white dark:bg-dark-800 border-t border-gray-200 dark:border-dark-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={messageContent}
                  onChange={(e) => {
                    setMessageContent(e.target.value);
                    handleTyping(e.target.value.length > 0);
                  }}
                  onBlur={() => handleTyping(false)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-3 rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-6 py-3 bg-gradient-to-r from-primary-600 to-purple-600 text-white rounded-lg font-semibold shadow-md hover:shadow-lg"
                >
                  Send
                </motion.button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <p className="text-2xl text-gray-400 dark:text-gray-600 mb-4">
                Select a chat to start messaging
              </p>
              <p className="text-gray-500 dark:text-gray-500">
                or create a new chat to get started
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
