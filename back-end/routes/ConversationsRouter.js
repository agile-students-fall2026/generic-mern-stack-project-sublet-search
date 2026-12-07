import express from "express";
import fs from "fs";
import multer from "multer";
import path from "path";
import Conversation from "../models/Conversation.js";

const router = express.Router();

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

// Looks up a conversation by its conversationId.
// Returns null if the id is not a number or no conversation has that id.
async function findConversation(convoId) {
    const idNumber = Number(convoId);

    if (isNaN(idNumber)) {
        return null;
    }

    const convo = await Conversation.findOne({ conversationId: idNumber });
    return convo;
}

router.get("/", async (req, res) => {
    const allConvos = await Conversation.find();
    const userConvos = []

    for (const convo of allConvos){
        if (convo.userOne == req.userId || convo.userTwo == req.userId){
            userConvos.push(convo)
        }
    }

    return res.json(userConvos)
})

router.get("/:conversationId/messages", async (req, res) => {
    const convoId = req.params.conversationId

    const convo = await findConversation(convoId)

    if (convo){
        return res.json(convo)
    }

    return res.status(404).send("Did not find conversation with this ID")
})


router.post("/", async (req, res) => {
    const body = req.body

    if (!req.body.userOne){
        return res.status(400).send("Missing user one parameter")
    }

    if (!req.body.userTwo){
        return res.status(400).send("Missing user two parameter")
    }

    // The new id is one more than the biggest id already in the database.
    const allConvos = await Conversation.find()
    let biggestId = 0

    for (const convo of allConvos){
        if (convo.conversationId > biggestId){
            biggestId = convo.conversationId
        }
    }

    const newId = biggestId + 1
    const newConvo = new Conversation({
        conversationId: newId,
        userOne: body.userOne,
        userTwo: body.userTwo,
        messages: []
    })

    await newConvo.save()

    res.json(newConvo)
})

router.post("/:conversationId/messages", async (req, res) => {
    const convoId = req.params.conversationId

    if (!req.body.sender || !req.body.content){
        return res.status(404).send("Field missing")
    }

    const senderId = req.body.sender
    const content = req.body.content

    const convo = await findConversation(convoId)

    if (!convo){
        return res.status(404).send("Conversation Id not found")
    }

    if (senderId != convo.userOne && senderId != convo.userTwo){
        return res.status(403).send("Not allowed to access this conversation")
    }

    const newMessage = {"sender": senderId, "date": new Date(), "content": content, "userOneRead": false, "userTwoRead": false}

    if (senderId == convo.userOne){
        newMessage["userOneRead"] = true
    }
    else{
        newMessage["userTwoRead"] = true
    }

    convo.messages.push(newMessage)
    await convo.save()

    return res.json(newMessage)
});

router.post("/:conversationId/documents", documentUpload.single("document"), async (req, res) => {
    const conversation = await findConversation(req.params.conversationId);

    if (!conversation) {
        return res.status(404).send("Conversation Id not found");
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
    if (!req.body.reader){
        return res.status(404).send("Reader not found")
    }

    const reader = req.body.reader
    const convoId = req.params.conversationId

    const convo = await findConversation(convoId)

    if (!convo){
        return res.status(404).json("Conversation id not found")
    }

    if (reader == convo.userOne){
        for (let j = 0; j < convo.messages.length; j += 1){
            convo.messages[j].userOneRead = true;
        }
        await convo.save()
        return res.send("Successfully processed read")
    }
    else if (reader == convo.userTwo){
        for (let j = 0; j < convo.messages.length; j += 1){
            convo.messages[j].userTwoRead = true;
        }
        await convo.save()
        return res.send("Successfully processed read")
    }
    else{
        return res.status(404).send("Reader not found within given conversation id")
    }
});

export default router;
