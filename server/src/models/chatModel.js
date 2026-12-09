const mongoose =   require('mongoose');

const chatSchema = new mongoose.Schema({
    type:{
        type: String,
        enum:['private', 'group', 'channel'],
        default: 'private'
    },
    title:{
        type: String,
        default: "",
        trim: true
    },
    privateKey:{
        type: String,
        unique: true,
        sparse: true
    },
    lastMessage:{
        text:{ type: String, default: "" },
        sender:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        createdAt:{ type: Date, default: Date.now }
    }
},{
    timestamps:true
})

const ChatModel = mongoose.model('Chat', chatSchema);
module.exports = ChatModel;