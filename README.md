# 🔔 NotifyHub — Production-Ready Notification System

A complete placement evaluation project covering API design, database schema,
query optimization, system architecture, and a full-stack implementation.

---

## 📁 Project Structure

```
Project/
├── notification_system_design.md     ← Stages 1–6 design document
├── stage6_priority_notifications.py  ← Stage 6: Priority fetcher (Python)
├── README.md                         ← This file
└── notification-frontend/            ← Stage 7: React frontend
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css                 ← Full design system (no frameworks)
        ├── components/
        │   ├── Header.jsx
        │   ├── FilterBar.jsx
        │   ├── NotificationCard.jsx
        │   ├── Pagination.jsx
        │   ├── SkeletonLoader.jsx
        │   └── StatsRow.jsx
        └── hooks/
            └── useNotifications.js
```

---

## ⚙️ Stage 6 — Python Priority Fetcher

### Requirements
- Python 3.8+
- `requests` library (optional — falls back to `urllib` if not installed)

### Install (optional)
```bash
pip install requests
```

### Run
```bash
# From the Project root directory:
python stage6_priority_notifications.py
```

### Options
```bash
# With authentication token
python stage6_priority_notifications.py --token YOUR_BEARER_TOKEN

# Change results count
python stage6_priority_notifications.py --top 10 --limit 200

# Filter by notification type
python stage6_priority_notifications.py --type placement

# Full help
python stage6_priority_notifications.py --help
```

### What it does
1. Fetches all notifications from `http://20.207.122.201/evaluation-service/notifications`
2. Handles pagination automatically
3. Computes priority: **Placement > Result > Event**, **Newer > Older**
4. Uses a **Min-Heap (O(N log K))** to find top 10 efficiently
5. Prints a formatted ranked list

---

## 🌐 Stage 7 — React Frontend

### Requirements
- Node.js 18+
- npm 9+

### Install & Run
```bash
# Navigate to the frontend directory
cd notification-frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open your browser at: **http://localhost:5173**

### Build for Production
```bash
npm run build
npm run preview
```

### Features
- **Filter by type**: All / Placement / Result / Event
- **Priority sort toggle**: Placement → Result → Event (newest first)
- **Pagination**: Navigate pages + per-page count selector
- **Stats row**: Live counts per notification type
- **Skeleton loading**: Animated placeholders while fetching
- **Responsive**: Mobile + desktop layouts
- **Fallback data**: Works offline with rich sample dataset
- **Pure CSS**: No Tailwind, Material UI, or Bootstrap

### API Used
```
GET http://20.207.122.201/evaluation-service/notifications
Query params: page, limit, notification_type
```

---

## 📄 Documentation

All technical design (Stages 1–6) is in:
```
notification_system_design.md
```

Covers:
- Stage 1: REST API design with JSON schemas
- Stage 2: PostgreSQL schema + indexing + scaling
- Stage 3: Query optimization + complexity analysis
- Stage 4: Caching, lazy loading, WebSockets, pagination
- Stage 5: Message queue architecture + failure handling
- Stage 6: Priority algorithm explanation + usage

---

## 🔑 Key Technical Decisions

| Area              | Choice                 | Reason                                        |
|-------------------|------------------------|-----------------------------------------------|
| Database          | PostgreSQL             | ACID, complex filters, mature indexing        |
| Cache             | Redis                  | Sub-ms reads, pub/sub for WebSockets          |
| Message Queue     | Kafka / RabbitMQ       | Async broadcast, retry, dead letter queue     |
| Real-time         | WebSockets             | Bidirectional, scales with Redis pub/sub      |
| Priority Algorithm| Min-Heap O(N log K)    | Faster than sort for top-K problems           |
| Frontend CSS      | Vanilla CSS            | Full control, no framework dependency         |
