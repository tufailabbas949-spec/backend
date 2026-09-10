import mongoose from "mongoose";

const postSchema =  new mongoose.Schema({
    title :String,
    Image : String,
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true,
    }
    
},{
        timestamps:true
    })

export const postModle = mongoose.model("post",postSchema)