import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import LeaseMessaging from "../components/LeaseMessaging";
import ChatDashboardElement from "../components/ChatDashboardElement";
import "./Messages.css";

function saveUnreadCount(count) {
    localStorage.setItem("unreadMessageCount", String(count));
    window.dispatchEvent(new Event("unreadMessagesChanged"));
}

export default function Messages() {
    const location = useLocation();
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user"));
    const currentUserId = user?.id ?? null;

    const [conversations, setConversations] = useState([]);
    const [currentConversation, setCurrentConversation] = useState(
        location.state?.conversation ?? null
    );
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        async function loadConversations() {
            if (!token) {
                setError("Sign in to view your messages.");
                saveUnreadCount(0);
                return;
            }

            try {
                const response = await fetch("/api/conversations", {
                    headers: { Authorization: `Bearer ${token}` },
                    signal: controller.signal,
                });

                if (response.status === 401) {
                    setConversations([]);
                    setError("Your session expired. Sign in again to view your messages.");
                    saveUnreadCount(0);
                    return;
                }

                if (!response.ok) {
                    throw new Error("Could not load conversations.");
                }

                const data = await response.json();

                if (!Array.isArray(data)) {
                    throw new Error("Could not load conversations.");
                }

                if (controller.signal.aborted) return;

                setError("");
                setConversations(data);

                const conversationId = location.state?.conversationId;
                if (conversationId != null) {
                    const conversation = data.find(
                        (item) => item.conversationId === conversationId
                    );
                    if (conversation) setCurrentConversation(conversation);
                }

                const unreadCount = data.reduce((total, conversation) => {
                    const readField =
                        conversation.userOne === currentUserId
                            ? "userOneRead"
                            : "userTwoRead";

                    return total + conversation.messages.filter(
                        (item) => !item[readField]
                    ).length;
                }, 0);

                saveUnreadCount(unreadCount);
            } catch {
                if (!controller.signal.aborted) {
                    setConversations([]);
                    setError("Could not load conversations. Please try again.");
                }
            }
        }

        loadConversations();
        return () => controller.abort();
    }, [currentUserId, token, location.state]);

    const handleMessagesRead = useCallback((readCount) => {
        const savedCount = Number(localStorage.getItem("unreadMessageCount") || 0);
        saveUnreadCount(Math.max(savedCount - readCount, 0));
    }, []);

    if (token && !error && currentConversation) {
        return (
            <LeaseMessaging
                conversationId={currentConversation.conversationId}
                currentUserId={currentUserId}
                otherUserName={currentConversation.otherName}
                onMessagesRead={handleMessagesRead}
                onBack={() => setCurrentConversation(null)}
            />
        );
    }

    return (
        <div className="messages-page">
            <h2>Messages</h2>

            {error && <p role="alert">{error}</p>}

            {!error && conversations.length === 0 && <p>No conversations.</p>}

            {!error && (
                <ul className="conversation-list">
                    {conversations.map((conversation) => (
                        <li key={conversation.conversationId}>
                            <ChatDashboardElement
                                sublessor={conversation.otherName || "Deleted user"}
                                subletName="Open conversation"
                                lastActive=""
                                onOpen={() => setCurrentConversation(conversation)}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}