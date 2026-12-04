package main

import (
	"log"

	"github.com/grafana/grafana-plugin-sdk-go/backend"
	"github.com/yesoreyeram/grafana-data-studio/internal/grafanaapp"
)

func main() {
	if err := backend.Manage("yesoreyeram-data-studio-app", backend.ServeOpts{
		CheckHealthHandler:  grafanaapp.HealthHandler{},
		CallResourceHandler: grafanaapp.ResourceHandler{},
	}); err != nil {
		log.Fatal(err)
	}
}
