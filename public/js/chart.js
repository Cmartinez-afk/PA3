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


// Store the line chart so we can update it
let emotionLineChart;

// Emotion colors
const emotionColors = {
    Happy: "green",
    Sad: "blue",
    Nervous: "orange",
    Angry: "red",
    Excited: "purple"
};


// Retrieve emotion data from the server
async function getEmotionData() {

    try {

        const response = await fetch("/api/emotion-stats");

        if (!response.ok) {
            throw new Error("Failed to retrieve emotion data");
        }

        const result = await response.json();

        return result.data;

    } catch (error) {

        console.error(error);
        return [];

    }
}


// Create the emotion frequency line chart
async function createEmotionLineChart() {

    const emotionData = await getEmotionData();

    const canvas = document.getElementById("emotionLineChart");

    if (!canvas) return;

    // Get all unique dates from the database
    const dates = [
        ...new Set(
            emotionData.map(record =>
                String(record.timestamp).slice(0, 10)
            )
        )
    ].sort();

    // List of possible emotions
    const emotions = [
        "Happy",
        "Sad",
        "Nervous",
        "Angry",
        "Excited"
    ];

    // Create a dataset for each emotion
    const datasets = emotions.map(emotion => {

        return {
            label: emotion,
            data: dates.map(date => {
                // Count how many times this emotion was recorded on this date
                return emotionData.filter(record => {
                    return (
                        record.emotion === emotion &&
                        String(record.timestamp).slice(0, 10) === date
                    );
                }).length;
            }),
            borderColor: emotionColors[emotion],
            backgroundColor: emotionColors[emotion],
            tension: 0.3,
            fill: false
        };
    });

    // Create the chart
    emotionLineChart = new Chart(canvas, {
        type: "line",
        data: {
            labels: dates,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: "Emotion Selections Over Time"
                },
                legend: {
                    display: true
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Date"
                    }
                },

                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    },
                    title: {
                        display: true,
                        text: "Number of Emotion Selections"
                    }
                }
            }
        }
    });

    // Add dropdown functionality
    const emotionSelect =
        document.getElementById("emotionSelect");
    if (emotionSelect) {
        emotionSelect.addEventListener("change", function () {
            const selectedEmotion = this.value;
            emotionLineChart.data.datasets.forEach(dataset => {
                dataset.hidden =
                    selectedEmotion !== "All" &&
                    dataset.label !== selectedEmotion;
            });
            emotionLineChart.update();
        });
    }
}

// Run the chart when the page loads
document.addEventListener("DOMContentLoaded", function () {
    createEmotionLineChart();
});

// Display all charts
updateEmotionChart();
createBarChart();
createScatterChart();

