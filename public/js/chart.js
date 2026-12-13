// Retrieve emotion data from the Express server
async function getEmotionData() {

    try {

        const response = await fetch("/api/emotion-stats");

        if (!response.ok) {
            throw new Error("Failed to retrieve emotion data");
        }

        const result = await response.json();

        return result.data;

    } catch (error) {

        console.error("Error retrieving chart data:", error);

        return [];

    }
}



async function createBarChart() {

    const emotions = await getEmotionData();

    // List of possible emotions
    const emotionNames = [
        "Happy",
        "Sad",
        "Nervous",
        "Angry",
        "Excited"
    ];

    // Count how many times each emotion appears
    const emotionCounts = emotionNames.map(emotion => {

        return emotions.filter(item =>
            item.emotion === emotion
        ).length;

    });

    // Create the chart
    const barChart = new Chart(
        document.getElementById("barChart"),
        {
            type: "bar",

            data: {
                labels: emotionNames,

                datasets: [{
                    label: "Number of Button Presses",
                    data: emotionCounts,
                    backgroundColor: [
                        "rgba(75, 192, 192, 0.7)",
                        "rgba(54, 162, 235, 0.7)",
                        "rgba(255, 206, 86, 0.7)",
                        "rgba(255, 99, 132, 0.7)",
                        "rgba(153, 102, 255, 0.7)"
                    ],
                    borderWidth: 1
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        },
                        title: {
                            display: true,
                            text: "Number of Presses"
                        }
                    },

                    x: {
                        title: {
                            display: true,
                            text: "Emotion"
                        }
                    }
                }
            }
        }
    );
}


async function createScatterChart() {

    const emotions = await getEmotionData();

    const emotionNames = [
        "Happy",
        "Sad",
        "Nervous",
        "Angry",
        "Excited"
    ];

    // Give each emotion a number for the Y-axis
    const emotionPositions = {
        "Happy": 1,
        "Sad": 2,
        "Nervous": 3,
        "Angry": 4,
        "Excited": 5
    };

    // Create a separate dataset for each emotion
    const datasets = emotionNames.map((emotion, index) => {

        return {

            label: emotion,

            data: emotions
                .filter(item => item.emotion === emotion)
                .map(item => {

                    const date = new Date(item.timestamp);

                    // Convert time into decimal hours
                    const hour =
                        date.getHours() +
                        date.getMinutes() / 60 +
                        date.getSeconds() / 3600;

                    return {
                        x: hour,
                        y: emotionPositions[emotion]
                    };

                }),

            backgroundColor: [
                "rgba(75, 192, 192, 0.8)",
                "rgba(54, 162, 235, 0.8)",
                "rgba(255, 206, 86, 0.8)",
                "rgba(255, 99, 132, 0.8)",
                "rgba(153, 102, 255, 0.8)"
            ][index],

            pointRadius: 6

        };

    });

    // Create the scatter plot
    const scatterChart = new Chart(
        document.getElementById("scatterChart"),
        {
            type: "scatter",

            data: {
                datasets: datasets
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                scales: {

                    x: {
                        min: 0,
                        max: 24,

                        title: {
                            display: true,
                            text: "Time of Day"
                        },

                        ticks: {
                            stepSize: 2,

                            callback: function (value) {

                                const hour = value % 24;

                                const suffix = hour >= 12 ? "PM" : "AM";

                                const displayHour =
                                    hour % 12 || 12;

                                return displayHour + ":00 " + suffix;

                            }
                        }
                    },

                    y: {
                        min: 0.5,
                        max: 5.5,

                        title: {
                            display: true,
                            text: "Emotion Selected"
                        },

                        ticks: {
                            stepSize: 1,

                            callback: function (value) {

                                return emotionNames[value - 1] || "";

                            }
                        }
                    }
                }
            }
        }
    );
}

const emotionSelect = document.getElementById("emotionSelect");
const chartCanvas = document.getElementById("emotionLineChart");

let emotionChart = null;

// List of possible emotions
const lineEmotionNames = [
    "Happy",
    "Sad",
    "Nervous",
    "Angry",
    "Excited"
];

// Assign a color to each emotion
const emotionColors = {
    "Happy": "rgba(75, 192, 192, 1)",
    "Sad": "rgba(54, 162, 235, 1)",
    "Nervous": "rgba(255, 206, 86, 1)",
    "Angry": "rgba(255, 99, 132, 1)",
    "Excited": "rgba(153, 102, 255, 1)"
};


// Retrieve and update line graph

async function updateEmotionChart() {

    const selectedEmotion = emotionSelect.value;

    try {

        const response = await fetch(
            `/api/emotion-trends?emotion=${encodeURIComponent(selectedEmotion)}`
        );

        if (!response.ok) {
            throw new Error("Failed to retrieve emotion data");
        }

        const results = await response.json();

        // Get all unique 15-minute time intervals
        const timeSlots = [...new Set(
            results.map(row => Number(row.timeSlot))
        )].sort((a, b) => a - b);

        // Determine which emotions to display
        const displayedEmotions =
            selectedEmotion === "All"
                ? lineEmotionNames
                : [selectedEmotion];

        // Create a separate line for each emotion
        const datasets = displayedEmotions.map(emotion => {

            return {

                label: emotion,

                data: timeSlots.map(slot => {

                    const matchingRecord = results.find(row =>
                        Number(row.timeSlot) === slot &&
                        row.emotion === emotion
                    );

                    return {
                        // Convert time slot into decimal hours
                        x: slot / 4,

                        // Number of button presses
                        y: matchingRecord
                            ? Number(matchingRecord.total)
                            : 0
                    };

                }),

                borderColor: emotionColors[emotion],

                backgroundColor: emotionColors[emotion],

                borderWidth: 2,

                pointRadius: 4,

                tension: 0.3

            };

        });


        // Create the chart
        if (emotionChart === null) {

            emotionChart = new Chart(chartCanvas, {

                type: "line",

                data: {
                    datasets: datasets
                },

                options: {

                    responsive: true,

                    maintainAspectRatio: false,

                    plugins: {
                        legend: {
                            display: true,
                            position: "top"
                        }
                    },

                    scales: {

                        // X AXIS: TIME OF DAY
                        x: {

                            type: "linear",

                            min: 0,

                            max: 24,

                            title: {
                                display: true,
                                text: "Time of Day"
                            },

                            ticks: {

                                stepSize: 2,

                                callback: function(value) {

                                    const hour = value % 24;

                                    const suffix =
                                        hour >= 12 ? "PM" : "AM";

                                    const displayHour =
                                        hour % 12 || 12;

                                    return displayHour + ":00 " + suffix;

                                }

                            }

                        },

                        // Y AXIS: NUMBER OF PRESSES
                        y: {

                            beginAtZero: true,

                            title: {
                                display: true,
                                text: "Number of Button Presses"
                            },

                            ticks: {
                                stepSize: 1,
                                precision: 0
                            }

                        }

                    }

                }

            });

        } else {

            // Update the existing chart
            emotionLineChart.data.datasets = datasets;

            emotionLineChart.update();

        }

    } catch (error) {

        console.error("Error updating line graph:", error);

    }

}


// Listen for dropdown changes
emotionSelect.addEventListener(
    "change",
    updateEmotionChart
);

// Display all charts
updateEmotionChart();
createBarChart();
createScatterChart();

