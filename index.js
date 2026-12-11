require("dotenv").config();

const express = require("express");
const path = require("path");
const { query } = require("./connection.js");
const sendSMS = require("./twilio.js");

const app = express();

app.use(express.static("public"));
app.use(express.json());

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use(express.json());

const VALID_EMOTIONS = [
    "Happy",
    "Sad",
    "Nervous",
    "Angry",
    "Excited"
];

app.post("/api/emotion", async (req, res) => {

    console.log("\n-----------------------------");
    console.log("POST /api/emotion received");
    console.log("Request body:", req.body);

    const { emotion, timestamp } = req.body || {};

    // Validate incoming data
    if (!VALID_EMOTIONS.includes(emotion) || !timestamp) {

        console.log("Invalid emotion or timestamp!");

        return res.status(400).json({
            success: false,
            message: "Invalid or missing emotion or timestamp."
        });
    }

    try {

        console.log("Emotion:", emotion);
        console.log("Timestamp:", timestamp);

        // Convert ISO timestamp to MySQL format
        const mysqlTimestamp = timestamp
            .replace("T", " ")
            .replace("Z", "");

        console.log("Saving to database...");

        const result = await query(
            `INSERT INTO emotion_tracker (emotion, timestamp)
             VALUES (?, ?)`,
            [emotion, mysqlTimestamp]
        );

        console.log("Database insertion successful!");
        console.log("Inserted ID:", result.insertId);

        return res.status(200).json({
            success: true,
            message: "Emotion data saved successfully.",
            emotion: emotion,
            timestamp: timestamp
        });

    } catch (error) {

        console.error("DATABASE INSERT ERROR:");
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Error saving emotion data."
        });
    }
});

app.get("/api/charts/emotion-counts", async (_req, res) => {
    try {
        const rows = await query(
            `SELECT emotion, COUNT(*) AS total
             FROM emotion_tracker
             GROUP BY emotion
             ORDER BY FIELD(emotion, 'Happy', 'Sad', 'Nervous', 'Angry', 'Excited')`
        );
        res.json(rows);
    } catch (error) {
        console.error("Emotion counts query failed:", error.message);
        res.status(500).json({ message: "Could not load emotion counts." });
    }
});

app.get("/api/charts/hourly-emotions", async (_req, res) => {
    try {
        const rows = await query(
            `SELECT emotion, HOUR(timestamp) AS hour, COUNT(*) AS total
             FROM emotion_tracker
             GROUP BY emotion, HOUR(timestamp)
             ORDER BY hour`
        );
        res.json(rows);
    } catch (error) {
        console.error("Hourly emotions query failed:", error.message);
        res.status(500).json({ message: "Could not load hourly emotion data." });
    }
});

app.get("/api/charts/emotion-over-time", async (req, res) => {
    const { emotion, startDate, endDate } = req.query;

    if (!VALID_EMOTIONS.includes(emotion)) {
        return res.status(400).json({ message: "Choose a valid emotion." });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate || "") ||
        !/^\d{4}-\d{2}-\d{2}$/.test(endDate || "")) {
        return res.status(400).json({ message: "Choose a valid start and end date." });
    }
    if (startDate > endDate) {
        return res.status(400).json({ message: "Start date must be on or before end date." });
    }

    try {
        const rows = await query(
            `SELECT DATE(timestamp) AS day, COUNT(*) AS total
             FROM emotion_tracker
             WHERE emotion = ?
               AND timestamp >= ?
               AND timestamp < DATE_ADD(?, INTERVAL 1 DAY)
             GROUP BY DATE(timestamp)
             ORDER BY day`,
            [emotion, startDate, endDate]
        );
        res.json(rows);
    } catch (error) {
        console.error("Dynamic chart query failed:", error.message);
        res.status(500).json({ message: "Could not load the selected chart data." });
    }
});

app.post("/send-sms", async (req, res) => {
    const { phoneNumber, message } = req.body || {};
    if (!phoneNumber || !message) {
        return res.status(400).json({ success: false, message: "Phone number and message are required." });
    }

    try {
        await sendSMS();
        res.json({ success: true, message: "SMS submitted successfully." });
    } catch (error) {
        console.error("SMS error:", error.message);
        res.status(500).json({ success: false, message: "SMS submission failed." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});