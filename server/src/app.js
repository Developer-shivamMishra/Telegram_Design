const express = require("express");
const app = express();
const dotenv = require('dotenv')
const cors = require('cors')
dotenv.config()


app.use(express.json());
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

app.get('/api/health', (req, res) => {
    return res.json({
        message: "OK",
        status: true
    })
})

module.exports = app;