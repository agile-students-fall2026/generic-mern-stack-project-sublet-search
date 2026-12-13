import { expect, use } from "chai";
import chaiHttp, { request } from "chai-http";
import app from "../app.js";
import User from "../models/User.js";
import { bearer } from "./helpers/auth.js";

use(chaiHttp);

const send = (method, url, body) =>
    request.execute(app)[method](url).set("Authorization", bearer("user1")).send(body);

describe("Account API", () => {
    it("changes the password only with the correct current one", async () => {
        const wrong = await send("put", "/api/users/me/password", { currentPassword: "nope", newPassword: "brandnew456" });
        const right = await send("put", "/api/users/me/password", { currentPassword: "password123", newPassword: "brandnew456" });

        expect(wrong).to.have.status(403);
        expect(right).to.have.status(204);
    });

    it("deletes the account only with the correct password", async () => {
        expect(await send("delete", "/api/users/me", { password: "nope" })).to.have.status(403);
        expect(await send("delete", "/api/users/me", { password: "password123" })).to.have.status(204);
        expect(await User.findById("user1")).to.equal(null);
    });
});
