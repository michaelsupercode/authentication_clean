import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

export { User } from "./User.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "..", ".env") });

export const connectDB = async () => {
	if (!process.env.DB) {
		throw new Error("Missing DB environment variable");
	}

	await mongoose.connect(process.env.DB, {
		serverSelectionTimeoutMS: 10000,
	});

	console.log("Database connected");
};

export const getDBStatus = () => {
	const readyStateMap = {
		0: "disconnected",
		1: "connected",
		2: "connecting",
		3: "disconnecting",
	};

	return readyStateMap[mongoose.connection.readyState] || "unknown";
};