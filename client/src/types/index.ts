export interface User {
  id: string;
  username: string;
  email: string;
  bio: string;
  avatar: string;
  online?: boolean;
}

export interface Post {
  id: string;
  user_id: string;
  username: string;
  avatar: string;
  content: string;
  image_url: string;
  likes: string[];
  comments: Comment[];
  created_at: string;
}

export interface Comment {
  id: string;
  user_id: string;
  username: string;
  avatar: string;
  content: string;
  created_at: string;
}

export interface Chat {
  id: string;
  participants: string[];
  last_message: string;
  updated_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  user_id: string;
  username: string;
  avatar: string;
  content: string;
  read: boolean;
  created_at: string;
}

export interface WSMessage {
  type: string;
  chat_id?: string;
  content?: string;
  message?: Message;
  user_id?: string;
  username?: string;
  typing?: boolean;
  timestamp?: string;
}
