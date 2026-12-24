package v1

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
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
	if len(data) > MaxResourceBytes || !utf8.Valid(data) || !validSurrogateEscapes(data) {
		return fmt.Errorf("invalid resource encoding or size")
	}
	d := json.NewDecoder(bytes.NewReader(data))
	d.UseNumber()
	value, err := readValue(d, 0)
	if err != nil {
		return err
	}
	if _, err = d.Token(); err != io.EOF {
		return fmt.Errorf("trailing JSON")
	}
	m, ok := value.(map[string]any)
	if !ok {
		return fmt.Errorf("resource must be an object")
	}
	for k := range m {
		switch k {
		case "schemaVersion", "id", "tenantId", "connectionId", "provider", "name", "revision", "provenance", "description", "attributes":
		default:
			return fmt.Errorf("unknown resource field")
		}
	}
	if m["schemaVersion"] != "1.0" || (m["provider"] != "http" && m["provider"] != "postgresql") {
		return fmt.Errorf("unsupported version or provider")
	}
	id, ok := m["id"].(string)
	if !ok || !resourceID.MatchString(id) {
		return fmt.Errorf("invalid resource id")
	}
	for k, max := range map[string]int{"tenantId": 128, "connectionId": 128, "name": 256} {
		if !boundedString(m[k], 1, max) {
			return fmt.Errorf("invalid %s", k)
		}
	}
	if v, exists := m["description"]; exists && !boundedString(v, 0, 4096) {
		return fmt.Errorf("invalid description")
	}
	n, ok := m["revision"].(json.Number)
	if !ok {
		return fmt.Errorf("invalid revision")
	}
	if !validRevision(string(n)) {
		return fmt.Errorf("invalid revision")
	}
	p, ok := m["provenance"].(map[string]any)
	if !ok || len(p) != 2 || (p["source"] != "manual" && p["source"] != "discovery") {
		return fmt.Errorf("invalid provenance")
	}
	ts, ok := p["discoveredAt"].(string)
	if !ok || !utcTimestamp.MatchString(ts) {
		return fmt.Errorf("invalid timestamp")
	}
	if _, err := time.Parse(time.RFC3339Nano, strings.Replace(ts, "t", "T", 1)); err != nil {
		return fmt.Errorf("invalid timestamp")
	}
	if v, exists := m["attributes"]; exists {
		a, ok := v.(map[string]any)
		if !ok || len(a) > 64 {
			return fmt.Errorf("invalid attributes")
		}
		for _, x := range a {
			switch x := x.(type) {
			case json.Number:
				if _, err := x.Float64(); err != nil {
					return fmt.Errorf("invalid numeric attribute")
				}
			case nil, string, bool:
			default:
				return fmt.Errorf("invalid attribute value")
			}
		}
	}
	return nil
}

func boundedString(v any, min, max int) bool {
	s, ok := v.(string)
	if !ok {
		return false
	}
	n := utf8.RuneCountInString(s)
	return n >= min && n <= max
}

// readValue rejects duplicate keys and bounds nesting before allocating nested values.
func readValue(d *json.Decoder, depth int) (any, error) {
	if depth > 8 {
		return nil, fmt.Errorf("JSON nesting limit")
	}
	t, err := d.Token()
	if err != nil {
		return nil, err
	}
	switch t {
	case json.Delim('{'):
		m := make(map[string]any)
		for d.More() {
			key, err := d.Token()
			if err != nil {
				return nil, err
			}
			k, ok := key.(string)
			if !ok {
				return nil, fmt.Errorf("invalid key")
			}
			if _, exists := m[k]; exists {
				return nil, fmt.Errorf("duplicate key")
			}
			v, err := readValue(d, depth+1)
			if err != nil {
				return nil, err
			}
			m[k] = v
		}
		_, err := d.Token()
		return m, err
	case json.Delim('['):
		return nil, fmt.Errorf("arrays not supported in resource envelope")
	default:
		return t, nil
	}
}

// validRevision checks decimal integrality without floating-point rounding or
// allocating a power of ten from an untrusted exponent.
func validRevision(s string) bool {
	if strings.HasPrefix(s, "-") {
		return false
	}
	mantissa, exponent, hasExponent := strings.Cut(strings.ToLower(s), "e")
	whole, fraction, _ := strings.Cut(mantissa, ".")
	digits := strings.TrimLeft(whole+fraction, "0")
	if digits == "" {
		return false
	}
	exp := int64(0)
	if hasExponent {
		var err error
		exp, err = strconv.ParseInt(exponent, 10, 64)
		if err != nil {
			return false
		}
	}
	// Any exponent outside this bound cannot yield a positive safe integer.
	if exp > int64(len(s))+16 || exp < -int64(len(s)) {
		return false
	}
	scale := exp - int64(len(fraction))
	if scale < 0 {
		remove := -scale
		if remove >= int64(len(digits)) {
			return false
		}
		cut := len(digits) - int(remove)
		if strings.Trim(digits[cut:], "0") != "" {
			return false
		}
		digits = digits[:cut]
	} else {
		if int64(len(digits))+scale > 16 {
			return false
		}
		digits += strings.Repeat("0", int(scale))
	}
	return len(digits) < 16 || (len(digits) == 16 && digits <= "9007199254740991")
}

// validSurrogateEscapes rejects unpaired UTF-16 escapes before encoding/json
// can replace them with U+FFFD. JSON syntax is checked by the decoder.
func validSurrogateEscapes(data []byte) bool {
	for i := 0; i < len(data); i++ {
		if data[i] != '\\' {
			continue
		}
		i++
		if i >= len(data) || data[i] != 'u' {
			continue
		}
		if i+4 >= len(data) {
			return false
		}
		v, err := strconv.ParseUint(string(data[i+1:i+5]), 16, 16)
		if err != nil {
			return false
		}
		i += 4
		if v >= 0xDC00 && v <= 0xDFFF {
			return false
		}
		if v >= 0xD800 && v <= 0xDBFF {
			if i+6 >= len(data) || data[i+1] != '\\' || data[i+2] != 'u' {
				return false
			}
			low, err := strconv.ParseUint(string(data[i+3:i+7]), 16, 16)
			if err != nil || low < 0xDC00 || low > 0xDFFF {
				return false
			}
			i += 6
		}
	}
	return true
}
