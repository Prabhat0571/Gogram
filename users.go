package main

import (
        "net/http"
        "os"
        "path/filepath"

        "github.com/gin-gonic/gin"
        "github.com/google/uuid"
)

type UpdateUserRequest struct {
        Username string `json:"username"`
        Bio      string `json:"bio"`
}

func GetUsers(c *gin.Context) {
        currentUserID := c.GetString("userID")
        
        users := make([]gin.H, 0)
        store.mu.RLock()
        for _, user := range store.Users {
                if user.ID != currentUserID {
                        users = append(users, gin.H{
                                "id":       user.ID,
                                "username": user.Username,
                                "avatar":   user.Avatar,
                                "bio":      user.Bio,
                                "online":   user.Online,
                        })
                }
        }
        store.mu.RUnlock()

        c.JSON(http.StatusOK, users)
}

func GetUser(c *gin.Context) {
        userID := c.Param("id")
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

func UpdateUser(c *gin.Context) {
        userID := c.Param("id")
        currentUserID := c.GetString("userID")

        if userID != currentUserID {
                c.JSON(http.StatusForbidden, gin.H{"error": "Cannot update other users"})
                return
        }

        user, exists := store.GetUser(userID)
        if !exists {
                c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
                return
        }

        var req UpdateUserRequest
        if err := c.ShouldBindJSON(&req); err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
                return
        }

        if req.Username != "" {
                user.Username = req.Username
        }
        if req.Bio != "" {
                user.Bio = req.Bio
        }

        store.UpdateUser(user)

        c.JSON(http.StatusOK, gin.H{
                "id":       user.ID,
                "username": user.Username,
                "email":    user.Email,
                "bio":      user.Bio,
                "avatar":   user.Avatar,
        })
}

func UploadAvatar(c *gin.Context) {
        userID := c.Param("id")
        currentUserID := c.GetString("userID")

        if userID != currentUserID {
                c.JSON(http.StatusForbidden, gin.H{"error": "Cannot update other users"})
                return
        }

        user, exists := store.GetUser(userID)
        if !exists {
                c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
                return
        }

        file, err := c.FormFile("avatar")
        if err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": "No file uploaded"})
                return
        }

        ext := filepath.Ext(file.Filename)
        filename := uuid.New().String() + ext
        uploadPath := filepath.Join("uploads", "avatars", filename)

        os.MkdirAll(filepath.Join("uploads", "avatars"), 0755)

        if err := c.SaveUploadedFile(file, uploadPath); err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save file"})
                return
        }

        user.Avatar = "/uploads/avatars/" + filename
        store.UpdateUser(user)

        c.JSON(http.StatusOK, gin.H{
                "avatar": user.Avatar,
        })
}
