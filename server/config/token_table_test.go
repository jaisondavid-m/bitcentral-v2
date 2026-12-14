package config

import "testing"

func TestConfiguredTokenTableName(t *testing.T) {
	tests := []struct {
		name    string
		value   string
		want    string
		wantErr bool
	}{
		{name: "default", want: "ps_tokens"},
		{name: "allowlisted", value: "ps_tokens", want: "ps_tokens"},
		{name: "rejects arbitrary identifier", value: "ps_tokens; DROP TABLE users", wantErr: true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Setenv("MYSQL_TOKEN_TABLE", tt.value)
			got, err := configuredTokenTableName()
			if (err != nil) != tt.wantErr {
				t.Fatalf("configuredTokenTableName() error = %v, wantErr %t", err, tt.wantErr)
			}
			if err == nil && got != tt.want {
				t.Errorf("configuredTokenTableName() = %q, want %q", got, tt.want)
			}
		})
	}
}
