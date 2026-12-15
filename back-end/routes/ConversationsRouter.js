import express from "express";
import fs from "fs";
import multer from "multer";
import path from "path";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import Listing from "../models/Listing.js";
import { authenticate, requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate, requireAuth);

fs.mkdirSync("public/uploads/documents", { recursive: true });

const documentUpload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, "public/uploads/documents"),
        filename: (req, file, cb) => {
            const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
            cb(null, `${uniqueName}${path.extname(file.originalname)}`);
        }
    })
});

router.get("/", async (req, res) => {
    const userConvos = await Conversation.find({
        $or: [{ userOne: req.userId }, { userTwo: req.userId }]
    })

    // Add the other person's name so the chat list can show it.
    const otherId = (c) => (c.userOne === req.userId ? c.userTwo : c.userOne)
    const users = await User.find({ _id: { $in: userConvos.map(otherId) } }, "name")
    const names = Object.fromEntries(users.map((u) => [u._id, u.name]))

    return res.json(userConvos.map((c) => ({ ...c.toObject(), otherName: names[otherId(c)] })))
})

router.get("/:conversationId/messages", async (req, res) => {
    const convo = await Conversation.findOne({ conversationId: req.params.conversationId })

    if (!convo){
        return res.status(404).send("Did not find conversation with this ID")
    }

    if (convo.userOne != req.userId && convo.userTwo != req.userId){
        return res.status(403).send("Not allowed to access this conversation")
    }

    return res.json(convo)
})


router.post("/", async (req, res) => {
    const myId = req.userId
    const otherId = req.body.userTwo
    const listingId = req.body.listingId

    if (!otherId){
        return res.status(400).send("Missing user two parameter")
    }

    if (otherId == myId){
        return res.status(400).send("You can't message yourself")
    }

    const otherUser = await User.findById(otherId)
    if (!otherUser){
        return res.status(404).send("User not found")
    }

    if (listingId){
        if (!mongoose.isValidObjectId(listingId)){
            return res.status(404).send("Listing not found")
        }
        const listing = await Listing.findById(listingId)
        if (!listing){
            return res.status(404).send("Listing not found")
        }
    }

    const oldConvo = await Conversation.findOne({
        $or: [
            { userOne: myId, userTwo: otherId },
            { userOne: otherId, userTwo: myId }
        ]
    })
    if (oldConvo){
        return res.json(oldConvo)
    }

    let newId = 1
    const lastConvo = await Conversation.findOne().sort({ conversationId: -1 })
    if (lastConvo){
        newId = lastConvo.conversationId + 1
    }

    const newConvo = await Conversation.create({
        conversationId: newId,
        userOne: myId,
        userTwo: otherId,
        listingId: listingId,
        messages: []
    })

    res.status(201).json(newConvo)
})

router.post("/:conversationId/messages", async (req, res) => {
    if (!req.body.content){
        return res.status(404).send("Field missing")
    }

    const senderId = req.userId
    const convo = await Conversation.findOne({ conversationId: req.params.conversationId })

    if (!convo){
        return res.status(404).send("Conversation Id not found")
    }

    if (convo.userOne != senderId && convo.userTwo != senderId){
        return res.status(403).send("Not allowed to access this conversation")
    }

    const newMessage = {
        sender: senderId,
        date: new Date(),
        content: req.body.content,
        userOneRead: senderId == convo.userOne,
        userTwoRead: senderId == convo.userTwo
    }

    convo.messages.push(newMessage)
    await convo.save()

    return res.json(newMessage)
});

router.post("/:conversationId/documents", documentUpload.single("document"), async (req, res) => {
    const conversation = await Conversation.findOne({ conversationId: req.params.conversationId });

    if (!conversation) {
        return res.status(404).send("Conversation Id not found");
    }

    if (conversation.userOne != req.userId && conversation.userTwo != req.userId) {
        return res.status(403).send("Not allowed to access this conversation");
    }

    if (!req.file) {
        return res.status(400).send("Document missing");
    }

    return res.status(201).json({
        url: `/uploads/documents/${req.file.filename}`,
        filename: req.file.filename,
        originalName: req.file.originalname
    });
});

router.patch("/:conversationId/read", async (req, res) => {
    const reader = req.userId
    const convo = await Conversation.findOne({ conversationId: req.params.conversationId })

    if (!convo){
        return res.status(404).json("Conversation id not found")
    }

    if (convo.userOne != reader && convo.userTwo != reader){
        return res.status(404).send("Reader not found within given conversation id")
    }

    for (const message of convo.messages){
        if (reader == convo.userOne){
            message.userOneRead = true
        }
        else{
            message.userTwoRead = true
        }
    }

    await convo.save()
    return res.send("Successfully processed read")
});

export default router;
