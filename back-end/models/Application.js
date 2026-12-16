import mongoose from "mongoose";

// One application = one user applying to one listing.
const applicationSchema = new mongoose.Schema(
    {
        listingId: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
        applicantId: { type: String, ref: "User", required: true },
        message: { type: String, default: "", trim: true, maxlength: 500 },
        status: { type: String, enum: ["pending", "accepted", "declined"], default: "pending" },
    },
    { timestamps: true }
);

// A user can only apply once to the same listing.
applicationSchema.index({ listingId: 1, applicantId: 1 }, { unique: true });

export default mongoose.model("Application", applicationSchema);
