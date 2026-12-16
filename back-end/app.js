import express from 'express';
import Listing from "./models/Listing.js";
import authRoutes from "./routes/auth.js";
import conversationsRouter from "./routes/ConversationsRouter.js";
import myListingsRouter from "./routes/MyListings.js";
import applicationsRouter from "./routes/Applications.js";
import cors from "cors"
import profileRoutes from "./routes/Profile.js";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const app = express();

app.use(cors())
app.use(express.json());

app.use("/uploads", express.static ("public/uploads"));

app.use((req, res, next) => {
    req.userId = req.header("x-user-id") || "user1";
    next();
});

app.use(authRoutes);
app.use("/api/conversations", conversationsRouter);
app.use(myListingsRouter);
app.use(applicationsRouter);

app.get("/api/listings", async (req, res) => {
    const listings = await Listing.find({ active: true });
    res.json(listings);
});

app.use(profileRoutes);

const frontendDist = fileURLToPath(new URL("../front-end/dist/", import.meta.url));
const frontendIndex = fileURLToPath(
    new URL("../front-end/dist/index.html", import.meta.url)
);

if (existsSync(frontendIndex)) {
    app.use(express.static(frontendDist));

    app.get(/^(?!\/(?:api|uploads|assets)(?:\/|$))\//, (_req, res) => {
        res.sendFile(frontendIndex);
    });
}

export default app;