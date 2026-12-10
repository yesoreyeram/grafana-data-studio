package v1

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
)

const MaxResourceBytes = 1 << 20

var resourceID = regexp.MustCompile("^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$")
var utcTimestamp = regexp.MustCompile(`^[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt][0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?Z$`)

// ValidateResource checks wire shape only; tenant metadata is not authorization.
func ValidateResource(data []byte) error {
	if len(data) > MaxResourceBytes || !utf8.Valid(data) {
		return fmt.Errorf("invalid resource encoding or size")
	}
	d := json.NewDecoder(bytes.NewReader(data))
	d.UseNumber()
	value, err := readValue(d, 0)
	if err != nil { return err }
	if _, err = d.Token(); err != io.EOF { return fmt.Errorf("trailing JSON") }
	m, ok := value.(map[string]any)
	if !ok { return fmt.Errorf("resource must be an object") }
	for k := range m {
		switch k {
		case "schemaVersion", "id", "tenantId", "connectionId", "provider", "name", "revision", "provenance", "description", "attributes":
		default: return fmt.Errorf("unknown resource field")
		}
	}
	if m["schemaVersion"] != "1.0" || (m["provider"] != "http" && m["provider"] != "postgresql") { return fmt.Errorf("unsupported version or provider") }
	id, ok := m["id"].(string)
	if !ok || !resourceID.MatchString(id) { return fmt.Errorf("invalid resource id") }
	for k, max := range map[string]int{"tenantId":128,"connectionId":128,"name":256} {
		if !boundedString(m[k], 1, max) { return fmt.Errorf("invalid %s", k) }
	}
	if v, exists := m["description"]; exists && !boundedString(v,0,4096) { return fmt.Errorf("invalid description") }
	n, ok := m["revision"].(json.Number)
	if !ok { return fmt.Errorf("invalid revision") }
	f, err := strconv.ParseFloat(string(n),64)
	if err != nil || f < 1 || f > 9007199254740991 || math.Trunc(f) != f { return fmt.Errorf("invalid revision") }
	p, ok := m["provenance"].(map[string]any)
	if !ok || len(p) != 2 || (p["source"] != "manual" && p["source"] != "discovery") { return fmt.Errorf("invalid provenance") }
	ts, ok := p["discoveredAt"].(string)
	if !ok || !utcTimestamp.MatchString(ts) { return fmt.Errorf("invalid timestamp") }
	if _, err := time.Parse(time.RFC3339Nano, strings.Replace(ts,"t","T",1)); err != nil { return fmt.Errorf("invalid timestamp") }
	if v, exists := m["attributes"]; exists {
		a, ok := v.(map[string]any)
		if !ok || len(a)>64 { return fmt.Errorf("invalid attributes") }
		for _, x := range a {
			switch x.(type) {
			case nil, string, bool, json.Number:
			default: return fmt.Errorf("invalid attribute value")
			}
		}
	}
	return nil
}

func boundedString(v any, min, max int) bool {
	s, ok := v.(string)
	if !ok { return false }
	n := utf8.RuneCountInString(s)
	return n >= min && n <= max
}

// readValue rejects duplicate keys and bounds nesting before allocating nested values.
func readValue(d *json.Decoder, depth int) (any,error) {
	if depth > 8 { return nil,fmt.Errorf("JSON nesting limit") }
	t, err := d.Token()
	if err != nil { return nil,err }
	switch t {
	case json.Delim('{'):
		m := make(map[string]any)
		for d.More() {
			key, err := d.Token()
			if err != nil { return nil,err }
			k, ok := key.(string)
			if !ok { return nil,fmt.Errorf("invalid key") }
			if _, exists := m[k]; exists { return nil,fmt.Errorf("duplicate key") }
			v, err := readValue(d,depth+1)
			if err != nil { return nil,err }
			m[k]=v
		}
		_, err := d.Token()
		return m,err
	case json.Delim('['):
		return nil,fmt.Errorf("arrays not supported in resource envelope")
	default:
		return t,nil
	}
}
