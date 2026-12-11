
const mysql = require("mysql2/promise");

let connection = null;

// Connect to database and execute queries
async function query(sql, params = []) {

    if (connection === null) {
        console.log("Connecting to database...");

        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log("Database connected!");
    }

    const [results] = await connection.execute(sql, params);

    return results;
}

// Export query function so other files can use it
module.exports = query;
