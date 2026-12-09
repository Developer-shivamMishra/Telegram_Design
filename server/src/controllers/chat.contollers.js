const ChatModel = require("../models/chatModel")
const MembershipModel = require("../models/membershipModel")
const MessageModel = require("../models/messageModel")
const UserModel = require("../models/user")

const getAllUsers = async(req,res)=>{
    try {
        const users= await UserModel.find({
            _id:{$ne:req.user.userId},
        }).select("_id name phone username avatar lastSeen")

        return res.status(200).json({success:true , users})
    } catch (error) {
       return   res.status(500).json({message:"Error fetching users"})
    }
}

const  getOrCreateChat = async (req,res) => {
    try {
        const myId = req.user.userId;
        const {targetUserId} = req.body;

        if(!targetUserId || targetUserId === myId){
            return res.status(400).json({success:false,message:"Invalid target userid"})
        }

        const  privateKey = [myId,targetUserId].sort().join("_")

        let chat = await ChatModel.findOne({privateKey})
        if(!chat){
            chat = await ChatModel.create({type:"private",privateKey})
            await MembershipModel.insertMany([
                {user:myId,chat:chat._id,role:"member"},
                {user:targetUserId,chat:chat._id,role:"member"}
            ])
        }

        return res.status(200).json({
            success:true,
            message:"chat create successfully",
            chat
        })
    } catch (error) {
        console.log(error.message);
        
          res.status(500).json({message:"Error fetching users"})
    }

}

const getChatMessage  = async (req,res) => {
   try {
     const {chatId} = req.params;

    const isMember  =  await MembershipModel.findOne({
        chat:chatId,
        user:req.user.userId
    })

    if(!isMember){
        return res.status(403).json({
            success:false,
            message:"not a member of this chat"
        })
    }

    const messages = await  MessageModel.find({chat:chatId}).sort({_id:1})
    return res.status(200).json({
        success:true,
        message:"Fetch chat messages",
        messages
    })
   } catch (error) {
    console.error(error.message);
      res.status(500).json({message:"Error fetching users"})
   }
}

const searchUsers = async (req,res) => {
    try {
        const search = req.query.q?.trim();

    if(!search){
        return res.json({success:true,users:[]})
    }

    const users = await UserModel.find({
        _id:{$ne:req.user.userId},
        $or:[
           { name:{$regex:search,$options:"i"}},
           { phone:{$regex:search,$options:"i"}},
           { username:{$regex:search,$options:"i"}},
        ]
    }).select("_id name phone username avatar").limit(10)

    return res.json({success:true,users})
    } catch (error) {
        console.error("searchUsers error:", error.message);
    return res.status(500).json({ error: "Internal server error"})
    }
}

const getMyChats = async (req,res) => {
    try {
        const  myId = req.user.userId

        const meMemberships = await  MembershipModel.find({user:myId}).populate('chat')
        const chats = [];
        for(const m of meMemberships){
            if(!m.chat) continue
        

        const otherMembership = await  MembershipModel.findOne({chat:m.chat._id,user:{$ne:myId}}).populate("user", "_id name phone username avatar lastSeen");

        chats.push({
            _id:m.chat._id,
            type:m.chat.type,
            title:m.chat.title,
            lastMessage:m.chat.lastMessage,
            updateAt:m.chat.updateAt,
            otherUser:otherMembership?.user ||null
        })
    }
        chats.sort((a,b)=>{
            const timeA =  new Date(a.lastMessage?.createdAt || a.updatedAt).getTime()
            const timeB= new Date(b.lastMessage?.createdAt || b.updatedAt).getTime()
            return timeB - timeA
        })

        return res.json({success:true,chats})
    } catch (error) {
       console.error("getMyChats error:", error.message);
    return res.status(500).json({ error: "Internal server error" }); 
    }
}
module.exports  = {
    getAllUsers,getOrCreateChat,getChatMessage,searchUsers,getMyChats
}