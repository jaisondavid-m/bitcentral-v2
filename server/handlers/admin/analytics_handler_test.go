package admin

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestGetAnalyticsReturnsUnavailableWithoutDatabases(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.GET("/admin/analytics", (&AdminHandler{}).GetAnalytics)

	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/admin/analytics", nil)
	router.ServeHTTP(response, request)

	if response.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected status %d, got %d", http.StatusServiceUnavailable, response.Code)
	}

	var body struct {
		Success bool            `json:"success"`
		Data    json.RawMessage `json:"data"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if body.Success {
		t.Fatal("expected unavailable response not to indicate success")
	}
	if len(body.Data) > 0 {
		t.Fatalf("expected no metrics when databases are unavailable, got %s", body.Data)
	}
}
