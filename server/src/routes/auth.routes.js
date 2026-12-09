const express = require('express');
const { requestOtp, verifyOtp, getUser, logout, updateProfile } = require('../controllers/auth.controllers');
const authMiddleWare = require('../middleware/auth.middleware');

const authRouter = express.Router();

authRouter.post("/request-otp", requestOtp)
authRouter.post("/verify-otp", verifyOtp)
authRouter.get("/me", authMiddleWare, getUser)
authRouter.get("/logout", authMiddleWare, logout)
authRouter.patch("/me",authMiddleWare,updateProfile)






module.exports = authRouter