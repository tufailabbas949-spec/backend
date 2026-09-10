import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true,
        unique: true,
    },
    userimage:{
        type:String
    },
    email: {
        type: String,
        required: true,
        trim: true,
    },
    password: {
        type: String,
        required: true,
        trim: true,
    },
    age: {
        type: Number,
        min: 15,
        required: true
    },
    followers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "user"
    }],
    following: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "user"
    }],
    posts:[{
        type: mongoose.Schema.Types.ObjectId,
        ref: "post"
    }],
    isActive: {
        type: Boolean,
        default: false
    }
},{
    timestamps:true
})
export const userModel = mongoose.model("user", userSchema)