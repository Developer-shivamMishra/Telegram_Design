
const app = require('./src/app');
require("dotenv").config();
const jwt = require("jsonwebtoken");
const { parseCookie, parseSetCookie } = require("cookie");
const cors = require('cors')
const ConnectDB = require('./src/config/db');
const { ConnectRedis } = require("./src/config/redis")
const http = require("http")
const { Server } = require("socket.io");

const httpServer = http.createServer(app)

const io = new Server(httpServer, {
    cors: {
        origin: process.env.CLIENT_ORIGIN,
        credentials: true
    }
})
io.on('connection', (socket) => {
    console.log("socket connected", socket.id);


    socket.on("ping:server", (payload, ack) => {
        console.log("reveived ping:", payload);

        if (typeof ack === "function") {
            ack({
                pong: true,
                echo: payload,
                serverTime: Date.now()
            })
        }

    })
    socket.on("disconnect", (reason) => {

        console.log("disconnected", socket.id, reason)

    })
})

io.use((socket, next) => {
    const rawCookie = socket.handshake.headers.cookie || "";

    const cookies = parseCookie(rawCookie);

    const token = cookies.token || socket.handshake.auth?.token;
    if (!token) {
        return next(new Error("Authentication token required"));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = decoded;
        next()
    } catch (error) {
        next(new Error("Auth Error: Invalid token"))
    }

})

io.on("connection", (socket) => {
    console.log("socket connected ", socket.user.phone, socket.id);
    socket.join(`user:${socket.user.userId}`)

})

const startserver = async () => {
    try {
        await ConnectDB()
        await ConnectRedis()

        httpServer.listen(3000, () => {
            console.log("server is running on 3000");

        })
    } catch (error) {
        console.log("sever connection failed");
    }
}

startserver()


