# 📦 Furniture Visualizer – Smart Region Detection

## 🚀 Feature Overview

User clicks on any furniture area → system detects region → applies sunmica only on that region.

---

## 🧠 Core Concept

- Polygon-based region detection
- Point-in-polygon algorithm
- Canvas masking + texture overlay

---

## 🏗️ Flow

User Click → Detect Region → Apply Mask → Apply Texture → Render

---

## 🧩 Region Structure

```json
{
  "regions": [
    {
      "id": "surface_1",
      "points": [
        [100, 100],
        [300, 100],
        [300, 400],
        [100, 400]
      ]
    }
  ]
}
```

---

## 🧪 Click Detection

```ts
function isPointInPolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0],
      yi = polygon[i][1];
    const xj = polygon[j][0],
      yj = polygon[j][1];

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }
  return inside;
}
```

---

## 🎨 Texture Apply

```ts
ctx.save();
ctx.beginPath();
// draw polygon
ctx.clip();

ctx.globalCompositeOperation = "multiply";
ctx.drawImage(texture, x, y, width, height);

ctx.restore();
```

---

## 🧱 Recommendation

Use Template-based approach first. Add AI later if needed.

---

## 📜 License

MIT
