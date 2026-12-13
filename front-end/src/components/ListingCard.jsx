import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { imageUrl } from "../imageUrl";
import "./ListingCard.css";

function ListingCard({ listing, saved, onToggleSave }) {
    const navigate = useNavigate();
    const [isSavePending, setIsSavePending] = useState(false);
    const saveInFlight = useRef(false);

    const cover = listing.image || listing.photos?.[0];

    async function handleToggleSave() {
        if (saveInFlight.current) return;

        saveInFlight.current = true;
        setIsSavePending(true);

        try {
            await onToggleSave(listing.id);
        } finally {
            saveInFlight.current = false;
            setIsSavePending(false);
        }
    }

    return (
        <div className="listing-card">
            <img src={imageUrl(cover)} alt={listing.title} />

            <div className="listing-info">
                <h3>{listing.title}</h3>
                <p>{listing.location}</p>
                <p>Available: {listing.availability}</p>
                <p className="listing-price">{listing.price} / month</p>
            </div>

            <div className="listing-buttons">
                {onToggleSave && (
                    <button
                        type="button"
                        className="save-button"
                        aria-label={saved ? "Unsave listing" : "Save listing"}
                        aria-pressed={Boolean(saved)}
                        disabled={isSavePending}
                        onClick={handleToggleSave}
                    >
                        {isSavePending ? "Updating…" : saved ? "Saved" : "Save"}
                    </button>
                )}

                <button
                    type="button"
                    className="details-button"
                    onClick={() => navigate(`/app/listings/${listing.id}`)}
                >
                    View Details
                </button>
            </div>
        </div>
    );
}

export default ListingCard;