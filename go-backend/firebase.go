package main

import (
	"context"
	"log"
	"os"

	firebase "firebase.google.com/go/v4"

	"firebase.google.com/go/v4/db"
	"google.golang.org/api/option"
)

var firebaseDB *db.Client

// InitFirebase initializes the Firebase Admin SDK
// Place your serviceAccountKey.json in the go-backend directory
func InitFirebase() error {
	ctx := context.Background()

	// IMPORTANT: Replace "YOUR_FIREBASE_DATABASE_URL" with your actual Firebase Realtime Database URL
	// Example: https://your-project-id-default-rtdb.firebaseio.com/
	conf := &firebase.Config{
		DatabaseURL: "https://live-permission-change-tracker-default-rtdb.firebaseio.com/",
	}

	// Load credentials from environment variable
	credsJSON := os.Getenv("FIREBASE_SERVICE_ACCOUNT_JSON")
	if credsJSON == "" {
		return log.Output(2, "FIREBASE_SERVICE_ACCOUNT_JSON environment variable is not set")
	}

	opt := option.WithCredentialsJSON([]byte(credsJSON))


	app, err := firebase.NewApp(ctx, conf, opt)
	if err != nil {
		return err
	}

	client, err := app.Database(ctx)
	if err != nil {
		return err
	}

	firebaseDB = client
	log.Println("Firebase initialized successfully")
	return nil
}
