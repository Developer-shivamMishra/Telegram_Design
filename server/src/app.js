const express = require("express");
const app = express();
const cookieParser = require('cookie-parser')
const { default: mongoose } = require("mongoose");
const { redisClient } = require("./config/redis");
const authRouter = require("./routes/auth.routes");


app.use(express.json());
app.use(cookieParser())


app.get('/api/health', (req, res) => {
    const mongo = mongoose.connection.readyState === 1;
    const redis = redisClient.isReady;

    return res.status(mongo && redis ? 200 : 503).json({
        success: true,
        message: "OK",
        mongo, redis
    })
})

app.use("/api/auth", authRouter)

module.exports = app;