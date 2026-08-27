package api

import (
	"encoding/json"
	"fmt"

	"github.com/TwiN/gatus/v5/config"
	"github.com/TwiN/gatus/v5/security"
	"github.com/gofiber/fiber/v2"
)

type ConfigHandler struct {
	securityConfig *security.Config
	config         *config.Config
}

// buildConfigResponse assembles the boot-critical configuration payload served
// by the config endpoint and inlined into the entry document.
func buildConfigResponse(securityConfig *security.Config, cfg *config.Config, c *fiber.Ctx) map[string]interface{} {
	hasOIDC := false
	isAuthenticated := true // Default to true if no security config is set
	if securityConfig != nil {
		hasOIDC = securityConfig.OIDC != nil
		isAuthenticated = securityConfig.IsAuthenticated(c)
	}
	// Prepare response with announcements
	response := map[string]interface{}{
		"oidc":          hasOIDC,
		"authenticated": isAuthenticated,
	}
	// Add announcements if available, otherwise use empty slice
	if cfg != nil && cfg.Announcements != nil && len(cfg.Announcements) > 0 {
		response["announcements"] = cfg.Announcements
	} else {
		response["announcements"] = []interface{}{}
	}
	return response
}

func (handler ConfigHandler) GetConfig(c *fiber.Ctx) error {
	response := buildConfigResponse(handler.securityConfig, handler.config, c)
	// Return the config as JSON
	c.Set("Content-Type", "application/json")
	responseBytes, err := json.Marshal(response)
	if err != nil {
		return c.Status(500).SendString(fmt.Sprintf(`{"error":"Failed to marshal response: %s"}`, err.Error()))
	}
	return c.Status(200).Send(responseBytes)
}
