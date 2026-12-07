const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    phone: {
        type: String,
        required: true,
        unique: true,
        trim: true

    },
    name:
    {
        type: String,
        default: "",
        trim: true
    },

    bio:
    {
        type: String,
        default: ""
    },
    username: {
        type: String,
        unique: true,
        lowercase: true,
        trim: true,
        sparse: true

    },
    avatar: {
        type: String,
        default: ""
    },
    lastSeen: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
})

const UserModel = mongoose.model("User", userSchema);
module.exports = UserModel