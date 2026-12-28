// Creates a management account, or changes the department of an existing one.
// Run with: npm run create-admin
const dns = require("dns");
dns.setServers(["8.8.8.8"]);

require("dotenv").config();

const readline = require("node:readline/promises");
const mongoose = require("mongoose");

const User = require("../models/User");
const { DEPARTMENTS } = require("../config/departments");

async function main() {
    const prompt = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    try {
        const email = (await prompt.question("College email: "))
            .trim()
            .toLowerCase();

        console.log("\n  0. Main admin (all departments)");
        DEPARTMENTS.forEach(({ name }, index) => {
            console.log(`  ${index + 1}. ${name}`);
        });

        const choice = Number(await prompt.question("\nDepartment number: "));

        if (!Number.isInteger(choice) || choice < 0 || choice > DEPARTMENTS.length) {
            throw new Error("Choose one of the numbers in the list.");
        }

        const department = choice === 0 ? null : DEPARTMENTS[choice - 1].id;

        await mongoose.connect(process.env.MONGODB_URI);

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            if (existingUser.role !== "ADMIN") {
                const answer = await prompt.question(
                    "This is a student account. Make it an admin? (yes/no): "
                );

                if (answer.trim().toLowerCase() !== "yes") {
                    console.log("Nothing was changed.");
                    return;
                }
            }

            existingUser.role = "ADMIN";
            existingUser.department = department;
            await existingUser.save();

            console.log("Account updated.");
            return;
        }

        const name = (await prompt.question("Name: ")).trim();
        const password = await prompt.question("Password (8 or more characters): ");

        if (password.length < 8) {
            throw new Error("The password must contain at least 8 characters.");
        }

        await User.create({ name, email, password, role: "ADMIN", department });

        console.log("Account created.");

    } catch (error) {
        console.error("Could not save the account:", error.message);
        process.exitCode = 1;

    } finally {
        prompt.close();
        await mongoose.disconnect();
    }
}

main();
