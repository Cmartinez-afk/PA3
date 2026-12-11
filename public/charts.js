
// Colors for each emotion
const emotionColors = {
    Happy: "#4CAF50",
    Sad: "#3985D6",
    Nervous: "#F4B942",
    Angry: "#E74C3C",
    Excited: "#9B59B6"
};


// ====================================
// BAR CHART
// ====================================

async function createEmotionBarChart() {

    try {

        const response = await fetch("/api/charts/emotion-counts");

        if (!response.ok) {
            throw new Error("Could not retrieve emotion counts");
        }

        const data = await response.json();

        const ctx = document.getElementById("emotionBarChart");

        new Chart(ctx, {

            type: "bar",

            data: {
                labels: data.map(item => item.emotion),

                datasets: [{
                    label: "Number of Selections",

                    data: data.map(item => Number(item.total)),

                    backgroundColor: data.map(
                        item => emotionColors[item.emotion]
                    )
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    },

                    title: {
                        display: true,
                        text: "Total Emotion Selections"
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true,

                        ticks: {
                            precision: 0
                        }
                    }
                }
            }
        });

    } catch (error) {

        console.error("Bar chart error:", error);

    }
}



// ====================================
// DOT GRAPH
// ====================================

async function createEmotionDotChart() {

    try {

        const response = await fetch("/api/charts/hourly-emotions");

        if (!response.ok) {
            throw new Error("Could not retrieve hourly emotions");
        }

        const data = await response.json();

        const emotions = [
            "Happy",
            "Sad",
            "Nervous",
            "Angry",
            "Excited"
        ];

        const datasets = emotions.map(emotion => {

            const points = data
                .filter(item => item.emotion === emotion)
                .map(item => ({
                    x: Number(item.hour),
                    y: Number(item.total)
                }));

            return {
                label: emotion,
                data: points,
                backgroundColor: emotionColors[emotion],
                pointRadius: 7,
                pointHoverRadius: 10
            };

        });

        const ctx = document.getElementById("emotionDotChart");

        new Chart(ctx, {

            type: "scatter",

            data: {
                datasets: datasets
            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    title: {
                        display: true,
                        text: "Emotion Selections by Hour"
                    }
                },

                scales: {

                    x: {
                        type: "linear",
                        min: 0,
                        max: 23,

                        ticks: {
                            stepSize: 1,

                            callback: value => {
                                return value + ":00";
                            }
                        },

                        title: {
                            display: true,
                            text: "Hour of the Day"
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            precision: 0
                        },

                        title: {
                            display: true,
                            text: "Number of Selections"
                        }
                    }
                }
            }
        });

    } catch (error) {

        console.error("Dot graph error:", error);

    }
}



// ====================================
// LOAD BOTH CHARTS
// ====================================

async function loadCharts() {

    await createEmotionBarChart();
    await createEmotionDotChart();

}

loadCharts();
