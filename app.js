const express = require("express");
const cors = require("cors");
const courseRouter = require("./routes/courseRouter");
const tweetRouter = require("./routes/tweetRouter");

const app = express();

// The frontend's Railway domain is configured in CLIENT_URL.
// Local Vite development is allowed when CLIENT_URL is not set.
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin(origin, callback) {
            // Requests without an Origin header (for example curl/Postman) are allowed.
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Origin is not allowed by CORS"));
        }
    })
);
app.use(express.json());

// Health endpoint used by the Lab 10 CI test and deployment checks.
app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});

// Lab 9 Course Management API and the Mini-Twitter bonus API.
app.use("/api/courses", courseRouter);
app.use("/api/tweets", tweetRouter);

app.get("/", (req, res) => {
    res.json({
        message: "CSE343 Lab 10 API is running",
        endpoints: ["/api/health", "/api/courses", "/api/tweets"]
    });
});

app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

app.use((err, req, res, next) => {
    console.error(err);

    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({ message: "Invalid JSON request body" });
    }

    if (err.name === "ValidationError" || err.name === "CastError") {
        return res.status(400).json({ message: err.message });
    }

    if (err.message === "Origin is not allowed by CORS") {
        return res.status(403).json({ message: err.message });
    }

    return res.status(500).json({ message: "Internal server error" });
});

module.exports = app;
