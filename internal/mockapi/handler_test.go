package mockapi

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestResourcesAreDeterministic(t *testing.T) {
	handler := Handler()
	responses := make([]string, 2)

	for i := range responses {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/resources", nil)
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("request %d status = %d, want %d", i, rec.Code, http.StatusOK)
		}
		responses[i] = rec.Body.String()
	}

	if responses[0] != responses[1] {
		t.Fatalf("mock responses differ: %q != %q", responses[0], responses[1])
	}
}
