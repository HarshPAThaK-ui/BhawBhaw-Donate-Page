import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
  doc,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../AuthContext";
import "./Notifications.css";

export default function Notifications() {
  const { user, authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    async function fetchNotifications() {
      if (authLoading) return;
      if (!user) {
        setNotifications([]);
        setLoading(false);
        return;
      }

      try {
        const q = query(
          collection(db, "notifications"),
          where("userId", "==", user.uid),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setNotifications(rows);
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchNotifications();
  }, [user, authLoading]);

  async function markAsRead(id) {
    try {
      await updateDoc(doc(db, "notifications", id), { read: true });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  }

  if (authLoading || loading) return <p>Loading notifications...</p>;
  if (!user) return <p>Please log in to view notifications.</p>;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <h2 className="notifications-title">
          Notifications {unreadCount > 0 ? `(${unreadCount} unread)` : ""}
        </h2>
      </div>

      {notifications.length === 0 ? (
        <div className="card notifications-empty">
          <p>No notifications yet.</p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`notifications-item ${
                n.read ? "is-read" : "is-unread"
              }`}
              onClick={() => (n.read ? null : markAsRead(n.id))}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  n.read ? null : markAsRead(n.id);
                }
              }}
            >
              <div className="notifications-message">{n.message}</div>
              <div className="notifications-time">
                {n.createdAt?.toDate
                  ? n.createdAt.toDate().toLocaleString()
                  : ""}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
