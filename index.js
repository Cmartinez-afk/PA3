const express = require("express");
const mysql = require("mysql2/promise");
const sendSMS = require("./twilio.js");

const app = express();
//app.use(cors());
app.use(express.static("public"));

app.use(express.static(__dirname + '/public'));
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use(express.json());

let connection = null;

async function query(sql, params = []) {
    if (connection === null) {
        console.log('Connecting to database...');

        connection = await mysql.createConnection({
            host: "student-databases.cvode4s4cwrc.us-west-2.rds.amazonaws.com",
            user: "CAMRYNMARTINEZ",
            password: "IXL5snO6smtLywvpNN8sMxdpioCAzscrXER",
            database: "CAMRYNMARTINEZ"
        });
    }

    const [results] = await connection.execute(sql, params);
    return results;
}


app.post("/api/emotion", async (req, res) => {

    console.log("Received emotion request:");
    console.log("Request body:", req.body);
    console.log("Emotion:", req.body?.emotion);
    console.log("Timestamp:", req.body?.timestamp);

    console.log("POST /api/emotion received");
    console.log("Body:", req.body);

    const emotion = req.body.emotion;
    const timestamp = req.body.timestamp;

    console.log("Emotion:", emotion);
    console.log("Timestamp:", timestamp);

    // Validate incoming data
    const validEmotions = [
        "Happy",
        "Sad",
        "Nervous",
        "Angry",
        "Excited"
    ];

    if (!validEmotions.includes(emotion) || !timestamp) {
        return res.status(400).json({
            success: false,
            message: "Invalid or missing emotion or timestamp."
        });
    }



    try {

        const mysqlTimestamp = timestamp.replace("T", " ").replace("Z", "");

        console.log("Attempting database insert...");

        await query(
            "INSERT INTO emotion_tracker (emotion, timestamp) VALUES (?, ?)",
            [emotion, mysqlTimestamp]
        );
        console.log("Emotion saved:", emotion);

        res.json({
            success: true,
            message: "Emotion data received and saved",
            emotion: emotion,
            timestamp: timestamp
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

app.post("/send-sms", async (req, res) => {

    const phoneNumber = req.body.phoneNumber;
    const message = req.body.message;

    try {

        if (!phoneNumber || !message) {
            return res.status(400).json({
                success: false,
                message: "Phone number and message are required."
            });
        }

        console.log("Sending SMS...");

        await sendSMS();

        res.json({
            success: true,
            message: "SMS submitted successfully."
        });

    } catch (error) {

        console.error("SMS error:", error.message);

        res.status(500).json({
            success: false,
            message: "SMS submission failed."
        });

    }

});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});