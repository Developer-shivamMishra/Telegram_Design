const { io } = require("socket.io-client");
const socket = io("http://localhost:3000");

socket.on('connect', () => {
    console.log("connected as : ", socket.id);

    socket.emit("ping:server", { msg: "hellow  telegram" },
        (reply) => {
            console.log("server ask", reply);
            socket.disconnect()

        }
    )

})