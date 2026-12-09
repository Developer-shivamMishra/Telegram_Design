const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    chat:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'Chat',
        required:true
    },
    sender:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    },
    text:{
        type: String,
        default:"",
        trim:true
    },
    type:{
        type: String,
        enum:['text','image','video','file'],
        default:'text'
    }
},{
    timestamps:true
})

messageSchema.index({chat:1,_id:-1})

const MessageModel = mongoose.model('Message',messageSchema);
module.exports = MessageModel;