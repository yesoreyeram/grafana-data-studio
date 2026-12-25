package v1

import "testing"

func FuzzValidateResource(f *testing.F) {
	f.Add([]byte("{}"))
	f.Add([]byte(`{"id":"a","id":"b"}`))
	f.Add([]byte(`{"description":"\ud800"}`))
	f.Add([]byte(`{"schemaVersion":"1.0","id":"r","tenantId":"t","connectionId":"c","provider":"http","name":"Example","revision":1,"provenance":{"source":"manual","discoveredAt":"2026-01-01T00:00:00Z"}}`))
	f.Fuzz(func(t *testing.T, data []byte) {
		first := ValidateResource(data)
		second := ValidateResource(data)
		if (first == nil) != (second == nil) {
			t.Fatal("resource acceptance must be deterministic")
		}
	})
}
