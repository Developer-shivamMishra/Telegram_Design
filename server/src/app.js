const express = require("express");
const app = express();
const { default: mongoose } = require("mongoose");
const { redisClient } = require("./config/redis");



app.use(express.json());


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