"""
Stage 6 — Priority Notification Fetcher
========================================
Fetches notifications from the evaluation service API,
computes priority based on:
    Type Priority  : Placement (1) > Result (2) > Event (3)
    Recency        : Newer notifications rank higher within same type
Outputs the Top 10 notifications sorted by priority.

Approach : Min-Heap of size 10 → O(N log K) time, O(K) space
           where N = total notifications, K = 10

Usage:
    python stage6_priority_notifications.py
    python stage6_priority_notifications.py --token YOUR_BEARER_TOKEN
    python stage6_priority_notifications.py --limit 200 --top 10
"""

import heapq
import argparse
import sys
from datetime import datetime, timezone
from typing import List, Dict, Optional, Tuple

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
API_BASE_URL = "http://20.207.122.201/evaluation-service/notifications"

# Priority map — lower integer = higher priority
TYPE_PRIORITY: Dict[str, int] = {
    "placement": 1,
    "result": 2,
    "event": 3,
}

# ---------------------------------------------------------------------------
# Dependency check (requests is stdlib-free alternative fallback)
# ---------------------------------------------------------------------------
try:
    import requests
    HTTP_LIB = "requests"
except ImportError:
    import urllib.request
    import urllib.error
    import json as _json
    HTTP_LIB = "urllib"


# ---------------------------------------------------------------------------
# API Client
# ---------------------------------------------------------------------------
def fetch_notifications(
    token: Optional[str] = None,
    page_limit: int = 100,
    notification_type: Optional[str] = None,
) -> List[Dict]:
    """
    Fetch all notifications from the API using pagination.
    Returns a flat list of all notification dicts.

    Args:
        token          : Bearer token for Authorization header (optional)
        page_limit     : Records per API page request (max 100)
        notification_type : Filter by type (optional)

    Returns:
        List of notification dicts
    """
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    all_notifications: List[Dict] = []
    page = 1

    print(f"[*] Fetching notifications from: {API_BASE_URL}")

    while True:
        params = {"page": page, "limit": page_limit}
        if notification_type:
            params["notification_type"] = notification_type

        # Build URL with query params
        query_string = "&".join(f"{k}={v}" for k, v in params.items())
        url = f"{API_BASE_URL}?{query_string}"

        try:
            if HTTP_LIB == "requests":
                resp = requests.get(url, headers=headers, timeout=10)
                resp.raise_for_status()
                payload = resp.json()
            else:
                req = urllib.request.Request(url, headers=headers)
                with urllib.request.urlopen(req, timeout=10) as r:
                    payload = _json.loads(r.read().decode())

        except Exception as e:
            print(f"[!] API Error on page {page}: {e}")
            # If first page fails completely, exit
            if page == 1:
                print("[!] Could not reach API. Using sample data for demonstration.")
                return _get_sample_data()
            break

        # Handle both wrapped {"data": [...]} and raw [...] response formats
        if isinstance(payload, list):
            batch = payload
            has_more = len(batch) == page_limit
        elif isinstance(payload, dict):
            # Try common wrapper keys
            batch = (
                payload.get("data")
                or payload.get("notifications")
                or payload.get("results")
                or []
            )
            # Check pagination info
            pagination = payload.get("pagination", {})
            has_more = pagination.get("has_next", False) if pagination else (
                len(batch) == page_limit
            )
        else:
            batch = []
            has_more = False

        if not batch:
            break

        all_notifications.extend(batch)
        print(f"    Page {page}: fetched {len(batch)} notifications (total so far: {len(all_notifications)})")

        if not has_more:
            break
        page += 1

    print(f"[✓] Total notifications fetched: {len(all_notifications)}\n")
    return all_notifications


def _get_sample_data() -> List[Dict]:
    """
    Sample data for offline demonstration when API is unreachable.
    Mirrors the schema defined in Stage 1.
    """
    return [
        {"notification_id": "notif_001", "title": "TCS Campus Drive",            "notification_type": "placement", "created_at": "2025-05-05T09:00:00Z", "message": "TCS drive scheduled for May 10."},
        {"notification_id": "notif_002", "title": "Infosys Shortlist",            "notification_type": "placement", "created_at": "2025-05-04T08:00:00Z", "message": "You are shortlisted for Infosys."},
        {"notification_id": "notif_003", "title": "Wipro Interview Round 2",      "notification_type": "placement", "created_at": "2025-05-03T07:00:00Z", "message": "Round 2 interview on May 8."},
        {"notification_id": "notif_004", "title": "Sem 6 Results Published",      "notification_type": "result",    "created_at": "2025-05-05T10:00:00Z", "message": "Semester 6 results are out."},
        {"notification_id": "notif_005", "title": "Sem 5 Results Published",      "notification_type": "result",    "created_at": "2025-05-01T10:00:00Z", "message": "Semester 5 results are out."},
        {"notification_id": "notif_006", "title": "Backlog Result Announcement",  "notification_type": "result",    "created_at": "2025-04-28T10:00:00Z", "message": "Backlog exam results published."},
        {"notification_id": "notif_007", "title": "TechFest 2025 Registration",   "notification_type": "event",     "created_at": "2025-05-05T06:00:00Z", "message": "Register for TechFest 2025."},
        {"notification_id": "notif_008", "title": "Hackathon — Team Submission",  "notification_type": "event",     "created_at": "2025-05-04T06:00:00Z", "message": "Submit your hackathon team by May 9."},
        {"notification_id": "notif_009", "title": "Sports Day Announcement",      "notification_type": "event",     "created_at": "2025-05-02T06:00:00Z", "message": "Sports Day on May 20."},
        {"notification_id": "notif_010", "title": "Annual Fest Registration",     "notification_type": "event",     "created_at": "2025-04-30T06:00:00Z", "message": "Register for the annual fest."},
        {"notification_id": "notif_011", "title": "Accenture Walk-in Drive",      "notification_type": "placement", "created_at": "2025-05-02T09:00:00Z", "message": "Walk-in drive at Accenture on May 7."},
        {"notification_id": "notif_012", "title": "Cognizant Offer Letter",       "notification_type": "placement", "created_at": "2025-04-29T09:00:00Z", "message": "Your Cognizant offer letter is ready."},
        {"notification_id": "notif_013", "title": "Lab Exam Result",              "notification_type": "result",    "created_at": "2025-05-03T10:00:00Z", "message": "Lab exam results published."},
        {"notification_id": "notif_014", "title": "Workshop on AI/ML",            "notification_type": "event",     "created_at": "2025-05-05T07:00:00Z", "message": "AI/ML workshop on May 15."},
        {"notification_id": "notif_015", "title": "Deloitte Pre-Placement Talk",  "notification_type": "placement", "created_at": "2025-05-05T11:00:00Z", "message": "PPT with Deloitte team at 3 PM today."},
    ]


# ---------------------------------------------------------------------------
# Priority Engine
# ---------------------------------------------------------------------------
def _parse_timestamp(ts_str: str) -> datetime:
    """Parse ISO 8601 timestamp to UTC-aware datetime."""
    ts_str = ts_str.rstrip("Z")
    if "+" in ts_str or ts_str.count("-") > 2:
        # Already has timezone info
        try:
            return datetime.fromisoformat(ts_str)
        except ValueError:
            pass
    try:
        dt = datetime.strptime(ts_str, "%Y-%m-%dT%H:%M:%S")
    except ValueError:
        try:
            dt = datetime.strptime(ts_str, "%Y-%m-%d")
        except ValueError:
            dt = datetime.utcnow()
    return dt.replace(tzinfo=timezone.utc)


def compute_priority_key(notification: Dict) -> Tuple[int, float]:
    """
    Compute a sortable priority key for a notification.

    Returns a tuple (type_priority, -timestamp_epoch) where:
      - Lower type_priority  = higher importance (placement=1, result=2, event=3)
      - More negative epoch  = newer timestamp = higher importance

    Min-heap pops the "smallest" key first.
    For our top-10 max-priority problem:
      - We want to KEEP high-priority items → we REMOVE lowest-priority items
      - So we build a min-heap and pop when size > K
    """
    ntype = notification.get("notification_type", "event").lower().strip()
    type_rank = TYPE_PRIORITY.get(ntype, 99)  # Unknown types → lowest priority

    ts_raw = (
        notification.get("created_at")
        or notification.get("timestamp")
        or notification.get("createdAt")
        or "2000-01-01T00:00:00Z"
    )
    ts_epoch = _parse_timestamp(str(ts_raw)).timestamp()

    # Negate epoch so newer = smaller value (min-heap friendly for recency)
    return (type_rank, -ts_epoch)


def get_top_n_priority(
    notifications: List[Dict], top_n: int = 10
) -> List[Dict]:
    """
    Extract the top_n highest-priority notifications using a min-heap.

    Algorithm:
        - Maintain a min-heap of size top_n
        - Heap key = (type_rank, -epoch)  ← "worst" of the kept set stays at top
        - For each notification:
            - Push onto heap
            - If heap size > top_n: pop the lowest-priority item
        - Result is the top_n items (reversed for descending priority order)

    Time Complexity : O(N log K)  where N = total notifications, K = top_n
    Space Complexity: O(K)
    """
    # Each heap entry: (priority_key_tuple, index, notification_dict)
    # index breaks ties deterministically
    heap: List[Tuple] = []

    for idx, notif in enumerate(notifications):
        key = compute_priority_key(notif)
        entry = (key, idx, notif)
        heapq.heappush(heap, entry)
        if len(heap) > top_n:
            heapq.heappop(heap)  # Remove lowest-priority item

    # Sort remaining items: best priority first (reverse of heap order)
    top_items = sorted(heap, key=lambda x: x[0])
    return [item[2] for item in top_items]


# ---------------------------------------------------------------------------
# Display
# ---------------------------------------------------------------------------
BADGE_MAP = {
    "placement": "🏢 PLACEMENT",
    "result":    "📊 RESULT",
    "event":     "📅 EVENT",
}

SEPARATOR = "─" * 72


def display_results(top_notifications: List[Dict]) -> None:
    """Pretty-print the top N notifications."""
    print(SEPARATOR)
    print(f"  🔔  TOP {len(top_notifications)} PRIORITY NOTIFICATIONS")
    print(SEPARATOR)

    for rank, notif in enumerate(top_notifications, start=1):
        ntype   = notif.get("notification_type", "event").lower()
        badge   = BADGE_MAP.get(ntype, f"[{ntype.upper()}]")
        title   = notif.get("title", "No Title")
        message = notif.get("message", "")
        notif_id = notif.get("notification_id", notif.get("id", "N/A"))
        ts_raw  = notif.get("created_at") or notif.get("timestamp") or notif.get("createdAt", "N/A")

        # Format timestamp
        try:
            ts_fmt = _parse_timestamp(str(ts_raw)).strftime("%d %b %Y, %I:%M %p UTC")
        except Exception:
            ts_fmt = str(ts_raw)

        type_rank = TYPE_PRIORITY.get(ntype, 99)

        print(f"\n  #{rank:02d}  {badge}  │  Priority Level: {type_rank}")
        print(f"       ID      : {notif_id}")
        print(f"       Title   : {title}")
        if message:
            # Truncate long messages
            msg_display = message if len(message) <= 80 else message[:77] + "..."
            print(f"       Message : {msg_display}")
        print(f"       Created : {ts_fmt}")

    print(f"\n{SEPARATOR}")
    print("  Algorithm : Min-Heap  │  Time: O(N log K)  │  Space: O(K)")
    print(f"  Priority  : Placement > Result > Event  │  Newer > Older")
    print(SEPARATOR)


# ---------------------------------------------------------------------------
# CLI Entry Point
# ---------------------------------------------------------------------------
def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Fetch and rank top-N notifications by priority from the Evaluation Service API."
    )
    parser.add_argument(
        "--token", "-t",
        type=str, default=None,
        help="Bearer token for API authentication (optional)"
    )
    parser.add_argument(
        "--limit", "-l",
        type=int, default=100,
        help="Notifications to fetch per API page (default: 100)"
    )
    parser.add_argument(
        "--top", "-n",
        type=int, default=10,
        help="Number of top-priority notifications to display (default: 10)"
    )
    parser.add_argument(
        "--type",
        type=str, default=None,
        choices=["placement", "result", "event"],
        help="Filter by notification type (optional)"
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    print("\n" + "═" * 72)
    print("   NOTIFICATION PRIORITY SYSTEM — Stage 6")
    print("   API: " + API_BASE_URL)
    print("═" * 72 + "\n")

    # Step 1: Fetch all notifications from API
    notifications = fetch_notifications(
        token=args.token,
        page_limit=args.limit,
        notification_type=args.type,
    )

    if not notifications:
        print("[!] No notifications found. Exiting.")
        sys.exit(0)

    # Step 2: Compute top-N by priority using min-heap
    print(f"[*] Computing top {args.top} notifications by priority...")
    top_notifications = get_top_n_priority(notifications, top_n=args.top)

    # Step 3: Display results
    display_results(top_notifications)


if __name__ == "__main__":
    main()
