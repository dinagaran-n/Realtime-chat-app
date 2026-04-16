package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

// --- Models ---

type User struct {
	Name string `json:"name"`
	Role string `json:"role"`
}

type AuditLog struct {
	UserName  string `json:"userName"`
	OldRole   string `json:"oldRole"`
	NewRole   string `json:"newRole"`
	Source    string `json:"source"`
	Device    string `json:"device"`
	Type      string `json:"type"` // PROMOTION, DEMOTION, REVERT, STABLE
	Timestamp int64  `json:"timestamp"`
}

type UpdateRoleRequest struct {
	UserID   string `json:"userId"`
	UserName string `json:"userName"`
	OldRole  string `json:"oldRole"`
	NewRole  string `json:"newRole"`
	Device   string `json:"device"`
}

type CreateUserRequest struct {
	UserID string `json:"userId"`
	Name   string `json:"name"`
	Role   string `json:"role"`
}

// --- Helpers ---

func writeJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func getRoleRank(role string) int {
	switch role {
	case "Admin":
		return 2
	case "Editor":
		return 1
	default:
		return 0 // Viewer
	}
}

// --- Handlers ---

func HealthHandler(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "source": "GO"})
}

func GetUsersHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	ctx := context.Background()
	var users map[string]User
	if err := firebaseDB.NewRef("users").Get(ctx, &users); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch users: "+err.Error())
		return
	}
	if users == nil {
		users = map[string]User{}
	}
	writeJSON(w, http.StatusOK, users)
}

func CreateUserHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	var req CreateUserRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.UserID == "" || req.Name == "" || req.Role == "" {
		writeError(w, http.StatusBadRequest, "userId, name and role are required")
		return
	}
	validRoles := map[string]bool{"Viewer": true, "Editor": true, "Admin": true}
	if !validRoles[req.Role] {
		writeError(w, http.StatusBadRequest, "role must be Viewer, Editor, or Admin")
		return
	}
	ctx := context.Background()
	user := User{Name: req.Name, Role: req.Role}
	if err := firebaseDB.NewRef("users/"+req.UserID).Set(ctx, user); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create user: "+err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]string{"message": "User created", "userId": req.UserID})
}

func UpdateRoleHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	var req UpdateRoleRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.UserID == "" || req.UserName == "" || req.OldRole == "" || req.NewRole == "" || req.Device == "" {
		writeError(w, http.StatusBadRequest, "all fields are required")
		return
	}

	// IMMUTABLE ADMIN PROTECTION
	if req.UserName == "Dinagaran" {
		writeError(w, http.StatusForbidden, "The Admin role for Dinagaran is protected and cannot be changed.")
		return
	}

	ctx := context.Background()

	// Calculate Type
	oldRank := getRoleRank(req.OldRole)
	newRank := getRoleRank(req.NewRole)
	logType := "DEMOTION"
	if newRank > oldRank {
		logType = "PROMOTION"
	} else if newRank == oldRank {
		logType = "STABLE"
	}

	// Update user role
	updates := map[string]interface{}{"role": req.NewRole}
	if err := firebaseDB.NewRef("users/"+req.UserID).Update(ctx, updates); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update: "+err.Error())
		return
	}

	// Create log
	logID := fmt.Sprintf("log_%d", time.Now().UnixMilli())
	auditLog := AuditLog{
		UserName:  req.UserName,
		OldRole:   req.OldRole,
		NewRole:   req.NewRole,
		Source:    "GO",
		Device:    req.Device,
		Type:      logType,
		Timestamp: time.Now().UnixMilli(),
	}
	if err := firebaseDB.NewRef("audit_logs/"+logID).Set(ctx, auditLog); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to write log: "+err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{"message": "success", "log": auditLog})
}

func GetAuditLogsHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	ctx := context.Background()
	var logs map[string]AuditLog
	if err := firebaseDB.NewRef("audit_logs").Get(ctx, &logs); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch logs: "+err.Error())
		return
	}
	if logs == nil {
		logs = map[string]AuditLog{}
	}
	writeJSON(w, http.StatusOK, logs)
}
