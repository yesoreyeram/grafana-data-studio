package v1

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestResourceFixtures(t *testing.T) {
	paths, err := filepath.Glob("fixtures/*.json")
	if err != nil || len(paths) == 0 {
		t.Fatalf("missing resource fixtures: %v", err)
	}
	valid, invalid := 0, 0
	for _, path := range paths {
		wantValid := strings.HasSuffix(path, ".valid.json")
		if wantValid {
			valid++
		} else if strings.HasSuffix(path, ".invalid.json") {
			invalid++
		} else {
			t.Fatalf("unclassified fixture: %s", path)
		}
		t.Run(filepath.Base(path), func(t *testing.T) {
			data, err := os.ReadFile(path)
			if err != nil {
				t.Fatal(err)
			}
			if err := ValidateResource(data); (err == nil) != wantValid {
				t.Fatalf("want valid=%t, got %v", wantValid, err)
			}
		})
	}
	if valid == 0 || invalid == 0 {
		t.Fatal("both positive and negative fixtures required")
	}
}

func TestResourceWireRejection(t *testing.T) {
	const valid = `{"schemaVersion":"1.0","id":"orders","tenantId":"tenant-a","connectionId":"conn","provider":"http","name":"Orders","revision":1,"provenance":{"source":"manual","discoveredAt":"2026-12-05T00:00:00Z"}}`
	if err := ValidateResource([]byte(valid)); err != nil {
		t.Fatal(err)
	}
	for name, input := range map[string]string{
		"duplicate": strings.Replace(valid, `"revision":1`, `"revision":1,"revision":2`, 1),
		"trailing": valid + "{}",
		"array": "[]",
		"oversized": strings.Repeat(" ", MaxResourceBytes+1),
		"invalid UTF-8": valid + string([]byte{0xff}),
		"nested attribute": strings.TrimSuffix(valid, "}") + `,"attributes":{"nested":{"a":1}}}`,
	} {
		t.Run(name, func(t *testing.T) {
			if err := ValidateResource([]byte(input)); err == nil {
				t.Fatal("expected rejection")
			}
		})
	}
}
