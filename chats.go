package main

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type CreateChatRequest struct {
	ParticipantID string `json:"participant_id" binding:"required"`
}

func GetChats(c *gin.Context) {
	userID := c.GetString("userID")
	chats := store.GetUserChats(userID)

	c.JSON(http.StatusOK, chats)
}

func CreateChat(c *gin.Context) {
	userID := c.GetString("userID")

	var req CreateChatRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if _, exists := store.GetUser(req.ParticipantID); !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Participant not found"})
		return
	}

	for _, chat := range store.GetUserChats(userID) {
		if len(chat.Participants) == 2 {
			for _, participant := range chat.Participants {
				if participant == req.ParticipantID {
					c.JSON(http.StatusOK, chat)
					return
				}
			}
		}
	}

	chat := &Chat{
		ID:           uuid.New().String(),
		Participants: []string{userID, req.ParticipantID},
		LastMessage:  "",
		UpdatedAt:    time.Now(),
	}

	store.AddChat(chat)

	c.JSON(http.StatusCreated, chat)
}

func GetMessages(c *gin.Context) {
	chatID := c.Param("id")
	userID := c.GetString("userID")

	chat, exists := store.GetChat(chatID)
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Chat not found"})
		return
	}

	isParticipant := false
	for _, participant := range chat.Participants {
		if participant == userID {
			isParticipant = true
			break
		}
	}

	if !isParticipant {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not a participant of this chat"})
		return
	}

	messages := store.GetMessages(chatID)
	c.JSON(http.StatusOK, messages)
}
