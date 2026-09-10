import express from "express";
import jwt from "jsonwebtoken"
import { dbConnect } from "./src/db/db.js";
import "dotenv/config";
import cookieParser from "cookie-parser";
import multer from "multer";
import { postModle } from "./src/model/post.model.js";
import uploadimage from "./src/services/storage.service.js";
import cors from "cors"
import { userModel } from "./src/model/user.model.js";
import bcrypt from "bcryptjs";
import { authMiddleware } from "./src/middleware/auth.middleware.js";
const port = process.env.PORT || 5000;

const app = express();
app.use(express.json())
app.use(
    cors({
        origin: "https://fronend-addpost.vercel.app",
        credentials: true,
    })
);
app.use(cookieParser());
const upload = multer({ storage: multer.memoryStorage() })
console.log("KEY:", process.env.IMAGEKIT_PRIVATE_KEY);

dbConnect();

app.get("/", (req, res) => {
    res.json({
        "server run ": port
    })
})

app.post("/create", authMiddleware, upload.single("Image"), async (req, res) => {
    // console.log(req.file)
    // console.log(req.body)
    console.log(req.user.id)
    const result = await uploadimage(req.file.buffer)
    const data = req.body
    await postModle.create({
        "Image": result.url,
        "title": data.title,
        "createdBy": req.user.id
    })
    res.status(200).json({
        "message": "post created "
    })
})
app.delete("/delete/:index", authMiddleware, async (req, res) => {
    const id = req.params.index
    await postModle.findOneAndDelete({
        _id: id,
        createdBy: req.user.id
    })
    res.status(200).json({
        "message": "post deleted"
    })
})
app.get("/posts", authMiddleware, async (req, res) => {
    console.log(req.body)
    const posts = await postModle.find().populate({
        path: "createdBy",
        model: "user"
    })

    res.status(200).json({
        "message": "data fetching data",
        "all_post": posts
    })
})
app.get("/get/user", authMiddleware, async (req, res) => {
    const { search } = req.query
    console.log("search:", search);
    const all_user = await userModel.find(
        search
            ? { username: { $regex: search, $options: "i" } }
            : {}
    ).limit(10)
    res.status(200).json({
        "message": "data fetching succufully",
        "all_users": all_user
    })
})
app.post("/create/user", async (req, res) => {
    const { username, email, password, age } = req.body
    const isUserExist = await userModel.findOne({
        $or: [
            { username },
            { email }
        ]
    })
    if (isUserExist) {
        return res.status(409).json({ "message": "User already exist" })
    }
    if (!password || password.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters"
        });
    }
    const hashPassword = await bcrypt.hash(password, 10)
    const user = await userModel.create({
        username,
        email,
        password: hashPassword,
        age
    })
    // const token = jwt.sign({
    //     id: user._id,
    //     username: user.username
    // }, process.env.JWT_SCR)
    // res.cookie("token", token)




    res.status(201).json({
        "message": "User created successfully",
        "user": {
            id: user._id,
            username: user.username,
            email: user.email,
            age: user.age
        }
    })
})

app.post("/login/user", async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. User find karo
        const user = await userModel.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // 2. Password compare karo
        const isPasswordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordMatch) {
            return res.status(401).json({
                message: "Invalid password"
            });
        }

        // 3. JWT token banao
        const token = jwt.sign(
            {
                id: user._id,
                username: user.username
            },
            process.env.JWT_SCR,
            {
                expiresIn: "7d"
            }
        );

        // 4. Cookie me token save karo
        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none"
        });

        // 5. Response
        res.status(200).json({
            message: "Login successful",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                age: user.age
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});
app.post("/logout/user", (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: false,
        sameSite: "lax"
    });

    res.json({
        message: "Logout successful"
    });
});


app.get("/auth/me", authMiddleware, (req, res) => {
    res.status(200).json({
        user: req.user
    });
});


app.get("/api/users/me", authMiddleware, async (req, res) => {
    try {
        const userid = req.user.id;
        // console.log("userid:", userid);
        const user = await userModel.findById(userid)

        const posts = await postModle.find({ createdBy: userid }) .populate("createdBy", "username");;
        console.log("posts:", posts);
        // console.log("user:", user);
        if (!user) {
            return res.status(404).json({
                "message": "user not find"
            })
        }

        res.status(200).json({
            "message": "user data fetching",
            "user": user,
            "posts": posts
        })

    } catch (error) {
        console.error("error", error)
    }

})

app.patch("/api/users/update", authMiddleware, async (req, res) => {
    const userId = req.user.id;
    console.log("userId:", userId);
    try {
        const { username } = req.body;
        console.log("username:", username);
        const updateData = await userModel.findByIdAndUpdate(userId, { username },   { new: true });
        console.log("updateData:", updateData);
        if (!updateData) {
            return res.status(404).json({ message: "User not found" });
        }
        res.status(200).json({ message: "User updated successfully", user: updateData });
    } catch (error) {
        console.error("Error updating user:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})


app.listen(port, "0.0.0.0", () => {
    console.log(`server run on port ${port} `)
} )
