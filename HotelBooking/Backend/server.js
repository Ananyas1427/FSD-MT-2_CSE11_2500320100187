
const express = require("express");
const cors = require("cors");
const connectDB = require("./db");
const Room = require("./models/Room");

const app = express();

app.use(cors());
app.use(express.json());

// Home API
app.get("/", (req, res) => {
    res.send("Hotel Booking Backend is working");
});

// Error handling
function handleError(res, error) {
    if (error.code === 11000) {
        return res.status(409).json({
            message: "Room number already exists"
        });
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            message: error.message
        });
    }

    res.status(500).json({
        message: "Internal server error"
    });
}

// 1. POST - Add a new room
app.post("/api/rooms", async (req, res) => {
    try {
        const room = await Room.create(req.body);
        res.status(201).json(room);
    } catch (error) {
        handleError(res, error);
    }
});

// 2. GET - Retrieve all rooms
app.get("/api/rooms", async (req, res) => {
    try {
        const rooms = await Room.find();
        res.status(200).json(rooms);
    } catch (error) {
        handleError(res, error);
    }
});

// 3. GET - Retrieve room by ID
app.get("/api/rooms/:id", async (req, res) => {
    try {
        const room = await Room.findById(req.params.id);

        if (!room) {
            return res.status(404).json({
                message: "Room not found"
            });
        }

        res.status(200).json(room);
    } catch (error) {
        handleError(res, error);
    }
});

// 4. PUT - Update room details
app.put("/api/rooms/:id", async (req, res) => {
    try {
        const room = await Room.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!room) {
            return res.status(404).json({
                message: "Room not found"
            });
        }

        res.status(200).json(room);
    } catch (error) {
        handleError(res, error);
    }
});

// 5. DELETE - Delete a room
app.delete("/api/rooms/:id", async (req, res) => {
    try {
        const room = await Room.findByIdAndDelete(
            req.params.id
        );

        if (!room) {
            return res.status(404).json({
                message: "Room not found"
            });
        }

        res.status(200).json({
            message: "Room deleted successfully"
        });
    } catch (error) {
        handleError(res, error);
    }
});

// Connect MongoDB and start server
const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
    await Room.init();

    const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await connectDB();
        await Room.init();

        const server = app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        });

        server.on("error", (error) => {
            console.log("Server error:", error.message);
        });

        server.on("close", () => {
            console.log("Server closed");
        });

    } catch (error) {
        console.log("Startup error:", error.message);
        process.exit(1);
    }
}

startServer();