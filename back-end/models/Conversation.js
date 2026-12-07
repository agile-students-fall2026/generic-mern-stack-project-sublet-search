import mongoose from "mongoose";

// One message inside a conversation.
const messageSchema = new mongoose.Schema(
    {
        sender: { type: String, required: true },
        date: { type: Date, default: Date.now },
        content: { type: String, required: true },
        userOneRead: { type: Boolean, default: false },
        userTwoRead: { type: Boolean, default: false },
    },
    { _id: false }
);

// A conversation between two users, with its messages stored inside it.
const conversationSchema = new mongoose.Schema({
    conversationId: { type: Number, required: true, unique: true },
    userOne: { type: String, required: true },
    userTwo: { type: String, required: true },
    messages: { type: [messageSchema], default: [] },
});

// Send back the same fields the mock data had (no _id or __v).
conversationSchema.set("toJSON", {
    transform: function (doc, ret) {
        delete ret._id;
        delete ret.__v;
        return ret;
    },
});

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;
