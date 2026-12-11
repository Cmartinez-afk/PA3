const express = require("express");
const path = require("path");
const sendSMS = require("./twilio.js");
const query = require("./connection.js");

require("dotenv").config();

const app = express();

app.use(express.static("public"));
app.use(express.json());


const chartRoutes = express.Router();

// Emotion totals
chartRoutes.get("/emotion-counts", async (req, res) => {
    try {
        const results = await query(`
            SELECT emotion, COUNT(*) AS total
            FROM emotion_tracker
            GROUP BY emotion
        `);

        res.json(results);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Could not retrieve emotion counts."
        });
    }
});


// Hourly emotion totals
chartRoutes.get("/hourly-emotions", async (req, res) => {
    try {
        const results = await query(`
            SELECT
                HOUR(timestamp) AS hour,
                emotion,
                COUNT(*) AS total
            FROM emotion_tracker
            GROUP BY HOUR(timestamp), emotion
            ORDER BY hour
        `);

        res.json(results);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Could not retrieve hourly emotions."
        });
    }
});

app.use("/api/charts", chartRoutes);


app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Track consecutive emotion button presses
let lastEmotion = null;
let repeatCount = 0;
let lastPressTime = 0;

const EMOTION_THRESHOLD = 4;
const EMOTION_INTERVAL = 1000;


// Receive Arduino emotion data
app.post("/api/emotion", async (req, res) => {

    console.log("POST /api/emotion received");
    console.log("Request body:", req.body);

    const emotion = req.body.emotion;
    const timestamp = req.body.timestamp;

    const validEmotions = [
        "Happy",
        "Sad",
        "Nervous",
        "Angry",
        "Excited"
    ];

    // Validate incoming data
    if (!validEmotions.includes(emotion) || !timestamp) {
        return res.status(400).json({
            success: false,
            message: "Invalid or missing emotion or timestamp."
        });
    }

    try {

        // Convert Arduino timestamp to MySQL format
        const mysqlTimestamp = timestamp.replace("T", " ").replace("Z", "");

        // INSERT emotion into database
        console.log("Attempting database insert...");

        await query(
            "INSERT INTO emotion_tracker (emotion, timestamp) VALUES (?, ?)",
            [emotion, mysqlTimestamp]
        );

        console.log("Emotion saved:", emotion);


        // --------------------------------
        // CHECK FOR REPEATED EMOTION PRESSES
        // --------------------------------

        const currentTime = Date.now();

        if (
            emotion === lastEmotion &&
            currentTime - lastPressTime <= EMOTION_INTERVAL
        ) {
            repeatCount++;
        } else {
            // Different emotion or too much time passed
            lastEmotion = emotion;
            repeatCount = 1;
        }

        lastPressTime = currentTime;

        console.log("Current emotion:", lastEmotion);
        console.log("Consecutive presses:", repeatCount);


        // --------------------------------
        // SEND TWILIO SMS IF THRESHOLD MET
        // --------------------------------

        let smsSent = false;

        if (repeatCount >= EMOTION_THRESHOLD) {

            console.log("Emotion threshold reached!");

            const message =
                `The ${emotion} emotion button has been pressed 4 or more times in a row!`;

            const phoneNumber = process.env.MY_PHONE_NUMBER;

            // Reset counter so another SMS requires a new sequence
            repeatCount = 0;
            lastEmotion = null;
            lastPressTime = 0;

            if (phoneNumber) {

                try {

                    console.log("Sending Twilio SMS...");

                    await sendSMS(phoneNumber, message);

                    console.log("SMS sent successfully!");

                    smsSent = true;

                } catch (smsError) {

                    console.error("TWILIO ERROR:", smsError.message);

                }

            } else {
                console.error("MY_PHONE_NUMBER is not configured.");
            }
        }


        // Respond to Arduino
        res.json({
            success: true,
            message: "Emotion data received and saved",
            emotion: emotion,
            timestamp: timestamp,
            repeatCount: repeatCount,
            smsSent: smsSent
        });

    } catch (error) {

        console.error("DATABASE ERROR:");
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Error saving emotion data",
            error: error.message
        });
    }
});


const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
