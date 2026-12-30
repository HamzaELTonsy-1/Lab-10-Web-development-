const mongoose = require("mongoose");

const tweetSchema = new mongoose.Schema(
    {
        authorId: {
            type: String,
            required: [true, "Author ID is required"],
            trim: true,
            maxlength: 100
        },
        authorName: {
            type: String,
            required: [true, "Author name is required"],
            trim: true,
            maxlength: 60
        },
        handle: {
            type: String,
            required: [true, "Author handle is required"],
            trim: true,
            lowercase: true,
            maxlength: 30
        },
        content: {
            type: String,
            required: [true, "Tweet content is required"],
            trim: true,
            minlength: 1,
            maxlength: 280
        },
        likedBy: {
            type: [String],
            default: []
        }
    },
    { timestamps: true }
);

tweetSchema.virtual("likes").get(function getLikes() {
    return this.likedBy.length;
});

tweetSchema.set("toJSON", { virtuals: true });
tweetSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Tweet", tweetSchema);
