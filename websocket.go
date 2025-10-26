package main

import (
        "encoding/json"
        "log"
        "net/http"
        "os"
        "sync"
        "time"

        "github.com/gin-gonic/gin"
        "github.com/golang-jwt/jwt/v5"
        "github.com/google/uuid"
        "github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
        ReadBufferSize:  1024,
        WriteBufferSize: 1024,
        CheckOrigin: func(r *http.Request) bool {
                return true
        },
}

type Client struct {
        hub      *Hub
        conn     *websocket.Conn
        send     chan []byte
        userID   string
        username string
}

type Hub struct {
        clients    map[*Client]bool
        broadcast  chan []byte
        register   chan *Client
        unregister chan *Client
        mu         sync.RWMutex
}

type WSMessage struct {
        Type      string      `json:"type"`
        ChatID    string      `json:"chat_id,omitempty"`
        Content   string      `json:"content,omitempty"`
        Message   *Message    `json:"message,omitempty"`
        UserID    string      `json:"user_id,omitempty"`
        Username  string      `json:"username,omitempty"`
        Typing    bool        `json:"typing,omitempty"`
        Timestamp time.Time   `json:"timestamp,omitempty"`
}

func NewHub() *Hub {
        return &Hub{
                broadcast:  make(chan []byte),
                register:   make(chan *Client),
                unregister: make(chan *Client),
                clients:    make(map[*Client]bool),
        }
}

func (h *Hub) Run() {
        for {
                select {
                case client := <-h.register:
                        h.mu.Lock()
                        h.clients[client] = true
                        h.mu.Unlock()

                        user, exists := store.GetUser(client.userID)
                        if exists {
                                user.Online = true
                                store.UpdateUser(user)
                        }

                        statusMsg, _ := json.Marshal(WSMessage{
                                Type:   "user_status",
                                UserID: client.userID,
                                Typing: true,
                        })
                        h.broadcastToAll(statusMsg)

                case client := <-h.unregister:
                        h.mu.Lock()
                        if _, ok := h.clients[client]; ok {
                                delete(h.clients, client)
                                close(client.send)
                        }
                        h.mu.Unlock()

                        user, exists := store.GetUser(client.userID)
                        if exists {
                                user.Online = false
                                store.UpdateUser(user)
                        }

                        statusMsg, _ := json.Marshal(WSMessage{
                                Type:   "user_status",
                                UserID: client.userID,
                                Typing: false,
                        })
                        h.broadcastToAll(statusMsg)

                case message := <-h.broadcast:
                        h.broadcastToAll(message)
                }
        }
}

func (h *Hub) broadcastToAll(message []byte) {
        h.mu.RLock()
        defer h.mu.RUnlock()
        
        for client := range h.clients {
                select {
                case client.send <- message:
                default:
                        close(client.send)
                        delete(h.clients, client)
                }
        }
}

func (c *Client) readPump() {
        defer func() {
                c.hub.unregister <- c
                c.conn.Close()
        }()

        c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
        c.conn.SetPongHandler(func(string) error {
                c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
                return nil
        })

        for {
                _, messageBytes, err := c.conn.ReadMessage()
                if err != nil {
                        if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
                                log.Printf("error: %v", err)
                        }
                        break
                }

                var wsMsg WSMessage
                if err := json.Unmarshal(messageBytes, &wsMsg); err != nil {
                        log.Printf("error unmarshaling message: %v", err)
                        continue
                }

                switch wsMsg.Type {
                case "message":
                        user, exists := store.GetUser(c.userID)
                        if !exists {
                                continue
                        }

                        message := &Message{
                                ID:        uuid.New().String(),
                                ChatID:    wsMsg.ChatID,
                                UserID:    c.userID,
                                Username:  user.Username,
                                Avatar:    user.Avatar,
                                Content:   wsMsg.Content,
                                Read:      false,
                                CreatedAt: time.Now(),
                        }

                        store.AddMessage(message)

                        response := WSMessage{
                                Type:    "message",
                                ChatID:  wsMsg.ChatID,
                                Message: message,
                        }

                        responseBytes, _ := json.Marshal(response)
                        c.hub.broadcast <- responseBytes

                case "typing":
                        response := WSMessage{
                                Type:     "typing",
                                ChatID:   wsMsg.ChatID,
                                UserID:   c.userID,
                                Username: c.username,
                                Typing:   wsMsg.Typing,
                        }

                        responseBytes, _ := json.Marshal(response)
                        c.hub.broadcast <- responseBytes
                }
        }
}

func (c *Client) writePump() {
        ticker := time.NewTicker(54 * time.Second)
        defer func() {
                ticker.Stop()
                c.conn.Close()
        }()

        for {
                select {
                case message, ok := <-c.send:
                        c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
                        if !ok {
                                c.conn.WriteMessage(websocket.CloseMessage, []byte{})
                                return
                        }

                        w, err := c.conn.NextWriter(websocket.TextMessage)
                        if err != nil {
                                return
                        }
                        w.Write(message)

                        n := len(c.send)
                        for i := 0; i < n; i++ {
                                w.Write([]byte{'\n'})
                                w.Write(<-c.send)
                        }

                        if err := w.Close(); err != nil {
                                return
                        }

                case <-ticker.C:
                        c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
                        if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
                                return
                        }
                }
        }
}

func ServeWs(hub *Hub, c *gin.Context) {
        tokenString := c.Query("token")
        if tokenString == "" {
                c.JSON(http.StatusUnauthorized, gin.H{"error": "Token required"})
                return
        }

        secret := os.Getenv("SESSION_SECRET")
        if secret == "" {
                c.JSON(http.StatusInternalServerError, gin.H{"error": "Server configuration error"})
                return
        }

        token, err := jwt.ParseWithClaims(tokenString, &Claims{}, func(token *jwt.Token) (interface{}, error) {
                return []byte(secret), nil
        })

        if err != nil || !token.Valid {
                c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
                return
        }

        claims, ok := token.Claims.(*Claims)
        if !ok {
                c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token claims"})
                return
        }

        user, exists := store.GetUser(claims.UserID)
        if !exists {
                c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found"})
                return
        }

        conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
        if err != nil {
                log.Println(err)
                return
        }

        client := &Client{
                hub:      hub,
                conn:     conn,
                send:     make(chan []byte, 256),
                userID:   user.ID,
                username: user.Username,
        }

        client.hub.register <- client

        go client.writePump()
        go client.readPump()
}
