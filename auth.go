package main

import (
        "fmt"
        "net/http"
        "os"
        "time"

        "github.com/gin-gonic/gin"
        "github.com/golang-jwt/jwt/v5"
        "github.com/google/uuid"
        "golang.org/x/crypto/bcrypt"
)

type RegisterRequest struct {
        Username string `json:"username" binding:"required"`
        Email    string `json:"email" binding:"required,email"`
        Password string `json:"password" binding:"required,min=6"`
}

type LoginRequest struct {
        Email    string `json:"email" binding:"required,email"`
        Password string `json:"password" binding:"required"`
}

type Claims struct {
        UserID string `json:"user_id"`
        jwt.RegisteredClaims
}

func generateToken(userID string) (string, error) {
        secret := os.Getenv("SESSION_SECRET")
        if secret == "" {
                return "", fmt.Errorf("SESSION_SECRET environment variable is required")
        }

        claims := Claims{
                UserID: userID,
                RegisteredClaims: jwt.RegisteredClaims{
                        ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
                        IssuedAt:  jwt.NewNumericDate(time.Now()),
                },
        }

        token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
        return token.SignedString([]byte(secret))
}

func Register(c *gin.Context) {
        var req RegisterRequest
        if err := c.ShouldBindJSON(&req); err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
                return
        }

        if _, exists := store.GetUserByEmail(req.Email); exists {
                c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
                return
        }

        hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
                return
        }

        user := &User{
                ID:        uuid.New().String(),
                Username:  req.Username,
                Email:     req.Email,
                Password:  string(hashedPassword),
                Bio:       "",
                Avatar:    "",
                CreatedAt: time.Now(),
                Online:    false,
        }

        store.AddUser(user)

        token, err := generateToken(user.ID)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
                return
        }

        c.JSON(http.StatusCreated, gin.H{
                "token": token,
                "user": gin.H{
                        "id":       user.ID,
                        "username": user.Username,
                        "email":    user.Email,
                        "bio":      user.Bio,
                        "avatar":   user.Avatar,
                },
        })
}

func Login(c *gin.Context) {
        var req LoginRequest
        if err := c.ShouldBindJSON(&req); err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
                return
        }

        user, exists := store.GetUserByEmail(req.Email)
        if !exists {
                c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid email or password"})
                return
        }

        if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)); err != nil {
                c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid email or password"})
                return
        }

        token, err := generateToken(user.ID)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
                return
        }

        c.JSON(http.StatusOK, gin.H{
                "token": token,
                "user": gin.H{
                        "id":       user.ID,
                        "username": user.Username,
                        "email":    user.Email,
                        "bio":      user.Bio,
                        "avatar":   user.Avatar,
                },
        })
}

func AuthMiddleware() gin.HandlerFunc {
        return func(c *gin.Context) {
                authHeader := c.GetHeader("Authorization")
                if authHeader == "" {
                        c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header required"})
                        c.Abort()
                        return
                }

                tokenString := authHeader
                if len(authHeader) > 7 && authHeader[:7] == "Bearer " {
                        tokenString = authHeader[7:]
                }

                secret := os.Getenv("SESSION_SECRET")
                if secret == "" {
                        c.JSON(http.StatusInternalServerError, gin.H{"error": "Server configuration error"})
                        c.Abort()
                        return
                }

                token, err := jwt.ParseWithClaims(tokenString, &Claims{}, func(token *jwt.Token) (interface{}, error) {
                        return []byte(secret), nil
                })

                if err != nil || !token.Valid {
                        c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
                        c.Abort()
                        return
                }

                claims, ok := token.Claims.(*Claims)
                if !ok {
                        c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token claims"})
                        c.Abort()
                        return
                }

                c.Set("userID", claims.UserID)
                c.Next()
        }
}

func GetCurrentUser(c *gin.Context) {
        userID := c.GetString("userID")
        user, exists := store.GetUser(userID)
        if !exists {
                c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
                return
        }

        c.JSON(http.StatusOK, gin.H{
                "id":       user.ID,
                "username": user.Username,
                "email":    user.Email,
                "bio":      user.Bio,
                "avatar":   user.Avatar,
                "online":   user.Online,
        })
}
