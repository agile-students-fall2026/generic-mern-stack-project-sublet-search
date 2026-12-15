import { expect, use } from "chai";
import chaiHttp, { request } from "chai-http";
import app from "../app.js";
import { bearer } from "./helpers/auth.js";

use(chaiHttp);

const api = () => request.execute(app);
const as = (req, id = "user1") => req.set("Authorization", bearer(id));


describe("Conversations API", () => {

    it("should require a login", async () => {
        const res = await api().get("/api/conversations");

        expect(res).to.have.status(401);
    });

    it("should return conversations for the current user", async () => {
        const res = await as(api().get("/api/conversations"));

        expect(res).to.have.status(200);
        expect(res.body).to.be.an("array");
        expect(res.body[0].userOne).to.equal("user1");
    });

    it("should return messages for a conversation", async () => {
        const res = await as(api().get("/api/conversations/1/messages"));

        expect(res).to.have.status(200);
        expect(res.body.messages).to.be.an("array");
        expect(res.body.messages).to.not.be.empty;
    });

    it("should not show a conversation to a user outside it", async () => {
        const res = await as(api().get("/api/conversations/1/messages"), "user3");

        expect(res).to.have.status(403);
    });

    it("should create a conversation", async () => {
        const res = await as(api().post("/api/conversations"))
            .send({ userTwo: "user3" });

        expect(res).to.have.status(201);
        expect(res.body.userOne).to.equal("user1");
        expect(res.body.userTwo).to.equal("user3");
        expect(res.body.messages).to.be.an("array").that.is.empty;
    });

    it("should give back the old conversation instead of making a second one", async () => {
        const res = await as(api().post("/api/conversations"))
            .send({ userTwo: "user2" });

        expect(res).to.have.status(200);
        expect(res.body.conversationId).to.equal(1);
    });

    it("should find the old conversation even when the other user starts it", async () => {
        const res = await as(api().post("/api/conversations"), "user2")
            .send({ userTwo: "user1" });

        expect(res).to.have.status(200);
        expect(res.body.conversationId).to.equal(1);
    });

    it("should not let you message yourself", async () => {
        const res = await as(api().post("/api/conversations"))
            .send({ userTwo: "user1" });

        expect(res).to.have.status(400);
    });

    it("should reject a user that does not exist", async () => {
        const res = await as(api().post("/api/conversations"))
            .send({ userTwo: "nobody" });

        expect(res).to.have.status(404);
    });

    it("should save the listing the chat is about", async () => {
        const listingId = "000000000000000000000001";
        const res = await as(api().post("/api/conversations"))
            .send({ userTwo: "user3", listingId: listingId });

        expect(res).to.have.status(201);
        expect(res.body.listingId).to.equal(listingId);
    });

    it("should reject a listing that does not exist", async () => {
        const res = await as(api().post("/api/conversations"))
            .send({ userTwo: "user3", listingId: "not-a-real-listing" });

        expect(res).to.have.status(404);
    });

    it("should give the new chat an id bigger than all the old ones", async () => {
        const allConvos = await as(api().get("/api/conversations"));
        let biggest = 0;
        for (const convo of allConvos.body) {
            if (convo.conversationId > biggest) {
                biggest = convo.conversationId;
            }
        }

        const res = await as(api().post("/api/conversations"))
            .send({ userTwo: "user3" });

        expect(res.body.conversationId).to.be.above(biggest);
    });

    it("should send a message as the logged-in user", async () => {
        const res = await as(api().post("/api/conversations/1/messages"))
            .send({ content: "Test message" });

        expect(res).to.have.status(200);
        expect(res.body.sender).to.equal("user1");
        expect(res.body.content).to.equal("Test message");
    });

    it("should reject messages from a user outside the conversation", async () => {
        const res = await as(api().post("/api/conversations/1/messages"), "user3")
            .send({ content: "Test message" });

        expect(res).to.have.status(403);
    });

    it("should mark messages as read", async () => {
        await as(api().post("/api/conversations/1/messages"), "user2")
            .send({ content: "Unread message" });

        const res = await as(api().patch("/api/conversations/1/read"));

        expect(res).to.have.status(200);

        const conversation = await as(api().get("/api/conversations/1/messages"));

        expect(
            conversation.body.messages.every((message) => message.userOneRead)
        ).to.equal(true);
    });
});
