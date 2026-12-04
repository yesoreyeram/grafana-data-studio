//go:build mage

package main

import (
	// mage:import
	build "github.com/grafana/grafana-plugin-sdk-go/build"
)

var Default = AppLinuxAMD64

func init() {
	_ = build.SetBeforeBuildCallback(func(cfg build.Config) (build.Config, error) {
		cfg.RootPackagePath = "./cmd/grafana-app"
		cfg.PluginJSONPath = "."
		if cfg.Env == nil {
			cfg.Env = make(map[string]string)
		}
		cfg.Env["GOFLAGS"] = "-trimpath -buildvcs=false"
		cfg.CustomVars = map[string]string{
			"main.pluginID": "yesoreyeram-datastudio-app",
			"main.version":  "0.1.0",
			"github.com/grafana/grafana-plugin-sdk-go/build/buildinfo.buildInfoJSON": `{"pluginID":"yesoreyeram-datastudio-app","version":"0.1.0"}`,
		}
		return cfg, nil
	})
}

func AppLinuxAMD64() error {
	return (build.Build{}).Linux()
}
