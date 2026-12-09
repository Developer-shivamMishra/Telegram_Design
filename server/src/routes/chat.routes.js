const express  = require('express');
const { getAllUsers, getOrCreateChat, getChatMessage, getMyChats, searchUsers } = require('../controllers/chat.contollers');
const authMiddleWare = require('../middleware/auth.middleware');

const  chatRouter = express.Router();
chatRouter.use(authMiddleWare);

chatRouter.get('/users',getAllUsers)
chatRouter.post('/private',getOrCreateChat)
chatRouter.get('/search',searchUsers)
chatRouter.get('/:chatId/messages',authMiddleWare,getChatMessage)
chatRouter.get("/",getMyChats)


module.exports = chatRouter