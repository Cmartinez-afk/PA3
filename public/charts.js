
// Emotion colors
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

    const response = await fetch("/api/charts/emotion-counts");
    const data = await response.json();

    const ctx = document.getElementById("emotionBarChart");

    new Chart(ctx, {
        type: "bar",

        data: {
            labels: data.map(item => item.emotion),

            datasets: [{
                label: "Emotion Selections",

                data: data.map(item => Number(item.total)),

                backgroundColor: data.map(
                    item => emotionColors[item.emotion]
                )
            }]
        },

        options: {
            responsive: true,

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
}



// ====================================
// DOT GRAPH
// ====================================

async function createEmotionDotChart() {

    const response = await fetch("/api/charts/hourly-emotions");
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
            pointRadius: 7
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

                        callback: value => value + ":00"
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
}



// ====================================
// LOAD BOTH CHARTS
// ====================================

async function loadCharts() {

    try {
        await createEmotionBarChart();
        await createEmotionDotChart();

    } catch (error) {
        console.error("Error loading charts:", error);
    }
}

loadCharts();
