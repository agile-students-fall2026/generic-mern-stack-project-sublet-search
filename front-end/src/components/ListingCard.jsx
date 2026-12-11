import "./ListingCard.css";
import { useNavigate } from "react-router-dom";
import { imageUrl } from "../imageUrl";

function ListingCard({ listing, saved, onToggleSave }) {
    const navigate = useNavigate();

    const cover = listing.image || listing.photos?.[0];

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
                        className="save-button"
                        onClick={() => onToggleSave(listing.id)}
                    >
                        {saved ? "Saved" : "Save"}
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