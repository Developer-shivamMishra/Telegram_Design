
const app = require('./src/app')
const http = require("http")
const { Server } = require("socket.io");

const httpServer = http.createServer(app)

const io = new Server(httpServer)
io.on('connection', (socket) => {
    console.log("socket connected", socket.id);


    socket.on("ping:server", (payload, ack) => {
        console.log("reveived pingL:", payload);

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

httpServer.listen(3000, () => {
    console.log("server is running on 3000");

})


