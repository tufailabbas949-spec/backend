import jwt from "jsonwebtoken";

export const authMiddleware = (req, res, next) => {
    try {
        // Cookie se token lo
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        // Token verify karo
        const decoded = jwt.verify(
            token,
            process.env.JWT_SCR
        );

        // User ki information request me attach karo
        req.user = decoded;

        console.log("Decoded user:", decoded);

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};