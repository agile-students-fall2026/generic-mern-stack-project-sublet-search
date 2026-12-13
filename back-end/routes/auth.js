import express from 'express';
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { signToken } from "../middleware/auth.js";
import { signupError } from "../validators/accountRules.js";

const router = express.Router();

// What the frontend gets after signing up or in: the account plus a JWT.
const withToken = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    token: signToken(user._id),
});

router.post("/api/signup", async (req, res) => {
    const { name, email, password } = req.body;

    // Strings only, so something like {"$ne": null} never reaches a query.
    if (![name, email, password].every((v) => typeof v === "string" && v.trim())) {
        return res.status(400).json({ error: "Name, email, and password are required." });
    }

    const problem = signupError({ name, email, password });
    if (problem) {
        return res.status(400).json({ error: problem });
    }

    const duplicate = () =>
        res.status(409).json({ error: "An account with this email already exists." });

    if (await User.exists({ email: email.trim().toLowerCase() })) {
        return duplicate();
    }

    let user;
    try {
        user = await User.create({
            name,
            email,
            password: await bcrypt.hash(password, 10),
        });
    } catch (err) {
        // Two signups can both pass the check above; the unique index stops the second.
        if (err.code === 11000) return duplicate();
        throw err;
    }

    res.status(201).json(withToken(user));
});

router.post("/api/login", async (req, res) => {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: "Invalid email or password." });
    }

    res.json(withToken(user));
});

router.post("/api/forgot-password", (req, res) => {
    const { email } = req.body ?? {};

    if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ error: "Email is required." });
    }

    return res.json({
        message: "Demo reset request received. No email was sent.",
    });
});

export default router;