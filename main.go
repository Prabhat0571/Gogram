package main

import (
        "log"
        "os"
        "time"

        "github.com/gin-contrib/cors"
        "github.com/gin-gonic/gin"
        "github.com/joho/godotenv"
)

func main() {
        godotenv.Load()

        if os.Getenv("SESSION_SECRET") == "" {
                log.Fatal("SESSION_SECRET environment variable is required")
        }

        router := gin.Default()

        // CORS configuration for development
        config := cors.DefaultConfig()
        config.AllowAllOrigins = true
        config.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"}
        config.AllowHeaders = []string{"Origin", "Content-Length", "Content-Type", "Authorization"}
        config.AllowCredentials = true
        config.ExposeHeaders = []string{"Content-Length"}
        config.MaxAge = 12 * time.Hour
        
        router.Use(cors.New(config))

        hub := NewHub()
        go hub.Run()

        api := router.Group("/api")
        {
                auth := api.Group("/auth")
                {
                        auth.POST("/register", Register)
                        auth.POST("/login", Login)
                        auth.GET("/me", AuthMiddleware(), GetCurrentUser)
                }

                users := api.Group("/users")
                users.Use(AuthMiddleware())
                {
                        users.GET("", GetUsers)
                        users.GET("/:id", GetUser)
                        users.PUT("/:id", UpdateUser)
                        users.POST("/:id/avatar", UploadAvatar)
                }

                posts := api.Group("/posts")
                posts.Use(AuthMiddleware())
                {
                        posts.GET("", GetPosts)
                        posts.POST("", CreatePost)
                        posts.GET("/:id", GetPost)
                        posts.POST("/:id/like", LikePost)
                        posts.POST("/:id/comment", CommentOnPost)
                        posts.DELETE("/:id", DeletePost)
                }

                chats := api.Group("/chats")
                chats.Use(AuthMiddleware())
                {
                        chats.GET("", GetChats)
                        chats.POST("", CreateChat)
                        chats.GET("/:id/messages", GetMessages)
                }

                api.GET("/ws", func(c *gin.Context) {
                        ServeWs(hub, c)
                })
        }

        router.Static("/uploads", "./uploads")

        port := os.Getenv("PORT")
        if port == "" {
                port = "8080"
        }

        log.Printf("Server starting on port %s", port)
        router.Run("0.0.0.0:" + port)
}
