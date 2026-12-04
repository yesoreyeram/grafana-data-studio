package grafanaapp

import (
	"context"
	"net/http"
	"testing"

	"github.com/grafana/grafana-plugin-sdk-go/backend"
)

func TestCallResourceRemainsDisabled(t *testing.T) {
	var response *backend.CallResourceResponse
	sender := backend.CallResourceResponseSenderFunc(func(got *backend.CallResourceResponse) error {
		response = got
		return nil
	})

	err := (ResourceHandler{}).CallResource(context.Background(), &backend.CallResourceRequest{Path: "/healthz"}, sender)
	if err != nil {
		t.Fatalf("CallResource returned error: %v", err)
	}
	if response == nil {
		t.Fatal("CallResource did not send a response")
	}
	if response.Status != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want %d", response.Status, http.StatusServiceUnavailable)
	}
}

func TestPluginHealthIsAvailable(t *testing.T) {
	result, err := (HealthHandler{}).CheckHealth(context.Background(), &backend.CheckHealthRequest{})
	if err != nil {
		t.Fatalf("CheckHealth returned error: %v", err)
	}
	if result.Status != backend.HealthStatusOk {
		t.Fatalf("health status = %v, want %v", result.Status, backend.HealthStatusOk)
	}
}
