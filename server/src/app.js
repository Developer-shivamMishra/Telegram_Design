const express = require("express");
const app = express();
const cors = require('cors');
const { default: mongoose } = require("mongoose");
const { redisClient } = require("./config/redis");



app.use(express.json());
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

app.get('/api/health', (req, res) => {
    const mongo = mongoose.connection.readyState === 1;
    const redis = redisClient.isReady;

    return res.status(mongo && redis ? 200 : 503).json({
        success: true,
        message: "OK",
        mongo, redis
    })
})

module.exports = app;