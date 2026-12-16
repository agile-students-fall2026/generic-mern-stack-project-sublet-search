import { expect, use } from "chai";
import chaiHttp, { request } from "chai-http";
import app from "../app.js";
import { bearer } from "./helpers/auth.js";

use(chaiHttp);

const api = () => request.execute(app);
const listingId = "000000000000000000000001";

describe("Applications API", () => {

    it("applies, lists and withdraws", async () => {
        const post = await api().post(`/api/applications/${listingId}`)
            .set("Authorization", bearer("user3")).send({ message: "Hi" });
        expect(post).to.have.status(201);
        expect(post.body.status).to.equal("pending");

        const list = await api().get("/api/applications").set("Authorization", bearer("user3"));
        expect(list.body).to.have.length(1);
        expect(list.body[0].listingId.title).to.be.a("string");

        const del = await api().delete(`/api/applications/${post.body._id}`)
            .set("Authorization", bearer("user3"));
        expect(del).to.have.status(204);
    });

    it("rejects a second application to the same listing", async () => {
        await api().post(`/api/applications/${listingId}`).set("Authorization", bearer("user3"));
        const again = await api().post(`/api/applications/${listingId}`).set("Authorization", bearer("user3"));
        expect(again).to.have.status(409);
    });

    it("rejects applying to your own or a missing listing", async () => {
        const own = await api().get("/api/listings/" + listingId);
        const mine = await api().post(`/api/applications/${listingId}`).set("Authorization", bearer(own.body.ownerId));
        expect(mine).to.have.status(400);

        const missing = await api().post("/api/applications/ffffffffffffffffffffffff")
            .set("Authorization", bearer("user3"));
        expect(missing).to.have.status(404);
    });

    it("requires login and only lets the owner withdraw", async () => {
        expect(await api().get("/api/applications")).to.have.status(401);

        const post = await api().post(`/api/applications/${listingId}`).set("Authorization", bearer("user3"));
        const del = await api().delete(`/api/applications/${post.body._id}`).set("Authorization", bearer("user2"));
        expect(del).to.have.status(404);
    });
});
