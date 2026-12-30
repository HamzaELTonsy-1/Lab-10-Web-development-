const express = require("express");
const mongoose = require("mongoose");
const Tweet = require("../models/Tweet");

const router = express.Router();

// GET /api/tweets — newest posts first.
router.get("/", async (req, res, next) => {
    try {
        const requestedLimit = Number.parseInt(req.query.limit, 10);
        const limit = Number.isInteger(requestedLimit)
            ? Math.min(Math.max(requestedLimit, 1), 100)
            : 50;

        const tweets = await Tweet.find().sort({ createdAt: -1 }).limit(limit);
        return res.status(200).json(tweets);
    } catch (error) {
        return next(error);
    }
});

// POST /api/tweets — create a post.
router.post("/", async (req, res, next) => {
    try {
        const { authorId, authorName, handle, content } = req.body || {};
        const tweet = await Tweet.create({ authorId, authorName, handle, content });
        return res.status(201).json(tweet);
    } catch (error) {
        return next(error);
    }
});

// POST /api/tweets/:id/like — toggle the current viewer's like.
router.post("/:id/like", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid tweet ID" });
        }

        const { viewerId } = req.body || {};
        if (typeof viewerId !== "string" || !viewerId.trim()) {
            return res.status(400).json({ message: "viewerId is required" });
        }

        const tweet = await Tweet.findById(req.params.id);
        if (!tweet) {
            return res.status(404).json({ message: "Tweet not found" });
        }

        if (tweet.likedBy.includes(viewerId)) {
            tweet.likedBy.pull(viewerId);
        } else {
            tweet.likedBy.addToSet(viewerId);
        }

        await tweet.save();
        return res.status(200).json(tweet);
    } catch (error) {
        return next(error);
    }
});

// DELETE /api/tweets/:id?authorId=... — a user can remove their own post.
router.delete("/:id", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid tweet ID" });
        }

        const { authorId } = req.query;
        if (typeof authorId !== "string" || !authorId.trim()) {
            return res.status(400).json({ message: "authorId is required" });
        }

        const tweet = await Tweet.findById(req.params.id);
        if (!tweet) {
            return res.status(404).json({ message: "Tweet not found" });
        }
        if (tweet.authorId !== authorId) {
            return res.status(403).json({ message: "You can only delete your own posts" });
        }

        await tweet.deleteOne();
        return res.status(200).json({ message: "Tweet deleted successfully" });
    } catch (error) {
        return next(error);
    }
});

module.exports = router;
