import express from "express";
import mongoose from "mongoose";
import Application from "../models/Application.js";
import Listing from "../models/Listing.js";
import { authenticate, requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

// My applications, newest first, with the listing attached.
router.get("/api/applications", requireAuth, async (req, res) => {
    const applications = await Application.find({ applicantId: req.userId })
        .sort({ createdAt: -1 })
        .populate("listingId");
    res.json(applications);
});

// Apply to a listing.
router.post("/api/applications/:listingId", requireAuth, async (req, res) => {
    const { listingId } = req.params;
    if (!mongoose.isValidObjectId(listingId)) {
        return res.status(404).json({ error: "Listing not found." });
    }

    const listing = await Listing.findById(listingId);
    if (!listing || !listing.active) {
        return res.status(404).json({ error: "Listing not found." });
    }
    if (listing.ownerId === req.userId) {
        return res.status(400).json({ error: "You cannot apply to your own listing." });
    }

    try {
        const application = await Application.create({
            listingId,
            applicantId: req.userId,
            message: req.body?.message,
        });
        res.status(201).json(application);
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: "You already applied to this listing." });
        }
        if (err.name === "ValidationError") {
            return res.status(400).json({ error: "Message must be 500 characters or fewer." });
        }
        throw err;
    }
});

// Withdraw an application.
router.delete("/api/applications/:id", requireAuth, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).json({ error: "Application not found." });
    }

    const deleted = await Application.findOneAndDelete({
        _id: req.params.id,
        applicantId: req.userId,
    });
    if (!deleted) {
        return res.status(404).json({ error: "Application not found." });
    }
    res.status(204).end();
});

export default router;
