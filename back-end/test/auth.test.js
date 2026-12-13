import { expect, use } from "chai";
import chaiHttp, { request } from "chai-http";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import app from "../app.js";
import User from "../models/User.js";

use(chaiHttp);

const api = () => request.execute(app);

describe("Auth API", () => {
    const newUser = { name: "Riley", email: "Riley@NYU.edu", password: "secret123" };

    describe("POST /api/signup", () => {
        it("creates a user and returns id, name, email and a token (no password)", async () => {
            const res = await api().post("/api/signup").send(newUser);

            expect(res).to.have.status(201);
            expect(res.body).to.have.all.keys("id", "name", "email", "token");
            expect(res.body.email).to.equal("riley@nyu.edu");
        });

        it("rejects a malformed email", async () => {
            for (const email of ["abc", "a@b", "a b@nyu.edu", "@nyu.edu", "riley@", "riley@nyu."]) {
                const res = await api().post("/api/signup").send({ ...newUser, email });
                expect(res, email).to.have.status(400);
                expect(res.body.error).to.match(/valid email/i);
            }
        });

        it("rejects a password shorter than 8 characters and accepts exactly 8", async () => {
            const short = await api().post("/api/signup").send({ ...newUser, password: "1234567" });
            expect(short).to.have.status(400);
            expect(short.body.error).to.match(/at least 8/);

            const ok = await api().post("/api/signup").send({ ...newUser, password: "12345678" });
            expect(ok).to.have.status(201);
        });

        it("rejects fields that are too long", async () => {
            const longName = await api().post("/api/signup").send({ ...newUser, name: "a".repeat(101) });
            expect(longName).to.have.status(400);

            const longEmail = await api().post("/api/signup").send({ ...newUser, email: `${"a".repeat(250)}@nyu.edu` });
            expect(longEmail).to.have.status(400);

            const longPassword = await api().post("/api/signup").send({ ...newUser, password: "a".repeat(73) });
            expect(longPassword).to.have.status(400);
        });

        it("creates only one account when the same email signs up twice at once", async () => {
            const results = await Promise.all([1, 2, 3].map(() => api().post("/api/signup").send(newUser)));

            expect(results.map((r) => r.status).sort()).to.deep.equal([201, 409, 409]);
            expect(await User.countDocuments({ email: "riley@nyu.edu" })).to.equal(1);
        });

        it("stores a bcrypt hash, not the password", async () => {
            const res = await api().post("/api/signup").send(newUser);
            const saved = await User.findById(res.body.id);

            expect(saved.password).to.not.equal("secret123");
            expect(await bcrypt.compare("secret123", saved.password)).to.equal(true);
        });

        it("gives the new user empty profile defaults", async () => {
            const res = await api().post("/api/signup").send(newUser);
            const saved = (await User.findById(res.body.id)).toJSON();

            expect(saved.verifications).to.deep.equal({ eduEmail: false, govId: false, phone: false });
            expect(saved.savedListingIds).to.deep.equal([]);
        });

        it("returns a token that works right away", async () => {
            const res = await api().post("/api/signup").send(newUser);
            const me = await api().get("/api/users/me").set("Authorization", `Bearer ${res.body.token}`);

            expect(me).to.have.status(200);
            expect(me.body.name).to.equal("Riley");
        });

        it("rejects missing fields", async () => {
            for (const missing of ["name", "email", "password"]) {
                const body = { ...newUser };
                delete body[missing];
                expect(await api().post("/api/signup").send(body)).to.have.status(400);
            }
        });

        it("rejects non-string fields", async () => {
            const res = await api().post("/api/signup").send({ ...newUser, email: { $ne: null } });
            expect(res).to.have.status(400);
        });

        it("rejects a duplicate email, ignoring case", async () => {
            const res = await api().post("/api/signup").send({ ...newUser, email: "NANA@nyu.edu" });
            expect(res).to.have.status(409);
        });
    });

    describe("POST /api/login", () => {
        const credentials = { email: "nana@nyu.edu", password: "password123" };

        it("logs in and returns a JWT for that user", async () => {
            const res = await api().post("/api/login").send(credentials);

            expect(res).to.have.status(200);
            expect(res.body).to.include({ id: "user1", name: "Nana", email: "nana@nyu.edu" });
            expect(jwt.verify(res.body.token, process.env.JWT_SECRET).sub).to.equal("user1");
        });

        it("ignores email case", async () => {
            const res = await api().post("/api/login").send({ ...credentials, email: "NANA@NYU.EDU" });
            expect(res).to.have.status(200);
        });

        it("rejects a wrong password or unknown email without a token", async () => {
            const wrongPassword = await api().post("/api/login").send({ ...credentials, password: "nope" });
            const unknownEmail = await api().post("/api/login").send({ ...credentials, email: "ghost@nyu.edu" });

            expect(wrongPassword).to.have.status(401);
            expect(unknownEmail).to.have.status(401);
            expect(wrongPassword.body).to.not.have.property("token");
        });

        it("rejects missing or non-string credentials", async () => {
            expect(await api().post("/api/login").send({ email: "nana@nyu.edu" })).to.have.status(400);
            expect(await api().post("/api/login").send({})).to.have.status(400);
            expect(await api().post("/api/login").send({ email: { $ne: null }, password: "x" })).to.have.status(400);
        });

        it("lets a user who just signed up log in", async () => {
            await api().post("/api/signup").send(newUser);
            const res = await api().post("/api/login").send({ email: "riley@nyu.edu", password: "secret123" });

            expect(res).to.have.status(200);
        });
    });

    describe("POST /api/forgot-password", () => {
        it("acknowledges the request without changing any password", async () => {
            const before = (await User.findById("user2")).password;
            const res = await api().post("/api/forgot-password").send({ email: "morgan@nyu.edu" });

            expect(res).to.have.status(200);
            expect((await User.findById("user2")).password).to.equal(before);
        });

        it("returns 400 without an email", async () => {
            expect(await api().post("/api/forgot-password").send({})).to.have.status(400);
        });
    });

    describe("POST /api/auth/logout", () => {
        it("returns 204", async () => {
            expect(await api().post("/api/auth/logout")).to.have.status(204);
        });
    });
});
