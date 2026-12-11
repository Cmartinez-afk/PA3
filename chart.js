
const express = require("express");
const Chart = require("chart.js/auto");
const query = require("./connection.js");

const router = express.Router();


// ====================================
// DATABASE ROUTES
// ====================================

// Get total selections for each emotion
router.get("/emotion-counts", async (req, res) => {

    try {

        const results = await query(`
            SELECT emotion, COUNT(*) AS total
            FROM emotion_tracker
            GROUP BY emotion
        `);

        res.json(results);

    } catch (error) {

        console.error("Error retrieving emotion counts:", error);

        res.status(500).json({
            success: false,
            message: "Could not retrieve emotion counts."
        });
    }
});


// Get emotion selections by hour
router.get("/hourly-emotions", async (req, res) => {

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

        console.error("Error retrieving hourly emotions:", error);

        res.status(500).json({
            success: false,
            message: "Could not retrieve hourly emotions."
        });
    }
});


// ====================================
// CHART.JS CONFIGURATION
// ====================================

const emotionColors = {
    Happy: "#4CAF50",
    Sad: "#3985D6",
    Nervous: "#F4B942",
    Angry: "#E74C3C",
    Excited: "#9B59B6"
};


// Export router for the server
module.exports = router;
