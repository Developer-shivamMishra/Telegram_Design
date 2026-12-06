const { default: mongoose } = require('mongoose');
const mogoose = require('mongoose');

const ConnectDB = async () => {
    const response = await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
    return response

}

module.exports = ConnectDB