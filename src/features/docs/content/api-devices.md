# List Available Devices

Returns the full catalog of all **54 device models** and their color variants available for rendering.

```bash
curl "{{API_ORIGIN}}/v1/devices"
```

## Query Filters

| Parameter | Description | Example |
|---|---|---|
| `category` | Filter by category (`MacBook`, `iOS`, `iPadOS`, `Mac Desktop`, `Android Phone`, `Windows Laptop`) | `?category=iOS` |
| `q` | Search by model name or ID | `?q=macbook` |

```bash
curl "{{API_ORIGIN}}/v1/devices?category=MacBook"
```

## Example Response

```json
{
  "total": 5,
  "categories": ["MacBook", "iOS", "iPadOS", "Mac Desktop", "Android Phone"],
  "devices": [
    {
      "id": "macbook-macbook-air-13",
      "name": "MacBook Air 13",
      "category": "MacBook",
      "resolution": "2564 × 1668",
      "isPortrait": false,
      "variants": [
        { "id": "macbook-macbook-air-13-midnight", "label": "Midnight" },
        { "id": "macbook-macbook-air-13-silver", "label": "Silver" },
        { "id": "macbook-macbook-air-13-sky-blue", "label": "Sky Blue" },
        { "id": "macbook-macbook-air-13-starlight", "label": "Starlight" }
      ]
    }
  ]
}
```
