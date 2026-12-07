const jwt = require('jsonwebtoken')

const authMiddleWare = async (req, res, next) => {
    try {
        const token = req.cookies?.token

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "token not found"
            })
        }
        const decode = jwt.verify(token, process.env.JWT_SECRET)
        req.user = decode
        next()
    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
}





module.exports = authMiddleWare