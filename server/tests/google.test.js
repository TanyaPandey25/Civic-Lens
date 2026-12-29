const test = require("node:test");
const assert = require("node:assert/strict");

const { readCollegeAccount } = require("../services/googleService");

const COLLEGE = {
    sub: "1",
    name: "Asha",
    email: "Asha@bmsce.ac.in",
    email_verified: true,
    hd: "bmsce.ac.in"
};

test("a college Google account is accepted", () => {
    assert.deepEqual(readCollegeAccount(COLLEGE), {
        googleId: "1",
        email: "asha@bmsce.ac.in",
        name: "Asha"
    });
});

test("every other Google account is refused", () => {
    const others = [
        { email: "asha@gmail.com", hd: undefined },
        // A personal Google account that uses a college address
        { hd: undefined },
        { hd: "another.ac.in" },
        { email: "asha@another.ac.in" },
        { email: "asha@bmsce.ac.in.example.com" },
        { email_verified: false },
        { sub: undefined }
    ];

    for (const changes of others) {
        assert.equal(readCollegeAccount({ ...COLLEGE, ...changes }), null);
    }

    assert.equal(readCollegeAccount(undefined), null);
});
