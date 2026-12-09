const mongoose = require('mongoose');

const membershipSchema = new mongoose.Schema({

    user:{
        type : mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    },
    chat:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'Chat',
        required:true
    },
    role:{
        type: String,
        enum:["owner","admin","member","subscriber"],
        default :"member"
    },
    lastDeliveredMessage:{
        type: mongoose.Schema.Types.ObjectId,
        ref:"Message",
        default:null
    },
    lastSeenMessage:{
        type: mongoose.Schema.Types.ObjectId,
        ref:"Message",
        default:null
    }
},{
    timestamps:true
})

membershipSchema.index({user:1,chat:1},{unique:true})
membershipSchema.index({user:1})

const  MembershipModel = mongoose.model('Membership',membershipSchema);
module.exports = MembershipModel;