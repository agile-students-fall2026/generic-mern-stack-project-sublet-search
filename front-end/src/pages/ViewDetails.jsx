import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { API_URL, imageUrl } from "../imageUrl";
import { authHeaders } from "../auth";
import "./ViewDetails.css";

const formatLongDate = dateString => {
    const [year, month, day] = String(dateString || "").split("-").map(Number);
    if (!year || !month || !day) {
        return null;
    }
    return new Date(year, month - 1, day).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
    });
};

const ViewDetails = ({ userId }) => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [listing, setListing] = useState(null);
    const [photoIndex, setPhotoIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [chatError, setChatError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        async function fetchListing() {
            setLoading(true);
            setError("");
            setListing(null);
            setPhotoIndex(0);

            try {
                const token = localStorage.getItem("token");
                const response = await fetch(`${API_URL}/api/listings/${id}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(
                        response.status === 404
                            ? "Listing not found."
                            : "Could not load listing."
                    );
                }

                const data = await response.json();
                setListing(data);
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(err.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }
        fetchListing();

        return () => controller.abort();
    }, [id]);

    async function handleMessage() {
        const response = await fetch("/api/conversations", {
            method: "POST",
            headers: authHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ userTwo: listing.ownerId }),
        });
        if (!response.ok) {
            setMessageError("Could not start the chat. Please log in again.");
            return;
        }
        const conversation = { ...(await response.json()), otherName: listing.owner.name };
        navigate("/app/messages", { state: { conversation } });
    }

    if (loading) {
        return (
            <main className="ListingDetails">
                <p>Loading listing...</p>
            </main>
        );
    }

    if (!listing) {
        return (
            <main className="ListingDetails">
                <button
                    type="button"
                    className="ListingDetails-back"
                    onClick={() => navigate(-1)}
                >
                    ← Back
                </button>

                <p>{error || "Sorry, we couldn't find that listing."}</p>
            </main>
        );
    }

    const photos = listing.photos?.length
        ? listing.photos
        : listing.image
            ? [listing.image]
            : [];

    const availableUntil = formatLongDate(listing.endDate);
    const ownerId = listing.ownerId || listing.userId;

    async function messageOwner() {
        setChatError("");
        const token = localStorage.getItem("token");

        const response = await fetch("/api/conversations", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + token
            },
            body: JSON.stringify({ userTwo: ownerId, listingId: listing.id })
        });


        const convo = await response.json();
        navigate("/app/messages", { state: { conversationId: convo.conversationId } });
    }

    return (
        <main className="ListingDetails">
            <button
                type="button"
                className="ListingDetails-back"
                onClick={() => navigate(-1)}
            >
                ← Back
            </button>

            {photos.length > 0 && (
                <img
                    className="ListingDetails-mainImg"
                    src={imageUrl(photos[photoIndex])}
                    alt={`${listing.title}, photo ${photoIndex + 1}`}
                />
            )}

            {photos.length > 1 && (
                <div className="ListingDetails-thumbs">
                    {photos.map((photo, index) => (
                        <img
                            key={`${photo}-${index}`}
                            className={index === photoIndex ? "ListingDetails-thumb selected" : "ListingDetails-thumb"}
                            src={imageUrl(photo)}
                            alt={`Photo ${index + 1}`}
                            onClick={() => setPhotoIndex(index)}
                        />
                    ))}
                </div>
            )}

            <h1>{listing.title}</h1>
            <p className="ListingDetails-price">{listing.price} / month</p>

            <section className="ListingDetails-section">
                <h2>Location</h2>
                <p>{listing.location}</p>
            </section>

            <section className="ListingDetails-section">
                <h2>Availability</h2>
                <p>{listing.availability}</p>
                {availableUntil && <p>Available until {availableUntil}</p>}
            </section>

            {listing.description && (
                <section className="ListingDetails-section">
                    <h2>Description</h2>
                    <p>{listing.description}</p>
                </section>
            )}

            {userId && ownerId && String(userId) !== String(ownerId) && (
                <button type="button" onClick={messageOwner}>
                    Message Owner
                </button>
            )}
            {chatError && <p>{chatError}</p>}

            {userId && ownerId && String(userId) !== String(ownerId) && (
                <button
                    type="button"
                    onClick={() => navigate(`/app/reviewForm/${ownerId}`)}
                >
                    Leave a Review
                </button>
            )}
        </main>
    );
};

export default ViewDetails;