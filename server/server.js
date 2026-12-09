
const app = require('./src/app');
require("dotenv").config();
const jwt = require("jsonwebtoken");
const { parseCookie, parseSetCookie } = require("cookie");
const cors = require('cors')
const ConnectDB = require('./src/config/db');
const { ConnectRedis } = require("./src/config/redis")
const http = require("http")
const { Server } = require("socket.io");
const MembershipModel = require('./src/models/membershipModel');
const MessageModel = require('./src/models/messageModel');
const ChatModel = require('./src/models/chatModel');

const httpServer = http.createServer(app)

const io = new Server(httpServer, {
    cors: {
        origin: process.env.CLIENT_ORIGIN,
        credentials: true
    }
})
io.on('connection', (socket) => {
    console.log("socket connected", socket.id);

    socket.on("message:send",async ({chatId,text},ack) => {
        try {
            const senderId= socket.user.userId;
            const  cleanText  = text.trim()

            if(!chatId || !cleanText){
                return  ack?.({ok:false,error:"chatId  and text are required"})
            }
            
            const  members = await MembershipModel.find({chat:chatId})

            const isMember = members.some((m)=>m.user.toString() === senderId)

            if(!isMember){
                return ack?.({ok:false,error:"not a member of this chat"})
            }

            const  message = await MessageModel.create({
                chat:chatId,
                sender:senderId,
                text:cleanText,
                type:"text"
            })

            await ChatModel.findByIdAndUpdate(chatId,{
                lastMessage:{
                    text:cleanText,
                    sender:senderId,
                    createdAt:message.createdAt
                }
            })

            for(const member of members){
                io.to(`user:${member.user.toString()}`).emit("message:new",message)
            }
            ack?.({ok:true,message})
        } catch (error) {
            console.error("message:send error:", error.message);
            ack?.({ ok: false, error: "Failed to send message" });
        }
    })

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


