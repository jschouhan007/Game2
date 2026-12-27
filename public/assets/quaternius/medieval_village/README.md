# Quaternius — Medieval Village MegaKit (CC0)

Drop `.glb` or `.gltf` files from the free **Standard** download of **Medieval Village MegaKit** here:
- Pack page: https://quaternius.com/packs/medievalvillagemegakit.html
- Free download (no account required): https://quaternius.itch.io/medieval-village-megakit
  Click **Download Now** -> **No thanks, just take me to the downloads**.

Then list any models you want rendered in `manifest.json` under `"models"`, for example:
```json
{
  "source": "https://quaternius.com/packs/medievalvillagemegakit.html",
  "license": "CC0 1.0 Public Domain",
  "models": [
    { "file": "Barrel.glb", "world": "welcome_garden", "x": -3.2, "z": -2.0, "h": 0.9, "rotY": 0.4 }
  ]
}
```
