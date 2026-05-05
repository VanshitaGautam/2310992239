/**
 * useNotifications — Custom hook
 * Fetches notifications from the Evaluation Service API.
 * Supports pagination, type filtering, and priority sorting.
 */

import { useState, useEffect, useCallback, useRef } from 'react';

const API_BASE = 'http://20.207.122.201/evaluation-service/notifications';

// Priority weight for client-side sorting
const TYPE_PRIORITY = { placement: 1, result: 2, event: 3 };

function parsePriority(type) {
  return TYPE_PRIORITY[(type || '').toLowerCase()] ?? 99;
}

function parseTimestamp(ts) {
  if (!ts) return 0;
  const d = new Date(ts);
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

/**
 * Sort notifications by: type priority ASC, then created_at DESC (newer first).
 */
function sortByPriority(list) {
  return [...list].sort((a, b) => {
    const pa = parsePriority(a.notification_type || a.type);
    const pb = parsePriority(b.notification_type || b.type);
    if (pa !== pb) return pa - pb;
    return parseTimestamp(b.created_at || b.createdAt) - parseTimestamp(a.created_at || a.createdAt);
  });
}

export function useNotifications({ page, limit, notificationType, sortByPriorityFlag }) {
  const [notifications, setNotifications] = useState([]);
  const [total, setTotal]                 = useState(0);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState(null);
  const abortRef                          = useRef(null);

  const fetchData = useCallback(async () => {
    // Cancel previous in-flight request
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({ page, limit });
      if (notificationType && notificationType !== 'all') {
        params.set('notification_type', notificationType);
      }

      const res = await fetch(`${API_BASE}?${params.toString()}`, {
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
      });

      if (!res.ok) {
        // On auth error or server error fall back to rich sample data
        throw new Error(`API responded with ${res.status}`);
      }

      const payload = await res.json();

      // Normalise response shape — handle both array and wrapped object
      let items = [];
      let totalCount = 0;

      if (Array.isArray(payload)) {
        items      = payload;
        totalCount = payload.length;
      } else if (payload?.data) {
        items      = Array.isArray(payload.data) ? payload.data : payload.data?.notifications ?? [];
        totalCount = payload.data?.pagination?.total_records ?? payload.total ?? items.length;
      } else if (payload?.notifications) {
        items      = payload.notifications;
        totalCount = payload.total ?? items.length;
      } else {
        items = [];
      }

      // Apply client-side priority sort if requested
      const result = sortByPriorityFlag ? sortByPriority(items) : items;
      setNotifications(result);
      setTotal(totalCount);

    } catch (err) {
      if (err.name === 'AbortError') return; // Cancelled — not an error

      // ── Fallback: rich sample dataset ─────────────────────
      console.warn('[useNotifications] API unavailable, using sample data:', err.message);
      const sample = getSampleData(notificationType);
      const paginated = sample.slice((page - 1) * limit, page * limit);
      const result    = sortByPriorityFlag ? sortByPriority(paginated) : paginated;
      setNotifications(result);
      setTotal(sample.length);
      setError('Live API unreachable — showing sample data.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, notificationType, sortByPriorityFlag]);

  useEffect(() => {
    fetchData();
    return () => { if (abortRef.current) abortRef.current.abort(); };
  }, [fetchData]);

  return { notifications, total, loading, error, refetch: fetchData };
}

// ── Sample Data (mirrors Stage 1 schema) ──────────────────────────────────
function getSampleData(typeFilter) {
  const all = [
    { notification_id: 'notif_s01', title: 'Deloitte Pre-Placement Talk',    notification_type: 'placement', is_read: false, created_at: '2025-05-05T11:00:00Z', message: 'Deloitte PPT scheduled today at 3 PM in Seminar Hall A. All eligible students must attend.' },
    { notification_id: 'notif_s02', title: 'TCS NQT — Registration Open',    notification_type: 'placement', is_read: false, created_at: '2025-05-05T09:30:00Z', message: 'TCS National Qualifier Test registrations are now open. Last date: May 12, 2025.' },
    { notification_id: 'notif_s03', title: 'Infosys Shortlist Announced',     notification_type: 'placement', is_read: true,  created_at: '2025-05-04T08:00:00Z', message: 'You have been shortlisted for the Infosys campus drive scheduled for May 10.' },
    { notification_id: 'notif_s04', title: 'Wipro Interview — Round 2',       notification_type: 'placement', is_read: false, created_at: '2025-05-03T07:00:00Z', message: 'Wipro Round 2 technical interview is scheduled for May 8 at 10 AM. Carry original documents.' },
    { notification_id: 'notif_s05', title: 'Accenture Walk-in Drive',         notification_type: 'placement', is_read: true,  created_at: '2025-05-02T09:00:00Z', message: 'Walk-in drive at Accenture Pune campus on May 7. Open for all branches.' },
    { notification_id: 'notif_s06', title: 'Cognizant Offer Letter Ready',    notification_type: 'placement', is_read: false, created_at: '2025-04-30T09:00:00Z', message: 'Your Cognizant offer letter has been generated. Collect from the placement office.' },
    { notification_id: 'notif_s07', title: 'Semester 6 Results Published',    notification_type: 'result',    is_read: false, created_at: '2025-05-05T10:00:00Z', message: 'Semester 6 examination results are now live on the student portal. SGPA and CGPA updated.' },
    { notification_id: 'notif_s08', title: 'Lab Practical Marks Released',    notification_type: 'result',    is_read: false, created_at: '2025-05-04T10:00:00Z', message: 'Lab practical examination marks for Semester 6 have been uploaded to the portal.' },
    { notification_id: 'notif_s09', title: 'Semester 5 Results Re-check',     notification_type: 'result',    is_read: true,  created_at: '2025-05-01T10:00:00Z', message: 'Students who applied for result re-evaluation: updated marks have been published.' },
    { notification_id: 'notif_s10', title: 'Backlog Exam Result Out',         notification_type: 'result',    is_read: false, created_at: '2025-04-28T10:00:00Z', message: 'Backlog examination results for April 2025 session are now available.' },
    { notification_id: 'notif_s11', title: 'TechFest 2025 — Register Now',    notification_type: 'event',     is_read: false, created_at: '2025-05-05T07:00:00Z', message: 'TechFest 2025 registrations open! Participate in hackathons, coding contests, and robotics events.' },
    { notification_id: 'notif_s12', title: 'AI/ML Workshop — May 15',         notification_type: 'event',     is_read: false, created_at: '2025-05-05T06:30:00Z', message: 'A hands-on workshop on Artificial Intelligence and Machine Learning is scheduled for May 15.' },
    { notification_id: 'notif_s13', title: 'Hackathon — Team Submission',     notification_type: 'event',     is_read: true,  created_at: '2025-05-04T06:00:00Z', message: 'Submit your hackathon team details by May 9. Max 4 members per team.' },
    { notification_id: 'notif_s14', title: 'Annual Sports Day',               notification_type: 'event',     is_read: false, created_at: '2025-05-02T06:00:00Z', message: 'Annual Sports Day is scheduled for May 20. Register your sport preference by May 10.' },
    { notification_id: 'notif_s15', title: 'Cultural Fest — Registrations',   notification_type: 'event',     is_read: false, created_at: '2025-04-30T06:00:00Z', message: 'Registrations for the Annual Cultural Fest are now open. Last date: May 18.' },
    { notification_id: 'notif_s16', title: 'IBM Campus Drive',                notification_type: 'placement', is_read: false, created_at: '2025-04-29T09:00:00Z', message: 'IBM campus recruitment drive for 2025 batch. Eligible branches: CSE, IT, ECE.' },
    { notification_id: 'notif_s17', title: 'Internal Assessment Marks',       notification_type: 'result',    is_read: true,  created_at: '2025-04-27T10:00:00Z', message: 'Internal assessment marks for all subjects have been updated on the portal.' },
    { notification_id: 'notif_s18', title: 'Guest Lecture — Cloud Computing', notification_type: 'event',     is_read: false, created_at: '2025-04-26T06:00:00Z', message: 'Guest lecture by AWS Solutions Architect on May 12. Attendance mandatory for CSE students.' },
  ];

  if (!typeFilter || typeFilter === 'all') return all;
  return all.filter(n => n.notification_type === typeFilter);
}
