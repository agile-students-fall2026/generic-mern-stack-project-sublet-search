import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema({
    // unique so two chats can never get the same id
    conversationId: { type: Number, unique: true },
    userOne: String,
    userTwo: String,
    // the listing the chat is about (can be empty)
    listingId: String,
    messages: [
        {
            sender: String,
            date: Date,
            content: String,
            userOneRead: Boolean,
            userTwoRead: Boolean,
        },
    ],
});

export default mongoose.model("Conversation", conversationSchema);
