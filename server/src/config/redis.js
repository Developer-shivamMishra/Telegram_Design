const { createClient } = require('redis');

const redisClient = createClient({
    url: process.env.REDIS_URL,
})

redisClient.on("error", (err) => {
    console.log("Redis error :", err.messsage);

})

const ConnectRedis = async () => {
    await redisClient.connect();
    console.log("redis conntected");

}

module.exports = {
    redisClient,
    ConnectRedis

}