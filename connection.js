
const mysql = require("mysql2/promise");

let connection = null;

// Connect to the database
async function connectToDatabase() {

    if (connection === null) {
        console.log("Connecting to database...");

        connection = await mysql.createConnection({
            host: "student-databases.cvode4s4cwrc.us-west-2.rds.amazonaws.com",
            user: "CAMRYNMARTINEZ",
            password: "IXL5snO6smtLywvpNN8sMxdpioCAzscrXER",
            database: "CAMRYNMARTINEZ"
        });

        console.log("Connected to database!");
    }

    return connection;
}

// Execute SQL queries
async function query(sql, params = []) {

    const db = await connectToDatabase();

    const [results] = await db.execute(sql, params);

    return results;
}

// Export the query function
module.exports = { query };
