# ChatApp - Real-time Chat & Social Media Platform

## Overview
A modern, interactive chat and social media application featuring real-time messaging and Instagram-style posts. Built with Golang/Gin backend and React/TypeScript frontend with beautiful animations and dark mode support.

## Tech Stack

### Backend
- **Golang** with Gin framework for fast HTTP routing
- **gorilla/websocket** for real-time bidirectional communication
- **JWT** for secure authentication
- **bcrypt** for password hashing
- In-memory storage with sync.RWMutex for thread-safe operations

### Frontend
- **React** with TypeScript for type safety
- **Tailwind CSS** for modern, responsive styling
- **Framer Motion** for smooth animations
- **React Router** for navigation
- **Axios** for API calls
- WebSocket client for real-time chat

## Features

### Authentication
- User registration with email and password
- Secure login with JWT tokens
- Password hashing with bcrypt
- Protected routes and API endpoints

### Chat System
- Real-time messaging with WebSocket connections
- Typing indicators showing when users are typing
- Online status indicators
- Message read receipts
- Multiple chat support
- Create new chats with any user

### Social Posts (Instagram-style)
- Create posts with text and images
- Like and unlike posts
- Comment on posts
- Infinite scroll for feed
- User profiles with avatars
- Post timestamps

### UI/UX
- Dark mode with smooth theme transitions
- Beautiful gradient color scheme (blues and purples)
- Smooth animations (fade-ins, slide-ups, hover effects)
- Responsive design for all screen sizes
- Clean, minimalist interface
- Human-centered design

## Project Structure

```
.
├── main.go              # Main server entry point
├── auth.go              # Authentication handlers
├── users.go             # User management
├── posts.go             # Post CRUD operations
├── chats.go             # Chat management
├── websocket.go         # WebSocket handler for real-time chat
├── models.go            # Data models and in-memory store
├── go.mod               # Go dependencies
└── client/              # React frontend
    ├── src/
    │   ├── components/  # Reusable UI components
    │   ├── pages/       # Page components
    │   ├── hooks/       # Custom React hooks
    │   ├── utils/       # Utility functions
    │   └── types/       # TypeScript type definitions
    └── package.json     # Node dependencies
```

## API Endpoints

### Authentication
- POST `/api/auth/register` - Register new user
- POST `/api/auth/login` - Login user
- GET `/api/auth/me` - Get current user (protected)

### Users
- GET `/api/users/:id` - Get user profile
- PUT `/api/users/:id` - Update user profile
- POST `/api/users/:id/avatar` - Upload avatar

### Posts
- GET `/api/posts` - Get posts feed (with pagination)
- POST `/api/posts` - Create new post (with image upload)
- GET `/api/posts/:id` - Get single post
- POST `/api/posts/:id/like` - Like/unlike post
- POST `/api/posts/:id/comment` - Add comment
- DELETE `/api/posts/:id` - Delete post

### Chats
- GET `/api/chats` - Get user's chats
- POST `/api/chats` - Create new chat
- GET `/api/chats/:id/messages` - Get chat messages

### WebSocket
- GET `/api/ws?token=<jwt>` - WebSocket connection for real-time chat

## Environment Variables
- `SESSION_SECRET` - Secret key for JWT signing (defaults to development key)
- `PORT` - Server port (defaults to 8080 for backend, 5000 for frontend)

## Development Notes
- Backend runs on port 8080
- Frontend development server runs on port 5000
- Frontend proxies API requests to backend
- WebSocket connections use same domain
- CORS enabled for development
- Dark mode preference saved in localStorage

## Recent Changes
- Initial project setup with Golang backend and React frontend
- Implemented JWT-based authentication system with mandatory SESSION_SECRET
- Created WebSocket handler for real-time chat
- Built REST API for posts and user management
- Added GET /api/users endpoint for chat user discovery
- Designed UI with dark mode and animations
- Configured Vite with proxy for API requests
- Fixed critical security issue: JWT signing now requires SESSION_SECRET environment variable
- Fixed chat user discovery to work with all registered users

## User Preferences
- Clean, modern design with smooth animations
- Dark mode by default
- Cool color scheme (blues and purples)
- Simple, human-centered interface
