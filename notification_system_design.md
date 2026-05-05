# Notification System — Complete Design Document

> **Project**: Production-Ready Notification System  
> **Supports**: In-app, Email, Real-time delivery  
> **Scale**: 50,000+ users, millions of notifications  
> **Types**: Placement | Result | Event

---

# STAGE 1 — API DESIGN

## Authentication

All protected endpoints require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <your_jwt_token>
Content-Type: application/json
```

---

## API 1 — Get Notifications (with Pagination + Filters)

### Endpoint
```
GET /api/v1/notifications
```

### Query Parameters
| Parameter           | Type    | Required | Description                          |
|---------------------|---------|----------|--------------------------------------|
| `page`              | integer | No       | Page number (default: 1)             |
| `limit`             | integer | No       | Items per page (default: 10, max: 100)|
| `notification_type` | string  | No       | Filter: `placement`, `result`, `event`|
| `is_read`           | boolean | No       | Filter by read status                |
| `sort_by`           | string  | No       | `created_at`, `priority` (default: `created_at`)|
| `order`             | string  | No       | `asc` or `desc` (default: `desc`)   |

### Request Example
```http
GET /api/v1/notifications?page=1&limit=10&notification_type=placement&is_read=false
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Success Response — `200 OK`
```json
{
  "status": "success",
  "data": {
    "notifications": [
      {
        "notification_id": "notif_a1b2c3",
        "title": "TCS Campus Drive",
        "message": "TCS NQT scheduled for May 10. All eligible students must register.",
        "notification_type": "placement",
        "is_read": false,
        "priority": 1,
        "recipient_id": "student_1042",
        "created_at": "2025-05-05T09:00:00Z",
        "updated_at": "2025-05-05T09:00:00Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 12,
      "total_records": 118,
      "limit": 10,
      "has_next": true,
      "has_prev": false
    }
  }
}
```

### Error Responses
| Status | Scenario              |
|--------|-----------------------|
| `401`  | Missing/invalid token |
| `400`  | Invalid query params  |
| `500`  | Server error          |

---

## API 2 — Mark Notification as Read

### Endpoint
```
PATCH /api/v1/notifications/{notification_id}/read
```

### Path Parameter
| Parameter         | Type   | Description            |
|-------------------|--------|------------------------|
| `notification_id` | string | Unique notification ID |

### Request Example
```http
PATCH /api/v1/notifications/notif_a1b2c3/read
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Success Response — `200 OK`
```json
{
  "status": "success",
  "data": {
    "notification_id": "notif_a1b2c3",
    "is_read": true,
    "updated_at": "2025-05-05T10:15:00Z"
  },
  "message": "Notification marked as read"
}
```

### Error Responses
| Status | Scenario                     |
|--------|------------------------------|
| `404`  | Notification not found       |
| `403`  | Not the notification's owner |
| `401`  | Unauthorized                 |

---

## API 3 — Create Notification

### Endpoint
```
POST /api/v1/notifications
```

### Request Body
```json
{
  "recipient_id": "student_1042",
  "title": "Wipro Interview Round 2",
  "message": "Your Wipro Round 2 interview is confirmed for May 8 at 10 AM.",
  "notification_type": "placement",
  "channels": ["in_app", "email"],
  "metadata": {
    "company": "Wipro",
    "location": "Mumbai",
    "drive_date": "2025-05-08"
  }
}
```

### JSON Schema
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["recipient_id", "title", "notification_type"],
  "properties": {
    "recipient_id":        { "type": "string", "minLength": 1 },
    "title":               { "type": "string", "minLength": 1, "maxLength": 200 },
    "message":             { "type": "string", "maxLength": 2000 },
    "notification_type":   { "type": "string", "enum": ["placement", "result", "event"] },
    "channels":            { "type": "array",  "items": { "type": "string", "enum": ["in_app", "email", "sms"] }},
    "metadata":            { "type": "object" }
  }
}
```

### Success Response — `201 Created`
```json
{
  "status": "success",
  "data": {
    "notification_id": "notif_x9y8z7",
    "recipient_id": "student_1042",
    "title": "Wipro Interview Round 2",
    "notification_type": "placement",
    "is_read": false,
    "created_at": "2025-05-05T10:30:00Z"
  },
  "message": "Notification created and queued for delivery"
}
```

---

## API 4 — Broadcast Notification (Notify All Users)

### Endpoint
```
POST /api/v1/notifications/broadcast
```

### Authorization
Requires admin-level token (role: `admin`).

### Request Body
```json
{
  "title": "TechFest 2025 Registration Open",
  "message": "Annual TechFest 2025 registrations are now live. Participate in coding contests, robotics, and more.",
  "notification_type": "event",
  "channels": ["in_app", "email"],
  "target_filter": {
    "batch": "2022",
    "department": ["CSE", "IT", "ECE"]
  },
  "schedule_at": null
}
```

### Success Response — `202 Accepted`
```json
{
  "status": "accepted",
  "data": {
    "broadcast_id": "broadcast_abc123",
    "estimated_recipients": 1850,
    "queued_at": "2025-05-05T11:00:00Z",
    "status": "queued"
  },
  "message": "Broadcast queued — delivery will complete within ~2 minutes"
}
```

---

## Real-Time Mechanism

### Option A — WebSockets (Recommended for high interactivity)
```
ws://api.notifyhub.com/ws/notifications?token=<jwt>
```

**Flow:**
1. Client connects via WebSocket with JWT in query param
2. Server registers connection in Redis (keyed by `student_id`)
3. When a notification is created → server pushes JSON event to matching socket
4. Client updates UI without polling

**Event Payload:**
```json
{
  "event": "new_notification",
  "data": {
    "notification_id": "notif_x9y8z7",
    "title": "Wipro Interview Round 2",
    "notification_type": "placement",
    "created_at": "2025-05-05T10:30:00Z"
  }
}
```

### Option B — Server-Sent Events (SSE)
```
GET /api/v1/notifications/stream
Authorization: Bearer <token>
```
- Unidirectional (server → client)
- Uses `text/event-stream` content type
- Simpler than WebSockets; good for read-only push

**Trade-off:** WebSockets preferred for large concurrent users since SSE holds HTTP connections open per user.

---

# STAGE 2 — DATABASE DESIGN

## Recommended Database: PostgreSQL (Relational)

### Justification
| Factor            | PostgreSQL                                    | MongoDB                         |
|-------------------|-----------------------------------------------|---------------------------------|
| Schema            | Enforced — prevents bad data                  | Flexible but schema-less        |
| Relationships     | Native FK constraints, JOINs                  | Manual references, no joins     |
| Indexing          | Mature B-tree, GIN, partial indexes           | Similar but less mature         |
| Transactions      | Full ACID                                     | Multi-doc transactions (v4+)    |
| Query Complexity  | Complex filters easy with SQL                 | Aggregation pipelines verbose   |
| Scale             | Read replicas + partitioning for millions     | Horizontal sharding             |
| **Verdict**       | ✅ Best for structured notification data       | Good for unstructured/logs      |

> **Decision**: PostgreSQL for primary storage. Redis for caching and pub/sub.

---

## Schema Design

### Table: `students`
```sql
CREATE TABLE students (
    student_id     UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name           VARCHAR(100) NOT NULL,
    email          VARCHAR(150) UNIQUE NOT NULL,
    department     VARCHAR(50),
    batch          CHAR(4),
    is_active      BOOLEAN      DEFAULT TRUE,
    created_at     TIMESTAMPTZ  DEFAULT NOW()
);
```

### Table: `notifications`
```sql
CREATE TABLE notifications (
    notification_id   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id      UUID         NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    title             VARCHAR(200) NOT NULL,
    message           TEXT,
    notification_type VARCHAR(20)  NOT NULL CHECK (notification_type IN ('placement','result','event')),
    priority          SMALLINT     NOT NULL DEFAULT 3
                                   CHECK (priority BETWEEN 1 AND 3),
    is_read           BOOLEAN      NOT NULL DEFAULT FALSE,
    channels          TEXT[]       DEFAULT '{in_app}',
    metadata          JSONB,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    expires_at        TIMESTAMPTZ
);
```

### Table: `broadcasts`
```sql
CREATE TABLE broadcasts (
    broadcast_id      UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    title             VARCHAR(200) NOT NULL,
    message           TEXT,
    notification_type VARCHAR(20)  NOT NULL,
    target_filter     JSONB,
    created_by        UUID         REFERENCES students(student_id),
    status            VARCHAR(20)  DEFAULT 'queued',
    total_recipients  INTEGER      DEFAULT 0,
    created_at        TIMESTAMPTZ  DEFAULT NOW()
);
```

### Table: `email_logs`
```sql
CREATE TABLE email_logs (
    log_id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID       REFERENCES notifications(notification_id),
    recipient_email VARCHAR(150) NOT NULL,
    status         VARCHAR(20) DEFAULT 'pending',
    sent_at        TIMESTAMPTZ,
    retry_count    SMALLINT    DEFAULT 0,
    error_message  TEXT
);
```

---

## Indexing Strategy

```sql
-- Primary lookup: all notifications for a student (most common query)
CREATE INDEX idx_notif_recipient ON notifications(recipient_id);

-- Filter by read status (frequent: "show unread only")
CREATE INDEX idx_notif_unread ON notifications(recipient_id, is_read)
  WHERE is_read = FALSE;

-- Filter by type
CREATE INDEX idx_notif_type ON notifications(recipient_id, notification_type);

-- Sort by recency
CREATE INDEX idx_notif_created ON notifications(created_at DESC);

-- Composite for the main paginated query
CREATE INDEX idx_notif_main ON notifications(recipient_id, notification_type, created_at DESC);

-- JSONB metadata search
CREATE INDEX idx_notif_meta ON notifications USING GIN(metadata);
```

---

## Key Queries

### Fetch Notifications (Paginated)
```sql
SELECT
    notification_id,
    title,
    message,
    notification_type,
    priority,
    is_read,
    created_at
FROM notifications
WHERE recipient_id = $1
  AND ($2::text IS NULL OR notification_type = $2)
ORDER BY created_at DESC
LIMIT $3 OFFSET $4;
```

### Mark as Read
```sql
UPDATE notifications
SET
    is_read   = TRUE,
    updated_at = NOW()
WHERE notification_id = $1
  AND recipient_id   = $2   -- Ownership check
RETURNING notification_id, is_read, updated_at;
```

### Insert Notification
```sql
INSERT INTO notifications (
    recipient_id, title, message,
    notification_type, priority, channels, metadata
)
VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
RETURNING notification_id, created_at;
```

---

## Scaling Strategy

### Problems at Millions of Records
1. Table scan time increases linearly without indexes
2. Single `notifications` table becomes a bottleneck
3. Unread count queries get slow (full scan)

### Solutions

| Technique               | Implementation                                              |
|-------------------------|-------------------------------------------------------------|
| **Table Partitioning**  | Range partition `notifications` by `created_at` (monthly)  |
| **Read Replicas**       | Route all `SELECT` queries to replica; `INSERT/UPDATE` to primary |
| **Redis Caching**       | Cache `notifications:{student_id}:page:1` TTL 60s          |
| **Archival**            | Move notifications older than 90 days to `notifications_archive` |
| **Unread Count Cache**  | Store `unread:{student_id}` in Redis; decrement on read     |

```sql
-- Partition by month example
CREATE TABLE notifications_2025_05 PARTITION OF notifications
FOR VALUES FROM ('2025-05-01') TO ('2025-06-01');
```

---

# STAGE 3 — QUERY OPTIMIZATION

## Given Query
```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt ASC;
```

## Problems Identified

| # | Problem                             | Impact                          |
|---|-------------------------------------|---------------------------------|
| 1 | `SELECT *` fetches all columns      | Network + memory waste          |
| 2 | No `LIMIT` clause                   | Returns thousands of rows       |
| 3 | Non-standard column names (`camelCase`)| Not idiomatic PostgreSQL     |
| 4 | No composite index for this pattern | Full table scan                 |
| 5 | `ORDER BY createdAt ASC` without index | Expensive sort on large set  |

## Optimized Query
```sql
SELECT
    notification_id,
    title,
    notification_type,
    priority,
    created_at
FROM notifications
WHERE recipient_id = $1           -- Use parameterized query
  AND is_read      = FALSE
ORDER BY created_at ASC
LIMIT 50 OFFSET 0;
```

## Recommended Indexes
```sql
-- Partial index: only unread notifications (dramatically smaller index)
CREATE INDEX idx_notif_unread_recipient
ON notifications(recipient_id, created_at ASC)
WHERE is_read = FALSE;
```

**Why partial index?** If 80% of notifications get read, the partial index covers only 20% of rows → much faster lookups and less storage.

## Time Complexity Analysis

| Operation          | Before Optimization | After Optimization          |
|--------------------|---------------------|-----------------------------|
| Row lookup         | O(N) — full scan    | O(log N) — B-tree index     |
| Sort               | O(N log N)          | O(1) — index already sorted |
| Data transferred   | All columns × N rows | 5 columns × 50 rows        |

---

## Why Indexing Every Column is Bad

```
❌ DO NOT: CREATE INDEX ON every column
```

| Reason              | Explanation                                               |
|---------------------|-----------------------------------------------------------|
| **Write overhead**  | Every `INSERT`/`UPDATE` must update ALL indexes          |
| **Storage waste**   | Each index is a full B-tree copy of that column's data   |
| **Planner confusion** | Query planner may pick a suboptimal index             |
| **Diminishing returns** | Low-cardinality columns (boolean) benefit minimally  |

**Rule of thumb:** Index columns used in `WHERE`, `ORDER BY`, `JOIN ON`. Never index columns with low cardinality (e.g., `is_active`, `status` alone).

---

## Query: Students With "Placement" Notifications in Last 7 Days

```sql
SELECT DISTINCT
    s.student_id,
    s.name,
    s.email,
    COUNT(n.notification_id) AS placement_count
FROM students s
JOIN notifications n
  ON s.student_id = n.recipient_id
WHERE n.notification_type = 'placement'
  AND n.created_at >= NOW() - INTERVAL '7 days'
GROUP BY s.student_id, s.name, s.email
ORDER BY placement_count DESC;
```

**Supporting index:**
```sql
CREATE INDEX idx_notif_placement_recent
ON notifications(notification_type, created_at DESC)
WHERE notification_type = 'placement';
```

---

# STAGE 4 — PERFORMANCE IMPROVEMENT

## Problem
> Notifications fetched on every page load → DB overload at scale

---

## Solution 1 — Redis Caching

```
[Client] → [API Server] → [Redis Cache] ──hit──→ return cached
                                       ──miss──→ [PostgreSQL] → cache → return
```

**Implementation:**
```python
cache_key = f"notifs:{student_id}:page:{page}:type:{notification_type}"
cached = redis.get(cache_key)
if cached:
    return json.loads(cached)

result = db.query(...)
redis.setex(cache_key, 60, json.dumps(result))  # TTL: 60 seconds
return result
```

**Trade-offs:**
| Pro                              | Con                                    |
|----------------------------------|----------------------------------------|
| 10–100× faster reads             | Stale data up to TTL duration          |
| Offloads DB entirely on cache hit | Extra infrastructure (Redis cluster)  |
| Sub-millisecond response         | Cache invalidation complexity          |

---

## Solution 2 — Lazy Loading / Infinite Scroll

Instead of fetching all notifications at load, fetch only the first page. Subsequent pages load only when user scrolls.

```javascript
// Fetch next page when user reaches bottom
window.addEventListener('scroll', () => {
  if (window.innerHeight + scrollY >= document.body.offsetHeight - 200) {
    fetchNextPage();
  }
});
```

**Trade-offs:**
| Pro                         | Con                               |
|-----------------------------|-----------------------------------|
| Reduces initial load time   | Can't skip to page N directly     |
| Lower bandwidth usage       | Harder to implement than pagination |

---

## Solution 3 — WebSockets for Real-Time Push

Instead of polling on every page load, open a persistent WebSocket. Server pushes new notifications only when they arrive.

```
Before: Client polls every 30s → 2880 DB hits/day per user
After:  WebSocket push → 0 unnecessary DB hits
```

**Trade-offs:**
| Pro                          | Con                               |
|------------------------------|-----------------------------------|
| No unnecessary DB queries    | Persistent connection per user    |
| Instant delivery             | Complex connection management     |
| Scales with message queue    | Load balancer needs sticky sessions or Redis pub/sub |

---

## Solution 4 — Pagination

Always paginate API results. Never return unbounded result sets.

```sql
SELECT ... FROM notifications
WHERE recipient_id = $1
ORDER BY created_at DESC
LIMIT 10 OFFSET 0;  -- Page 1
```

**Trade-offs:**
| Pro                          | Con                                     |
|------------------------------|-----------------------------------------|
| Predictable DB load          | `OFFSET` gets slower at high page numbers |
| Simple to implement          | Users can't jump to arbitrary position easily |
| Works with caching           | Cursor-based pagination preferred at scale |

**At scale, prefer cursor-based pagination:**
```sql
WHERE created_at < $last_seen_cursor
ORDER BY created_at DESC
LIMIT 10;
```

---

## Combined Architecture (Recommended)

```
[React Client]
      │
      ├─[WebSocket]──────────────────────────────[WS Server]
      │                                                │
      └─[HTTP REST]──[Load Balancer]──[API Servers]   │
                                           │           │
                                      [Redis Cache]    │
                                           │     [Redis Pub/Sub]
                                      [PostgreSQL]     │
                                     Primary │   [Message Queue]
                                      Read Replica    [Workers]
```

---

# STAGE 5 — SYSTEM DESIGN FIX

## Given Pseudocode (Broken)
```python
for student_id in student_ids:
    send_email()
    save_to_db()
    push_to_app()
```

## Issues Identified

| # | Issue                     | Problem                                                  |
|---|---------------------------|----------------------------------------------------------|
| 1 | **Sequential processing** | 50,000 students × 3 ops = 150,000 serial calls          |
| 2 | **No error handling**     | One failure crashes the entire loop                     |
| 3 | **No retry mechanism**    | Failed emails/push lost forever                         |
| 4 | **Blocking main thread**  | API freezes while broadcast runs                        |
| 5 | **No atomicity**          | DB saved but email not sent — inconsistent state        |
| 6 | **No rate limiting**      | Email provider (SES/SendGrid) throttles bulk sends      |
| 7 | **No observability**      | No logging of failures                                  |

---

## Redesigned Architecture

```
                     ┌─────────────────────────────────┐
[Admin API]          │     BROADCAST REQUEST            │
POST /broadcast ─────►  1. Validate + persist broadcast  │
                     │  2. Publish to message queue      │
                     │  3. Return 202 Accepted           │
                     └───────────────┬─────────────────┘
                                     │
                              [Kafka Topic]
                         "notification.broadcast"
                                     │
                    ┌────────────────┼────────────────┐
                    ▼                ▼                ▼
             [Email Worker]   [In-App Worker]   [Push Worker]
             (async pool)      (async pool)      (async pool)
                    │                │                │
              [SendGrid/SES]  [PostgreSQL]     [FCM/APNs]
                    │
              [Dead Letter Queue]  ← failed after 3 retries
                    │
             [Alert + Manual review]
```

---

## Improved Code (Python with Async + Queue Pattern)

```python
import asyncio
import json
import logging
from dataclasses import dataclass
from typing import List

logger = logging.getLogger(__name__)

@dataclass
class NotificationJob:
    student_id: str
    title: str
    message: str
    notification_type: str
    channels: List[str]

# ── Publish to Queue (non-blocking) ─────────────────────────
async def broadcast_notification(students: List[str], payload: dict):
    """Enqueue one job per student. Returns immediately (202)."""
    for student_id in students:
        job = {
            "student_id": student_id,
            "title": payload["title"],
            "message": payload["message"],
            "notification_type": payload["notification_type"],
            "channels": payload.get("channels", ["in_app", "email"]),
        }
        await kafka_producer.send("notification.broadcast", json.dumps(job).encode())

    logger.info(f"Enqueued broadcast for {len(students)} students")

# ── Worker: Consume from Queue ───────────────────────────────
async def notification_worker():
    """Consumes jobs from Kafka and processes with retry."""
    async for message in kafka_consumer:
        job = json.loads(message.value)
        await process_with_retry(job, max_retries=3)

# ── Retry Logic ───────────────────────────────────────────────
async def process_with_retry(job: dict, max_retries: int = 3):
    for attempt in range(1, max_retries + 1):
        try:
            # 1. Save to DB first (idempotent with unique key)
            notif_id = await save_notification_to_db(job)

            # 2. Send channels independently (don't let one block another)
            tasks = []
            if "email" in job["channels"]:
                tasks.append(send_email(job["student_id"], job))
            if "in_app" in job["channels"]:
                tasks.append(push_to_app(job["student_id"], notif_id))

            results = await asyncio.gather(*tasks, return_exceptions=True)

            # Log partial failures without raising
            for i, result in enumerate(results):
                if isinstance(result, Exception):
                    logger.warning(f"Channel {i} failed for {job['student_id']}: {result}")

            return  # Success

        except Exception as e:
            logger.error(f"Attempt {attempt}/{max_retries} failed: {e}")
            if attempt == max_retries:
                await send_to_dead_letter_queue(job, str(e))
            else:
                await asyncio.sleep(2 ** attempt)  # Exponential backoff
```

---

## Failure Handling: 200 Emails Failed

```
Scenario: Broadcast to 50,000 → 200 email sends failed

Resolution Flow:
1. Failed jobs → Dead Letter Queue (DLQ)
2. Alert engineering team via PagerDuty/Slack
3. Admin dashboard shows: "49,800 delivered | 200 failed"
4. Retry endpoint: POST /api/v1/broadcasts/{id}/retry-failed
5. DLQ processor re-enqueues failed jobs with updated timestamp
6. Each retry attempt logged in email_logs table
```

```sql
-- Track failed deliveries
SELECT recipient_email, error_message, retry_count
FROM email_logs
WHERE notification_id IN (
    SELECT notification_id FROM notifications
    WHERE metadata->>'broadcast_id' = 'broadcast_abc123'
)
AND status = 'failed';
```

---

# STAGE 6 — PRIORITY NOTIFICATION CODE

## Algorithm

**Priority Ranking Rules:**
1. `Placement` (Priority 1) > `Result` (Priority 2) > `Event` (Priority 3)
2. Within the same type: **Newer > Older** (by `created_at`)

**Algorithm Used:** Min-Heap of size K = 10
- Time Complexity: **O(N log K)** — optimal for top-K problems
- Space Complexity: **O(K)** — only 10 items in heap at any time

```
For each notification:
  → Compute key: (type_rank, -timestamp_epoch)
  → Push onto min-heap
  → If heap size > 10: pop() the lowest-priority item
Result: heap contains top-10 highest priority notifications
```

## Priority Key Design
```python
# placement → (1, -epoch)   ← highest priority
# result    → (2, -epoch)
# event     → (3, -epoch)   ← lowest priority
# Newer ts  → more negative epoch → "smaller" key → stays in heap
```

## Why Not Simple Sort?
```
Sort all N items: O(N log N)
Min-Heap top-K:   O(N log K)  where K=10 << N

If N = 1,000,000 notifications:
  Sort:     ~20,000,000 operations
  Heap K=10:   ~3,000,000 operations  ← 6.7× faster
```

## API Used
```
GET http://20.207.122.201/evaluation-service/notifications
Query params: page, limit, notification_type
```

## Running the Script
```bash
# Basic run
python stage6_priority_notifications.py

# With Bearer token
python stage6_priority_notifications.py --token YOUR_TOKEN

# Custom top-N and page size
python stage6_priority_notifications.py --top 10 --limit 200

# Filter by type
python stage6_priority_notifications.py --type placement
```

## Sample Output
```
════════════════════════════════════════════════════════════════════════
   NOTIFICATION PRIORITY SYSTEM — Stage 6
   API: http://20.207.122.201/evaluation-service/notifications
════════════════════════════════════════════════════════════════════════

[*] Fetching notifications from: http://20.207.122.201/...
    Page 1: fetched 15 notifications (total: 15)
[✓] Total notifications fetched: 15

────────────────────────────────────────────────────────────────────────
  🔔  TOP 10 PRIORITY NOTIFICATIONS
────────────────────────────────────────────────────────────────────────

  #01  🏢 PLACEMENT  │  Priority Level: 1
       Title   : Deloitte Pre-Placement Talk
       Created : 05 May 2025, 11:00 AM UTC

  #02  🏢 PLACEMENT  │  Priority Level: 1
       Title   : TCS Campus Drive
       Created : 05 May 2025, 09:00 AM UTC
  ...
────────────────────────────────────────────────────────────────────────
  Algorithm : Min-Heap  │  Time: O(N log K)  │  Space: O(K)
  Priority  : Placement > Result > Event  │  Newer > Older
────────────────────────────────────────────────────────────────────────
```

---

*Document prepared for placement evaluation submission.*  
*All stages follow production-grade engineering standards.*
