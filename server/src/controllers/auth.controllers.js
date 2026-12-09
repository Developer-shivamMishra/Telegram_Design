const { redisClient } = require("../config/redis")
const UserModel = require("../models/user")
const jwt = require('jsonwebtoken')

const requestOtp = async (req, res) => {

    try {
        const { phone } = req.body

        if (!phone || phone.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "valid phone number is required "
            })
        }

        const code = String(Math.floor(1000000 + Math.random() * 9000000))

        await redisClient.set(`otp:${phone}`, code, { EX: 300 })

        console.log(`[OTP]  ${phone} -> ${code} (expire in 5 min)`);

        return res.status(200).json({
            success: true,
            message: "OTP sent"
        })

    } catch (error) {
        return res.status(500).json({ error: "Internal server error" });
    }
}

const verifyOtp = async (req, res) => {

    try {
        const { phone, code } = req.body;

        if (!phone || !code) {
            return res.status(400).json({
                success: false,
                message: "phone and code are required"
            })
        }

        const savedCode = await redisClient.get(`otp:${phone}`);

        if (!savedCode || savedCode !== String(code)) {
            return res.status(400).json({
                success: false,
                message: "invalid or expired OTP"
            })
        }

        await redisClient.del(`otp:${phone}`);

        let user = await UserModel.findOne({ phone })
        let isNew = false;

        if (!user) {
            user = await UserModel.create({ phone });
            isNew = true
        }

        const token = jwt.sign(
            { userId: user._id, phone: user.phone },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        )
        res.cookie('token', token, {
            httpOnly: true, sameSite: "lax", maxAge: 24 * 60 * 60 * 1000
        })

        return res.status(200).json({
            success: true,
            token,
            user, isNew
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({ error: "internal server error" });
    }
}

const getUser = async (req, res) => {
    try {
        const user = await UserModel.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        return res.json({ success: true, user });
    } catch (error) {
        console.error("getMe error:", error.message);
        return res.status(500).json({ error: "Internal server error" });
    }
}

const logout = async (req, res) => {
    res.clearCookie('token')
    return res.status(200).json({
        success: true,
        message: "Logged  out"
    })
}

const updateProfile = async (req,res) => {
   try {
     const name= req.body.name?.trim();
    if(!name){
        return res.status(400).json({
            sucess:false,
            message:"name  is required"
        })
    }

    const user = await UserModel.findByIdAndUpdate(
        req.user.userId,
        {name},
        {new:true}

    )

    return res.status(200).json({
        sucess:true,
        user
    })
   } catch (error) {
    console.error("updateProfile error:", error.message);
    return res.status(500).json({ error: "Internal server error" });
   }
}
module.exports = { requestOtp, verifyOtp, logout, getUser,updateProfile }