package main

import (
	"sync"
	"time"
)

type User struct {
	ID        string    `json:"id"`
	Username  string    `json:"username"`
	Email     string    `json:"email"`
	Password  string    `json:"-"`
	Bio       string    `json:"bio"`
	Avatar    string    `json:"avatar"`
	CreatedAt time.Time `json:"created_at"`
	Online    bool      `json:"online"`
}

type Post struct {
	ID        string    `json:"id"`
	UserID    string    `json:"user_id"`
	Username  string    `json:"username"`
	Avatar    string    `json:"avatar"`
	Content   string    `json:"content"`
	ImageURL  string    `json:"image_url"`
	Likes     []string  `json:"likes"`
	Comments  []Comment `json:"comments"`
	CreatedAt time.Time `json:"created_at"`
}

type Comment struct {
	ID        string    `json:"id"`
	UserID    string    `json:"user_id"`
	Username  string    `json:"username"`
	Avatar    string    `json:"avatar"`
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"created_at"`
}

type Chat struct {
	ID           string    `json:"id"`
	Participants []string  `json:"participants"`
	LastMessage  string    `json:"last_message"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Message struct {
	ID        string    `json:"id"`
	ChatID    string    `json:"chat_id"`
	UserID    string    `json:"user_id"`
	Username  string    `json:"username"`
	Avatar    string    `json:"avatar"`
	Content   string    `json:"content"`
	Read      bool      `json:"read"`
	CreatedAt time.Time `json:"created_at"`
}

type Store struct {
	Users    map[string]*User
	Posts    []*Post
	Chats    map[string]*Chat
	Messages map[string][]*Message
	mu       sync.RWMutex
}

var store = &Store{
	Users:    make(map[string]*User),
	Posts:    make([]*Post, 0),
	Chats:    make(map[string]*Chat),
	Messages: make(map[string][]*Message),
}

func (s *Store) AddUser(user *User) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Users[user.ID] = user
}

func (s *Store) GetUser(id string) (*User, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	user, exists := s.Users[id]
	return user, exists
}

func (s *Store) GetUserByEmail(email string) (*User, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, user := range s.Users {
		if user.Email == email {
			return user, true
		}
	}
	return nil, false
}

func (s *Store) UpdateUser(user *User) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Users[user.ID] = user
}

func (s *Store) AddPost(post *Post) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Posts = append([]*Post{post}, s.Posts...)
}

func (s *Store) GetPosts(limit, offset int) []*Post {
	s.mu.RLock()
	defer s.mu.RUnlock()
	
	if offset >= len(s.Posts) {
		return []*Post{}
	}
	
	end := offset + limit
	if end > len(s.Posts) {
		end = len(s.Posts)
	}
	
	return s.Posts[offset:end]
}

func (s *Store) GetPost(id string) (*Post, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, post := range s.Posts {
		if post.ID == id {
			return post, true
		}
	}
	return nil, false
}

func (s *Store) DeletePost(id string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, post := range s.Posts {
		if post.ID == id {
			s.Posts = append(s.Posts[:i], s.Posts[i+1:]...)
			return true
		}
	}
	return false
}

func (s *Store) AddChat(chat *Chat) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Chats[chat.ID] = chat
	s.Messages[chat.ID] = make([]*Message, 0)
}

func (s *Store) GetChat(id string) (*Chat, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	chat, exists := s.Chats[id]
	return chat, exists
}

func (s *Store) GetUserChats(userID string) []*Chat {
	s.mu.RLock()
	defer s.mu.RUnlock()
	
	chats := make([]*Chat, 0)
	for _, chat := range s.Chats {
		for _, participant := range chat.Participants {
			if participant == userID {
				chats = append(chats, chat)
				break
			}
		}
	}
	return chats
}

func (s *Store) AddMessage(message *Message) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Messages[message.ChatID] = append(s.Messages[message.ChatID], message)
	if chat, exists := s.Chats[message.ChatID]; exists {
		chat.LastMessage = message.Content
		chat.UpdatedAt = message.CreatedAt
	}
}

func (s *Store) GetMessages(chatID string) []*Message {
	s.mu.RLock()
	defer s.mu.RUnlock()
	messages, exists := s.Messages[chatID]
	if !exists {
		return []*Message{}
	}
	return messages
}
