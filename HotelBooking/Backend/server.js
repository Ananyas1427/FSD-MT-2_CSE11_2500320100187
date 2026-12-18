

const express = require("express");
const cors = require("cors");
const connectDB = require("./db");

const Room = require("./models/room");
const Customer = require("./models/customer");
const Booking = require("./models/booking");

const app = express();

app.use(cors());
app.use(express.json());

// Home API
app.get("/", (req, res) => {
    res.send("Hotel Booking Backend is working");
});

// Error Handling
function handleError(res, error) {
    if (error.code === 11000) {
        return res.status(409).json({
            message: "Duplicate record"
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

    console.error(error);

    res.status(500).json({
        message: "Internal server error"
    });
}


// ==================================
// MODULE 1: ROOM MANAGEMENT
// ==================================


// 1. POST - Add room

app.post("/api/rooms", async (req, res) => {
    try {
        const room = await Room.create(req.body);
        res.status(201).json(room);

    } catch (error) {
        handleError(res, error);
    }
});


// 2. GET - All rooms

app.get("/api/rooms", async (req, res) => {
    try {
        const rooms = await Room.find();
        res.status(200).json(rooms);

    } catch (error) {
        handleError(res, error);
    }
});


// 3. GET - Room by ID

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


// 4. PUT - Update room

app.put("/api/rooms/:id", async (req, res) => {
    try {
        const room = await Room.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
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


// 5. DELETE - Delete room

app.delete("/api/rooms/:id", async (req, res) => {
    try {

        const relatedBooking = await Booking.exists({
            roomId: req.params.id
        });

        if (relatedBooking) {
            return res.status(409).json({
                message: "Cannot delete room with existing bookings"
            });
        }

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


// ==================================
// MODULE 2: CUSTOMER MANAGEMENT
// ==================================


// 1. POST - Register customer

app.post("/api/customers", async (req, res) => {
    try {
        const customer = await Customer.create(req.body);
        res.status(201).json(customer);

    } catch (error) {
        handleError(res, error);
    }
});


// 2. GET - All customers

app.get("/api/customers", async (req, res) => {
    try {
        const customers = await Customer.find();
        res.status(200).json(customers);

    } catch (error) {
        handleError(res, error);
    }
});


// 3. GET - Customer by ID

app.get("/api/customers/:id", async (req, res) => {
    try {
        const customer = await Customer.findById(
            req.params.id
        );

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found"
            });
        }

        res.status(200).json(customer);

    } catch (error) {
        handleError(res, error);
    }
});


// 4. PUT - Update customer

app.put("/api/customers/:id", async (req, res) => {
    try {
        const customer = await Customer.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found"
            });
        }

        res.status(200).json(customer);

    } catch (error) {
        handleError(res, error);
    }
});


// 5. DELETE - Delete customer

app.delete("/api/customers/:id", async (req, res) => {
    try {

        const relatedBooking = await Booking.exists({
            customerId: req.params.id
        });

        if (relatedBooking) {
            return res.status(409).json({
                message: "Cannot delete customer with existing bookings"
            });
        }

        const customer = await Customer.findByIdAndDelete(
            req.params.id
        );

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found"
            });
        }

        res.status(200).json({
            message: "Customer deleted successfully"
        });

    } catch (error) {
        handleError(res, error);
    }
});


// ==================================
// MODULE 3: BOOKING MANAGEMENT
// ==================================


// 1. POST - Create booking

app.post("/api/bookings", async (req, res) => {
    try {

        const {
            customerId,
            roomId,
            checkInDate,
            checkOutDate,
            numberOfGuests
        } = req.body;

        // Required fields
        if (!customerId || !roomId ||
            !checkInDate || !checkOutDate ||
            !numberOfGuests) {

            return res.status(400).json({
                message: "All booking fields are required"
            });
        }

        // Check customer
        const customer = await Customer.findById(customerId);

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found"
            });
        }

        // Check room
        const room = await Room.findById(roomId);

        if (!room) {
            return res.status(404).json({
                message: "Room not found"
            });
        }

        // Check room availability
        if (room.status !== "Available") {
            return res.status(400).json({
                message: "Room is not available"
            });
        }

        // Validate number of guests
        const guests = Number(numberOfGuests);

        if (!Number.isInteger(guests) || guests < 1) {
            return res.status(400).json({
                message: "Invalid number of guests"
            });
        }

        if (guests > room.capacity) {
            return res.status(400).json({
                message: "Room capacity exceeded"
            });
        }

        // Validate dates
        const checkIn = new Date(checkInDate);
        const checkOut = new Date(checkOutDate);

        if (
            isNaN(checkIn.getTime()) ||
            isNaN(checkOut.getTime()) ||
            checkOut <= checkIn
        ) {
            return res.status(400).json({
                message: "Invalid booking dates"
            });
        }

        // Prevent overlapping bookings
        const existingBooking = await Booking.findOne({
            roomId: roomId,
            bookingStatus: "Confirmed",
            checkInDate: { $lt: checkOut },
            checkOutDate: { $gt: checkIn }
        });

        if (existingBooking) {
            return res.status(409).json({
                message: "Room is already booked for these dates"
            });
        }

        // Calculate number of nights
        const nights = Math.ceil(
            (checkOut - checkIn) / (1000 * 60 * 60 * 24)
        );

        // Calculate total amount
        const totalAmount = nights * room.pricePerNight;

        // Create new booking
        const booking = await Booking.create({
            customerId,
            roomId,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            numberOfGuests: guests,
            totalAmount,
            bookingStatus: "Confirmed"
        });

        res.status(201).json(booking);

    } catch (error) {
        handleError(res, error);
    }
});


// 2. GET - Retrieve all bookings

app.get("/api/bookings", async (req, res) => {
    try {

        const bookings = await Booking.find()
            .populate("customerId")
            .populate("roomId");

        res.status(200).json(bookings);

    } catch (error) {
        handleError(res, error);
    }
});


// 3. GET - Retrieve booking by ID

app.get("/api/bookings/:id", async (req, res) => {
    try {

        const booking = await Booking.findById(
            req.params.id
        )
            .populate("customerId")
            .populate("roomId");

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        res.status(200).json(booking);

    } catch (error) {
        handleError(res, error);
    }
});


// 4. GET - Retrieve bookings by customer ID

app.get("/api/bookings/customer/:customerId",
    async (req, res) => {
        try {

            const bookings = await Booking.find({
                customerId: req.params.customerId
            })
                .populate("customerId")
                .populate("roomId");

            res.status(200).json(bookings);

        } catch (error) {
            handleError(res, error);
        }
    }
);


// 5. PUT - Cancel booking

app.put("/api/bookings/:id/cancel", async (req, res) => {
    try {

        const booking = await Booking.findByIdAndUpdate(
            req.params.id,
            { bookingStatus: "Cancelled" },
            { new: true, runValidators: true }
        );

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        res.status(200).json(booking);

    } catch (error) {
        handleError(res, error);
    }
});


// ==================================
// START SERVER
// ==================================

const PORT = Number(process.env.PORT || 5001);

async function startServer() {
    try {

        await connectDB();

        await Room.init();
        await Customer.init();
        await Booking.init();

        const server = require("http").createServer(app);

        server.on("error", (error) => {
            console.error("Server error:", error.message);
            process.exit(1);
        });

        server.on("close", () => {
            console.log("Server closed");
        });

        server.listen(PORT, "127.0.0.1", () => {
            console.log("MongoDB and all modules are ready");
            console.log("Server running on port", PORT);
            console.log("Listening:", server.listening);
            console.log("PID:", process.pid);
        });

    } catch (error) {
        console.error("Startup error:", error.message);
        process.exit(1);
    }
}

startServer();
