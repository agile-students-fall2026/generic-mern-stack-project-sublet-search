import LeaseMessaging from "../components/LeaseMessaging";
import ChatDashboardElement from "../components/ChatDashboardElement"
import "./Messages.css";

import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

function saveUnreadCount(count) {
    localStorage.setItem("unreadMessageCount", String(count));
    window.dispatchEvent(new Event("unreadMessagesChanged"));
}

export default function Messages(){
    const location = useLocation();
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user"));
    const currentUserId = user ? user.id : null;
    const [conversations, setConversations] = useState([]);
    // A listing's "Message" button passes the chat to open.
    const [currentConversation, setCurrentConversation] = useState(useLocation().state?.conversation ?? null);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadConversations() {
            try {
                const response = await fetch("/api/conversations", {
                    headers: { Authorization: "Bearer " + token }
                });


                const data = await response.json();
                setConversations(data);

                if (location.state && location.state.conversationId) {
                    for (const convo of data) {
                        if (convo.conversationId === location.state.conversationId) {
                            setCurrentConversation(convo);
                        }
                    }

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
            } catch (err) {
                setError(err.message);
            }
        }

        loadConversations();
    }, [currentUserId, token, location.state]);

    const handleMessagesRead = useCallback((readCount) => {
        const savedCount = Number(
            localStorage.getItem("unreadMessageCount") || 0
        );
        saveUnreadCount(Math.max(savedCount - readCount, 0));
    }, []);

    if (currentConversation) {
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
            {error && <p>{error}</p>}
            {!error && conversations.length === 0 && <p>No conversations.</p>}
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
        </div>
    );
}