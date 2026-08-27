package api

import (
	"io/fs"
	"mime"
	"path"
	"regexp"
	"strings"

	fiber "github.com/gofiber/fiber/v2"
)

// Build artifacts with a content hash in their filename never change, so they
// can be cached forever and repeat visits skip re-downloading them.
var immutableAssetPattern = regexp.MustCompile(`^/(js|css)/[^/]+\.[0-9a-f]{8}\.(js|css)$`)

// ImmutableAssetCacheHeaders marks content-hashed static assets as immutable.
func ImmutableAssetCacheHeaders() fiber.Handler {
	return func(c *fiber.Ctx) error {
		if immutableAssetPattern.MatchString(c.Path()) {
			c.Set(fiber.HeaderCacheControl, "public, max-age=31536000, immutable")
		}
		return c.Next()
	}
}

type precompressedAsset struct {
	contentType string
	encoding    string
	body        []byte
}

// PrecompressedStaticAssets serves maximum-compression .br/.gz siblings generated
// at frontend build time (see web/app/scripts/precompress.mjs) instead of letting
// the compress middleware re-compress static assets at a lower level on every request.
// Requests without a matching sibling or without a suitable Accept-Encoding fall
// through to the next handler.
func PrecompressedStaticAssets(staticFileSystem fs.FS) fiber.Handler {
	assets := loadPrecompressedAssets(staticFileSystem)
	return func(c *fiber.Ctx) error {
		if len(assets) == 0 || (c.Method() != fiber.MethodGet && c.Method() != fiber.MethodHead) {
			return c.Next()
		}
		acceptedEncodings := c.Get(fiber.HeaderAcceptEncoding)
		for _, encoding := range []string{"br", "gzip"} {
			if !strings.Contains(acceptedEncodings, encoding) {
				continue
			}
			if asset, exists := assets[c.Path()+"|"+encoding]; exists {
				c.Set(fiber.HeaderContentType, asset.contentType)
				c.Set(fiber.HeaderContentEncoding, asset.encoding)
				c.Set(fiber.HeaderVary, fiber.HeaderAcceptEncoding)
				return c.Send(asset.body)
			}
		}
		return c.Next()
	}
}

func loadPrecompressedAssets(staticFileSystem fs.FS) map[string]precompressedAsset {
	assets := make(map[string]precompressedAsset)
	_ = fs.WalkDir(staticFileSystem, ".", func(filePath string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return nil
		}
		var encoding string
		switch path.Ext(filePath) {
		case ".br":
			encoding = "br"
		case ".gz":
			encoding = "gzip"
		default:
			return nil
		}
		originalPath := strings.TrimSuffix(filePath, path.Ext(filePath))
		contentType := mime.TypeByExtension(path.Ext(originalPath))
		if contentType == "" {
			contentType = fiber.MIMEOctetStream
		}
		body, err := fs.ReadFile(staticFileSystem, filePath)
		if err != nil {
			return nil
		}
		assets["/"+originalPath+"|"+encoding] = precompressedAsset{contentType: contentType, encoding: encoding, body: body}
		return nil
	})
	return assets
}
