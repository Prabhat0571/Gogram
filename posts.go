package main

import (
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type CreatePostRequest struct {
	Content string `json:"content" binding:"required"`
}

type CommentRequest struct {
	Content string `json:"content" binding:"required"`
}

func GetPosts(c *gin.Context) {
	limitStr := c.DefaultQuery("limit", "10")
	offsetStr := c.DefaultQuery("offset", "0")

	limit, _ := strconv.Atoi(limitStr)
	offset, _ := strconv.Atoi(offsetStr)

	posts := store.GetPosts(limit, offset)
	c.JSON(http.StatusOK, posts)
}

func CreatePost(c *gin.Context) {
	userID := c.GetString("userID")
	user, exists := store.GetUser(userID)
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	content := c.PostForm("content")
	if content == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Content is required"})
		return
	}

	var imageURL string
	file, err := c.FormFile("image")
	if err == nil {
		ext := filepath.Ext(file.Filename)
		filename := uuid.New().String() + ext
		uploadPath := filepath.Join("uploads", "posts", filename)

		os.MkdirAll(filepath.Join("uploads", "posts"), 0755)

		if err := c.SaveUploadedFile(file, uploadPath); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save image"})
			return
		}

		imageURL = "/uploads/posts/" + filename
	}

	post := &Post{
		ID:        uuid.New().String(),
		UserID:    userID,
		Username:  user.Username,
		Avatar:    user.Avatar,
		Content:   content,
		ImageURL:  imageURL,
		Likes:     []string{},
		Comments:  []Comment{},
		CreatedAt: time.Now(),
	}

	store.AddPost(post)

	c.JSON(http.StatusCreated, post)
}

func GetPost(c *gin.Context) {
	postID := c.Param("id")
	post, exists := store.GetPost(postID)
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		return
	}

	c.JSON(http.StatusOK, post)
}

func LikePost(c *gin.Context) {
	userID := c.GetString("userID")
	postID := c.Param("id")

	post, exists := store.GetPost(postID)
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		return
	}

	liked := false
	newLikes := []string{}
	for _, likeUserID := range post.Likes {
		if likeUserID == userID {
			liked = true
		} else {
			newLikes = append(newLikes, likeUserID)
		}
	}

	if !liked {
		newLikes = append(newLikes, userID)
	}

	post.Likes = newLikes

	c.JSON(http.StatusOK, gin.H{
		"liked": !liked,
		"likes": len(post.Likes),
	})
}

func CommentOnPost(c *gin.Context) {
	userID := c.GetString("userID")
	postID := c.Param("id")

	user, exists := store.GetUser(userID)
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	post, exists := store.GetPost(postID)
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		return
	}

	var req CommentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	comment := Comment{
		ID:        uuid.New().String(),
		UserID:    userID,
		Username:  user.Username,
		Avatar:    user.Avatar,
		Content:   req.Content,
		CreatedAt: time.Now(),
	}

	post.Comments = append(post.Comments, comment)

	c.JSON(http.StatusCreated, comment)
}

func DeletePost(c *gin.Context) {
	userID := c.GetString("userID")
	postID := c.Param("id")

	post, exists := store.GetPost(postID)
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		return
	}

	if post.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Cannot delete other users' posts"})
		return
	}

	if store.DeletePost(postID) {
		c.JSON(http.StatusOK, gin.H{"message": "Post deleted"})
	} else {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete post"})
	}
}
