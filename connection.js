
const mysql = require("mysql2/promise");

let connection = null;

// Connect to the database
const pool = mysql.createPool({
    host: "student-databases.cvode4s4cwrc.us-west-2.rds.amazonaws.com", 
    user: "CAMRYNMARTINEZ", 
    password: "IXL5snO6smtLywvpNN8sMxdpioCAzscrXER", 
    database: "CAMRYNMARTINEZ",

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Execute SQL queries
async function query(sql, params = []) {

    const [results] = await pool.execute(sql, params);

    return results;
}

// Export query function
module.exports = { query };
